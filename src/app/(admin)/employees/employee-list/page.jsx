'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { getAllEmployees, deleteEmployee } from '@/helpers/employeeData';
import Image from 'next/image';
import Link from 'next/link';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import BaseURL from '@/components/BaseURL';

const EmployeeListPage = () => {
    // ✅ PERMISSIONS: Hook for employee-list permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('employee-list', ['view', 'create', 'update', 'delete']);

    // ✅ PERMISSIONS: UI permissions object
    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        isReadOnly: hasPermission('view') && !hasPermission('create') && !hasPermission('update') && !hasPermission('delete'),
        isSuperUser: isSuperUser
    }), [hasPermission, isSuperUser]);

    const [employeeData, setEmployeeData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [departmentFilter, setDepartmentFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [employeeToDelete, setEmployeeToDelete] = useState(null);
    const [deleteError, setDeleteError] = useState('');

    const [companyFilter, setCompanyFilter] = useState('');
    const [locationFilter, setLocationFilter] = useState('');
    const [designationFilter, setDesignationFilter] = useState('');

    // Dropdown data states
    const [companies, setCompanies] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [designations, setDesignations] = useState([]);
    const [locations, setLocations] = useState([]);
    const [dropdownLoading, setDropdownLoading] = useState(false);

    // API Configuration
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // ✅ PERMISSIONS: Helper function to show permission alerts
    const showPermissionAlert = (action) => {
        setDeleteError(`You do not have permission to ${action} employees`);
        setTimeout(() => setDeleteError(''), 3000);
    };

    const fetchDropdownData = useCallback(async () => {
        try {
            setDropdownLoading(true);

            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`
            };

            // Fetch all dropdown data concurrently
            const [companiesRes, departmentsRes, designationsRes, locationsRes] = await Promise.all([
                fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, { headers }),
                fetch(`${API_BASE_URL}/api/business_company/company-department/fetch-all/`, { headers }),
                fetch(`${API_BASE_URL}/api/business_company/company-designation/fetch-all/`, { headers }),
                fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, { headers })
            ]);

            // Process companies
            if (companiesRes.ok) {
                const companiesData = await companiesRes.json();
                setCompanies(Array.isArray(companiesData) ? companiesData : []);
            }

            // Process departments
            if (departmentsRes.ok) {
                const departmentsData = await departmentsRes.json();
                setDepartments(Array.isArray(departmentsData) ? departmentsData : []);
            }

            // Process designations
            if (designationsRes.ok) {
                const designationsData = await designationsRes.json();
                setDesignations(Array.isArray(designationsData) ? designationsData : []);
            }

            // Process locations
            if (locationsRes.ok) {
                const locationsData = await locationsRes.json();
                setLocations(Array.isArray(locationsData) ? locationsData : []);
            }

        } catch (error) {
            // console.error('Error fetching dropdown data:', error);
        } finally {
            setDropdownLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchEmployees = useCallback(async () => {
        try {
            setLoading(true);
            const data = await getAllEmployees();
            setEmployeeData(data);
        } catch (error) {
            // console.error('Error fetching employees:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        // ✅ PERMISSIONS: Only fetch data if user has view permission
        if (!permissionsLoading && uiPermissions.canView) {
            fetchEmployees();
            fetchDropdownData(); // Add this line
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchEmployees, fetchDropdownData]);

    // Get filtered dropdown options based on hierarchy
    const filterOptions = useMemo(() => {
        // All companies
        const allCompanies = companies;

        // Filter locations based on selected company
        const filteredLocations = companyFilter
            ? locations.filter(location =>
                location.company && location.company.toString() === companyFilter
            )
            : locations;

        // Filter departments based on selected company and location
        const filteredDepartments = companyFilter
            ? departments.filter(department =>
                department.company && department.company.toString() === companyFilter
            )
            : departments;

        // Further filter departments by location if location is selected
        const finalFilteredDepartments = locationFilter && filteredLocations.length > 0
            ? filteredDepartments.filter(department => {
                const selectedLocation = filteredLocations.find(loc => loc.id.toString() === locationFilter);
                return selectedLocation && department.location && department.location.toString() === selectedLocation.id.toString();
            })
            : filteredDepartments;

        // Filter designations based on selected company and department
        const filteredDesignations = companyFilter
            ? designations.filter(designation =>
                designation.company && designation.company.toString() === companyFilter
            )
            : designations;

        // Further filter designations by department if department is selected
        const finalFilteredDesignations = departmentFilter && finalFilteredDepartments.length > 0
            ? filteredDesignations.filter(designation => {
                const selectedDepartment = finalFilteredDepartments.find(dept => dept.id.toString() === departmentFilter);
                return selectedDepartment && designation.department && designation.department.toString() === selectedDepartment.id.toString();
            })
            : filteredDesignations;

        // Get unique statuses from employee data
        const statuses = [...new Set(employeeData.map(emp => emp.employee_status).filter(Boolean))];

        return {
            companies: allCompanies,
            locations: filteredLocations,
            departments: finalFilteredDepartments,
            designations: finalFilteredDesignations,
            statuses
        };
    }, [companies, locations, departments, designations, employeeData, companyFilter, locationFilter, departmentFilter]);

    // Filter and search employees
    const filteredEmployees = useMemo(() => {
        return employeeData.filter(employee => {
            const matchesSearch = searchTerm === '' ||
                employee.employee_full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                employee.employee_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                employee.employee_department_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                employee.employee_designation_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                employee.contact_information?.employee_personal_email?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesStatus = statusFilter === '' || employee.employee_status === statusFilter;

            const matchesCompany = companyFilter === '' ||
                (employee.employee_company && employee.employee_company.toString() === companyFilter);

            const matchesLocation = locationFilter === '' ||
                (employee.employee_working_location && employee.employee_working_location.toString() === locationFilter);

            const matchesDepartment = departmentFilter === '' ||
                (employee.employee_department && employee.employee_department.toString() === departmentFilter);

            const matchesDesignation = designationFilter === '' ||
                (employee.employee_designation && employee.employee_designation.toString() === designationFilter);

            return matchesSearch && matchesStatus && matchesDepartment && matchesCompany && matchesLocation && matchesDesignation;
        });
    }, [employeeData, searchTerm, statusFilter, departmentFilter, companyFilter, locationFilter, designationFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredEmployees.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentEmployees = filteredEmployees.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, statusFilter, departmentFilter, companyFilter, locationFilter, designationFilter]);

    // Reset dependent filters when company changes
    useEffect(() => {
        if (companyFilter === '') {
            setLocationFilter('');
            setDepartmentFilter('');
            setDesignationFilter('');
        } else {
            // Reset location-dependent filters when company changes
            setLocationFilter('');
            setDepartmentFilter('');
            setDesignationFilter('');
        }
    }, [companyFilter]);

    // Reset department and designation filters when location changes
    useEffect(() => {
        if (locationFilter === '') {
            setDepartmentFilter('');
            setDesignationFilter('');
        } else {
            // Reset department-dependent filters when location changes
            setDepartmentFilter('');
            setDesignationFilter('');
        }
    }, [locationFilter]);

    // Reset designation filter when department changes
    useEffect(() => {
        if (departmentFilter === '') {
            setDesignationFilter('');
        }
    }, [departmentFilter]);

    // ✅ PERMISSIONS: Handle delete employee with permission check
    const handleDeleteClick = (employee) => {
        if (!uiPermissions.canDelete) {
            showPermissionAlert('delete');
            return;
        }
        setEmployeeToDelete(employee);
        setShowDeleteModal(true);
        setDeleteError('');
    };

    const handleDeleteConfirm = async () => {
        if (!employeeToDelete) return;

        // ✅ PERMISSIONS: Double-check delete permission
        if (!uiPermissions.canDelete) {
            showPermissionAlert('delete');
            setShowDeleteModal(false);
            setEmployeeToDelete(null);
            return;
        }

        try {
            await deleteEmployee(employeeToDelete.employee_id);
            fetchEmployees();
            setShowDeleteModal(false);
            setEmployeeToDelete(null);
            setDeleteError('');
            // console.log('Employee deleted successfully');
        } catch (error) {
            // console.error('Error deleting employee:', error);
            setDeleteError('Failed to delete employee. Please try again.');
        }
    };

    const handleDeleteCancel = () => {
        setShowDeleteModal(false);
        setEmployeeToDelete(null);
        setDeleteError('');
    };

    // Clear all filters
    const clearFilters = () => {
        setSearchTerm('');
        setStatusFilter('');
        setDepartmentFilter('');
        setCompanyFilter('');
        setLocationFilter('');
        setDesignationFilter('');
        setCurrentPage(1);
    };

    // ✅ PERMISSIONS: Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Employee Management" title="Employee List" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Alert variant="info" className="d-flex align-items-center justify-content-center">
                                    <div className="spinner-border spinner-border-sm me-2" role="status" />
                                    Checking permissions...
                                </Alert>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    if (loading || dropdownLoading) {
        return (
            <>
                <PageTitle subName="Employee Management" title="Employee List" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">
                                        {loading ? 'Loading employees...' : 'Loading filter options...'}
                                    </span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        // ✅ PERMISSIONS: PageAccessGuard wrapper
        <PageAccessGuard featureName="employee-list" requiredAction="view">
            <>
                <PageTitle subName="Employee Management" title="Employee List" />

                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader className="border-bottom">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <CardTitle as={'h4'} className="mb-0">All Employee List</CardTitle>
                                    {/* ✅ PERMISSIONS: Add Employee button with permission check */}
                                    {uiPermissions.canCreate && (
                                        <Link href="/employees/add-employee">
                                            <Button variant="primary" size="sm">
                                                <IconifyIcon icon="solar:user-plus-broken" className="me-1" />
                                                Add Employee
                                            </Button>
                                        </Link>
                                    )}
                                </div>

                                {/* Search and Filters */}
                                <Row className="g-3">
                                    <Col md={2}>
                                        <InputGroup>
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-broken" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search employees..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={companyFilter}
                                            onChange={(e) => setCompanyFilter(e.target.value)}
                                            disabled={dropdownLoading}
                                        >
                                            <option value="">All Companies</option>
                                            {filterOptions.companies.map(company => (
                                                <option key={company.id} value={company.id}>{company.name}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={locationFilter}
                                            onChange={(e) => setLocationFilter(e.target.value)}
                                            disabled={!companyFilter || dropdownLoading}
                                        >
                                            <option value="">All Locations</option>
                                            {filterOptions.locations.map(location => (
                                                <option key={location.id} value={location.id}>
                                                    {location.name} - {location.location_type}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={departmentFilter}
                                            onChange={(e) => setDepartmentFilter(e.target.value)}
                                            disabled={!companyFilter || dropdownLoading}
                                        >
                                            <option value="">All Departments</option>
                                            {filterOptions.departments.map(dept => (
                                                <option key={dept.id} value={dept.id}>{dept.name}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={designationFilter}
                                            onChange={(e) => setDesignationFilter(e.target.value)}
                                            disabled={!companyFilter || dropdownLoading}
                                        >
                                            <option value="">All Designations</option>
                                            {filterOptions.designations.map(designation => (
                                                <option key={designation.id} value={designation.id}>{designation.title}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={1}>
                                        <Form.Select
                                            value={statusFilter}
                                            onChange={(e) => setStatusFilter(e.target.value)}
                                        >
                                            <option value="">Status</option>
                                            {filterOptions.statuses.map(status => (
                                                <option key={status} value={status}>{status}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={1}>
                                        <Button
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                            disabled={!searchTerm && !statusFilter && !departmentFilter && !companyFilter && !locationFilter && !designationFilter}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" />
                                        </Button>
                                    </Col>
                                </Row>

                                {/* Filter Summary */}
                                {(searchTerm || statusFilter || departmentFilter || companyFilter || locationFilter || designationFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredEmployees.length} of {employeeData.length} employees
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {companyFilter && <span className="ms-1">• Company: {filterOptions.companies.find(c => c.id.toString() === companyFilter)?.name}</span>}
                                            {locationFilter && <span className="ms-1">• Location: {filterOptions.locations.find(l => l.id.toString() === locationFilter)?.name}</span>}
                                            {departmentFilter && <span className="ms-1">• Department: {filterOptions.departments.find(d => d.id.toString() === departmentFilter)?.name}</span>}
                                            {designationFilter && <span className="ms-1">• Designation: {filterOptions.designations.find(d => d.id.toString() === designationFilter)?.title}</span>}
                                            {statusFilter && <span className="ms-1">• Status: {statusFilter}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentEmployees.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:users-group-two-rounded-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Employees Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredEmployees.length === 0 && employeeData.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "Get started by adding your first employee"
                                            }
                                        </p>
                                        {filteredEmployees.length === 0 && employeeData.length > 0 ? (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        ) : uiPermissions.canCreate && (
                                            <Link href="/employees/add-employee">
                                                <Button variant="primary">
                                                    <IconifyIcon icon="solar:user-plus-broken" className="me-1" />
                                                    Add Employee
                                                </Button>
                                            </Link>
                                        )}
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th style={{ width: 20 }}></th>
                                                    <th>Employee ID & Name</th>
                                                    <th>Department</th>
                                                    <th>Designation</th>
                                                    <th>Company</th>
                                                    <th>Working Location</th> {/* Add this line */}
                                                    <th>Status</th>
                                                    <th>Joining Date</th>
                                                    <th>Contact</th>
                                                    <th>Action</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentEmployees.map((employee, idx) => (
                                                    <tr key={employee.employee_id}>
                                                        <td>

                                                        </td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div>
                                                                    {employee.employee_photo ? (
                                                                        <Image
                                                                            src={employee.employee_photo}
                                                                            alt="employee"
                                                                            className="avatar-sm rounded-circle"
                                                                            width={40}
                                                                            height={40}
                                                                        />
                                                                    ) : (
                                                                        <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                            <IconifyIcon icon="solar:user-broken" className="text-primary fs-18" />
                                                                        </div>
                                                                    )}
                                                                </div>
                                                                <div>
                                                                    {/* ✅ PERMISSIONS: View link with permission check */}
                                                                    {uiPermissions.canView ? (
                                                                        <Link href={`/employees/${employee.employee_id}`} className="text-dark fw-medium fs-15">
                                                                            {employee.employee_full_name || 'N/A'}
                                                                        </Link>
                                                                    ) : (
                                                                        <span className="text-dark fw-medium fs-15">
                                                                            {employee.employee_full_name || 'N/A'}
                                                                        </span>
                                                                    )}
                                                                    <p className="text-muted mb-0 fs-13">ID: {employee.employee_id}</p>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <span className="text-dark fw-medium">
                                                                {employee.employee_department_name || 'Not Assigned'}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <span className="text-dark fw-medium">
                                                                {employee.employee_designation_name || 'Not Assigned'}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <span className="text-muted">
                                                                {employee.employee_company_name || 'Not Assigned'}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <span className="text-muted">
                                                                {(() => {
                                                                    if (!employee.employee_working_location) return 'Not Assigned';
                                                                    const workingLocation = locations.find(loc =>
                                                                        loc.id && loc.id.toString() === employee.employee_working_location.toString()
                                                                    );
                                                                    return workingLocation ? `${workingLocation.name} - ${workingLocation.location_type}` : 'Not Assigned';
                                                                })()}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <span className={`badge ${getStatusBadgeClass(employee.employee_status)} fs-12 px-2 py-1`}>
                                                                {employee.employee_status}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            {employee.employee_joining_date
                                                                ? new Date(employee.employee_joining_date).toLocaleDateString('en-US', {
                                                                    day: '2-digit',
                                                                    month: 'short',
                                                                    year: 'numeric'
                                                                })
                                                                : 'Not Set'
                                                            }
                                                        </td>
                                                        <td>
                                                            <div className="d-flex flex-column">
                                                                <span className="fs-13 text-dark">
                                                                    {employee.contact_information?.employee_personal_contact_no || 'N/A'}
                                                                </span>
                                                                <span className="fs-12 text-muted">
                                                                    {employee.contact_information?.employee_personal_email || 'N/A'}
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-2">
                                                                {/* ✅ PERMISSIONS: View button with permission check */}
                                                                {uiPermissions.canView && (
                                                                    <Link href={`/employees/${employee.employee_id}`}>
                                                                        <Button variant="light" size="sm" title="View Employee">
                                                                            <IconifyIcon icon="solar:eye-broken" className="align-middle fs-18" />
                                                                        </Button>
                                                                    </Link>
                                                                )}

                                                                {/* ✅ PERMISSIONS: Edit button with permission check */}
                                                                {uiPermissions.canUpdate && (
                                                                    <Link href={`/employees/${employee.employee_id}/edit`}>
                                                                        <Button variant="soft-primary" size="sm" title="Edit Employee">
                                                                            <IconifyIcon icon="solar:pen-2-broken" className="align-middle fs-18" />
                                                                        </Button>
                                                                    </Link>
                                                                )}

                                                                {/* ✅ PERMISSIONS: Delete button with permission check */}
                                                                {uiPermissions.canDelete && (
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        title={"Delete Employee"}
                                                                        onClick={() => handleDeleteClick(employee)}
                                                                        disabled={!uiPermissions.canDelete}
                                                                    >
                                                                        <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="align-middle fs-18" />
                                                                    </Button>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </CardBody>

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <CardFooter>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <div className="text-muted">
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredEmployees.length)} of {filteredEmployees.length} employee{filteredEmployees.length !== 1 ? 's' : ''}
                                        </div>
                                        <nav aria-label="Page navigation">
                                            <ul className="pagination justify-content-end mb-0">
                                                <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                                                    <Button
                                                        className="page-link"
                                                        variant="link"
                                                        onClick={() => setCurrentPage(currentPage - 1)}
                                                        disabled={currentPage === 1}
                                                    >
                                                        Previous
                                                    </Button>
                                                </li>

                                                {/* Page numbers */}
                                                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                                    let pageNum;
                                                    if (totalPages <= 5) {
                                                        pageNum = i + 1;
                                                    } else if (currentPage <= 3) {
                                                        pageNum = i + 1;
                                                    } else if (currentPage >= totalPages - 2) {
                                                        pageNum = totalPages - 4 + i;
                                                    } else {
                                                        pageNum = currentPage - 2 + i;
                                                    }

                                                    return (
                                                        <li key={pageNum} className={`page-item ${currentPage === pageNum ? 'active' : ''}`}>
                                                            <Button
                                                                className="page-link"
                                                                variant="link"
                                                                onClick={() => setCurrentPage(pageNum)}
                                                            >
                                                                {pageNum}
                                                            </Button>
                                                        </li>
                                                    );
                                                })}

                                                <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                                                    <Button
                                                        className="page-link"
                                                        variant="link"
                                                        onClick={() => setCurrentPage(currentPage + 1)}
                                                        disabled={currentPage === totalPages}
                                                    >
                                                        Next
                                                    </Button>
                                                </li>
                                            </ul>
                                        </nav>
                                    </div>
                                </CardFooter>
                            )}
                        </Card>
                    </Col>
                </Row>

                {/* ✅ PERMISSIONS: Delete Confirmation Modal with enhanced permission checking */}
                <Modal show={showDeleteModal} onHide={handleDeleteCancel} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                            Confirm Delete
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {employeeToDelete && (
                            <div>
                                <p className="mb-3">Are you sure you want to delete this employee? This action cannot be undone.</p>
                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center gap-3">
                                        {employeeToDelete.employee_photo ? (
                                            <Image
                                                src={employeeToDelete.employee_photo}
                                                alt="employee"
                                                className="avatar-md rounded-circle"
                                                width={48}
                                                height={48}
                                            />
                                        ) : (
                                            <div className="avatar-md bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                <IconifyIcon icon="solar:user-broken" className="text-primary fs-24" />
                                            </div>
                                        )}
                                        <div>
                                            <h6 className="mb-1">{employeeToDelete.employee_full_name}</h6>
                                            <p className="text-muted mb-0">ID: {employeeToDelete.employee_id}</p>
                                            <p className="text-muted mb-0">{employeeToDelete.employee_department_name} • {employeeToDelete.employee_designation_name}</p>
                                        </div>
                                    </div>
                                </div>

                                {/* ✅ PERMISSIONS: Show error if permission denied */}
                                {deleteError && (
                                    <Alert variant="danger" className="mt-3 mb-0">
                                        <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                        {deleteError}
                                    </Alert>
                                )}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleDeleteCancel}>
                            Cancel
                        </Button>
                        {/* ✅ PERMISSIONS: Delete button with permission check */}
                        <Button
                            variant="danger"
                            onClick={handleDeleteConfirm}
                            disabled={!uiPermissions.canDelete}
                        >
                            <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-1" />
                            {uiPermissions.canDelete ? 'Delete Employee' : 'No Permission'}
                        </Button>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

// Helper function to get status badge classes
const getStatusBadgeClass = (status) => {
    switch (status) {
        case 'Active':
            return 'bg-success text-white';
        case 'Inactive':
            return 'bg-secondary text-white';
        case 'On Leave':
            return 'bg-warning text-dark';
        case 'Resigned':
            return 'bg-info text-white';
        case 'Terminated':
            return 'bg-danger text-white';
        case 'Retired':
            return 'bg-dark text-white';
        default:
            return 'bg-light text-dark';
    }
};

export default EmployeeListPage;