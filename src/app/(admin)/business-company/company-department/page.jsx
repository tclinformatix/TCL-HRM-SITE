'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge } from 'react-bootstrap';
import { useState, useEffect, useMemo } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';

const CompanyDepartmentManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    const [departments, setDepartments] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [locations, setLocations] = useState([]);
    const [departmentTypes, setDepartmentTypes] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [availableDesignations, setAvailableDesignations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [companyFilter, setCompanyFilter] = useState('');
    const [locationFilter, setLocationFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal states
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showAssignModal, setShowAssignModal] = useState(false);

    // Form states
    const [selectedDepartment, setSelectedDepartment] = useState(null);
    const [formData, setFormData] = useState({
        company: '',
        location: '',
        name: '',
        description: '',
        parent_department: '',
        department_type: [],
        department_id_prefix: '0'
    });
    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Employee assignment states
    const [selectedEmployees, setSelectedEmployees] = useState([]);
    const [selectedDesignation, setSelectedDesignation] = useState('');
    const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');
    const [employeeStatusFilter, setEmployeeStatusFilter] = useState('Active');
    const [assignmentLoading, setAssignmentLoading] = useState(false);
    const [employeesLoading, setEmployeesLoading] = useState(false);
    const [alreadyAssignedEmployees, setAlreadyAssignedEmployees] = useState([]);
    const [loadingDepartmentEmployees, setLoadingDepartmentEmployees] = useState(false);

    // Filtered locations based on selected company
    const [filteredLocations, setFilteredLocations] = useState([]);

    // Filtered department types based on selected company
    const [filteredDepartmentTypes, setFilteredDepartmentTypes] = useState([]);

    // ✅ PERMISSIONS: Hook for company-department permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('company-department', ['view', 'create', 'update', 'delete', 'assign']);

    // ✅ PERMISSIONS: UI permissions object
    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canAssign: hasPermission('assign'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete', 'assign']),
        isSuperUser: isSuperUser
    }), [permissions, isSuperUser]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchDepartments();
            fetchCompanies();
            fetchLocations();
            fetchDepartmentTypes();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView]);

    // Filter locations when company changes
    useEffect(() => {
        if (formData.company) {
            const companyLocations = locations.filter(loc => loc.company == formData.company);
            setFilteredLocations(companyLocations);
        } else {
            setFilteredLocations([]);
        }
    }, [formData.company, locations]);

    // Filter department types when company changes
    useEffect(() => {
        if (formData.company) {
            const companyDepartmentTypes = departmentTypes.filter(type => type.company == formData.company);
            setFilteredDepartmentTypes(companyDepartmentTypes);
        } else {
            setFilteredDepartmentTypes(departmentTypes);
        }
    }, [formData.company, departmentTypes]);

    // API Functions
    const fetchDepartments = async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-department/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setDepartments(data);
            } else {
                throw new Error('Failed to fetch departments');
            }
        } catch (error) {
            console.error('Error fetching departments:', error);
            showAlert('Failed to fetch departments', 'danger');
        } finally {
            setLoading(false);
        }
    };

    const fetchCompanies = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setCompanies(data);
            }
        } catch (error) {
            console.error('Error fetching companies:', error);
        }
    };

    const fetchLocations = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setLocations(data);
            }
        } catch (error) {
            console.error('Error fetching locations:', error);
        }
    };

    const fetchDepartmentTypes = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-department-type/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setDepartmentTypes(data);
            }
        } catch (error) {
            console.error('Error fetching department types:', error);
        }
    };

    const fetchEmployeesForCompany = async (companyId) => {
        try {
            setEmployeesLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/?company_id=${companyId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setEmployees(data);
                // Debug: Log employee data structure
                if (data.length > 0) {
                    console.log('Employee data structure for company:', data[0]);
                    console.log('Total employees loaded for company:', data.length);
                }
            }
        } catch (error) {
            console.error('Error fetching employees for company:', error);
            setEmployees([]); // Reset employees on error
        } finally {
            setEmployeesLoading(false);
        }
    };

    const fetchDepartmentEmployees = async (departmentId) => {
        try {
            setLoadingDepartmentEmployees(true);
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-department/${departmentId}/get-department-employees/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                const assignedIds = data.employees.map(emp => emp.employee_id);
                setAlreadyAssignedEmployees(assignedIds);
                // Pre-select already assigned employees
                setSelectedEmployees(prev => [...new Set([...prev, ...assignedIds])]);
            }
        } catch (error) {
            console.error('Error fetching department employees:', error);
            setAlreadyAssignedEmployees([]);
        } finally {
            setLoadingDepartmentEmployees(false);
        }
    };

    const fetchAvailableDesignations = async (departmentId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-department/${departmentId}/all-designations/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setAvailableDesignations(data.designations || []);
            }
        } catch (error) {
            console.error('Error fetching designations:', error);
            setAvailableDesignations([]);
        }
    };

    const createDepartment = async (departmentData) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-department/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(departmentData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create department');
        }

        return response.json();
    };

    const updateDepartment = async (id, departmentData) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-department/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(departmentData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update department');
        }

        return response.json();
    };

    const deleteDepartment = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-department/${id}/delete/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete department');
        }
    };

    const assignEmployeesToDepartment = async (employeeIds, departmentId, designationId = null, companyId = null) => {
        const payload = {
            employee_ids: employeeIds,
            department_id: departmentId
        };

        if (designationId) {
            payload.designation_id = designationId;
        }

        if (companyId) {
            payload.company_id = companyId;
        }

        const response = await fetch(`${API_BASE_URL}/api/business_company/company-department/bulk-assign-employees-department/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to assign employees');
        }

        return response.json();
    };

    // Helper Functions
    const showAlert = (message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    };

    const resetForm = () => {
        setFormData({
            company: '',
            location: '',
            name: '',
            description: '',
            parent_department: '',
            department_type: [],
            department_id_prefix: '0'
        });
        setFormErrors({});
        setSelectedDepartment(null);
        setFilteredLocations([]);
        setFilteredDepartmentTypes([]);
    };

    const resetAssignmentForm = () => {
        setSelectedEmployees([]);
        setSelectedDesignation('');
        setEmployeeSearchTerm('');
        setEmployeeStatusFilter('Active');
        setAvailableDesignations([]);
        setEmployees([]);
        setEmployeesLoading(false);
        setAlreadyAssignedEmployees([]);
        setLoadingDepartmentEmployees(false);
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.company) {
            errors.company = 'Company is required';
        }

        if (!formData.name.trim()) {
            errors.name = 'Department name is required';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // Modal Handlers
    const handleAddClick = () => {
        resetForm();
        setShowAddModal(true);
    };

    const handleEditClick = (department) => {
        setSelectedDepartment(department);
        setFormData({
            company: department.company || '',
            location: department.location || '',
            name: department.name || '',
            description: department.description || '',
            parent_department: department.parent_department || '',
            department_type: department.department_type || [],
            department_id_prefix: department.department_id_prefix || '0'
        });
        setFormErrors({});
        setShowEditModal(true);
    };

    const handleViewClick = (department) => {
        setSelectedDepartment(department);
        setShowViewModal(true);
    };

    const handleDeleteClick = (department) => {
        setSelectedDepartment(department);
        setShowDeleteModal(true);
    };

    const handleAssignClick = async (department) => {
        if (!uiPermissions.canAssign) {
            showAlert('You do not have permission to assign employees to departments', 'warning');
            return;
        }

        // Reset form first (but don't clear selectedDepartment)
        resetAssignmentForm();

        // Then set the selected department
        setSelectedDepartment(department);

        // Show modal immediately
        setShowAssignModal(true);

        // Fetch data in parallel
        const promises = [
            fetchAvailableDesignations(department.id),
            fetchDepartmentEmployees(department.id)
        ];

        if (department.company) {
            promises.push(fetchEmployeesForCompany(department.company));
        }

        await Promise.all(promises);
    };

    // Form Handlers
    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));

        // Clear location and department types when company changes
        if (name === 'company') {
            setFormData(prev => ({
                ...prev,
                location: '',
                department_type: []
            }));
        }

        // Clear error when user starts typing
        if (formErrors[name]) {
            setFormErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    const handleDepartmentTypeChange = (e) => {
        const typeId = parseInt(e.target.value);
        const isChecked = e.target.checked;

        setFormData(prev => ({
            ...prev,
            department_type: isChecked
                ? [...prev.department_type, typeId]
                : prev.department_type.filter(id => id !== typeId)
        }));
    };

    const handleEmployeeSelection = (employeeId) => {
        // Prevent deselection of already assigned employees
        if (alreadyAssignedEmployees.includes(employeeId)) {
            return; // Don't allow deselection of already assigned employees
        }

        setSelectedEmployees(prev => {
            if (prev.includes(employeeId)) {
                return prev.filter(id => id !== employeeId);
            } else {
                return [...prev, employeeId];
            }
        });
    };

    const handleSelectAllEmployees = (filteredEmployeeList) => {
        const allIds = filteredEmployeeList.map(emp => emp.employee_id); // Use actual field name
        const selectableIds = allIds.filter(id => !alreadyAssignedEmployees.includes(id));
        const alreadyAssignedInList = allIds.filter(id => alreadyAssignedEmployees.includes(id));

        const allSelectableSelected = selectableIds.every(id => selectedEmployees.includes(id));

        if (allSelectableSelected) {
            // Deselect all selectable, keep already assigned
            setSelectedEmployees(prev => [
                ...prev.filter(id => !selectableIds.includes(id)),
                ...alreadyAssignedInList
            ]);
        } else {
            // Select all selectable, keep already assigned
            setSelectedEmployees(prev => [
                ...new Set([...prev, ...selectableIds, ...alreadyAssignedInList])
            ]);
        }
    };

    const handleAddSubmit = async () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create departments', 'warning');
            return;
        }
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await createDepartment(formData);
            setShowAddModal(false);
            resetForm();
            await fetchDepartments();
            showAlert('Department created successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleEditSubmit = async () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update departments', 'warning');
            return;
        }
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await updateDepartment(selectedDepartment.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchDepartments();
            showAlert('Department updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete departments', 'warning');
            return;
        }
        setSubmitLoading(true);
        try {
            await deleteDepartment(selectedDepartment.id);
            setShowDeleteModal(false);
            await fetchDepartments();
            showAlert('Department deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedDepartment(null);
        }
    };

    const handleAssignSubmit = async () => {
        if (!uiPermissions.canAssign) {
            showAlert('You do not have permission to assign employees to departments', 'warning');
            return;
        }

        const newEmployeesToAssign = selectedEmployees.filter(id => !alreadyAssignedEmployees.includes(id));

        if (newEmployeesToAssign.length === 0) {
            showAlert('Please select at least one new employee to assign', 'warning');
            return;
        }

        setAssignmentLoading(true);
        try {
            const result = await assignEmployeesToDepartment(
                newEmployeesToAssign,
                selectedDepartment.id,
                selectedDesignation || null,
                selectedDepartment.company || null
            );

            setShowAssignModal(false);
            resetAssignmentForm();

            if (result.summary) {
                const { successfully_assigned, total_requested } = result.summary;
                if (successfully_assigned === total_requested) {
                    showAlert(`Successfully assigned ${successfully_assigned} new employees to ${selectedDepartment.name}`, 'success');
                } else {
                    showAlert(`Partially successful: ${successfully_assigned} of ${total_requested} employees assigned`, 'warning');
                }
            } else {
                showAlert('Employees assigned successfully!', 'success');
            }
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setAssignmentLoading(false);
        }
    };

    // Get unique values for filters
    const filterOptions = useMemo(() => {
        const companyNames = [...new Set(departments.map(dept => dept.company_name).filter(Boolean))];
        const locationNames = [...new Set(departments.map(dept => dept.location_name).filter(Boolean))];
        return { companyNames, locationNames };
    }, [departments]);

    // Filter and search
    const filteredDepartments = useMemo(() => {
        return departments.filter(department => {
            const matchesSearch = searchTerm === '' ||
                department.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                department.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                department.location_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                department.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                department.parent_department_name?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCompany = companyFilter === '' || department.company_name === companyFilter;
            const matchesLocation = locationFilter === '' || department.location_name === locationFilter;

            return matchesSearch && matchesCompany && matchesLocation;
        });
    }, [departments, searchTerm, companyFilter, locationFilter]);

    // Filter employees for assignment
    const filteredEmployeesForAssignment = useMemo(() => {
        if (!selectedDepartment) {
            console.log('No selected department');
            return [];
        }

        console.log('Filtering employees...', {
            totalEmployees: employees.length,
            searchTerm: employeeSearchTerm,
            statusFilter: employeeStatusFilter,
            selectedDepartment: selectedDepartment,
            departmentCompany: selectedDepartment.company
        });

        // If no employees loaded yet, return empty
        if (employees.length === 0) {
            console.log('No employees loaded yet');
            return [];
        }

        const filtered = employees.filter(employee => {
            // Search logic
            const firstName = (employee.employee_first_name || '').toString().toLowerCase();
            const lastName = (employee.employee_last_name || '').toString().toLowerCase();
            const employeeId = (employee.employee_id || '').toString().toLowerCase();
            const fullName = `${firstName} ${lastName}`.toLowerCase().trim();
            const searchTerm = employeeSearchTerm.toLowerCase().trim();

            const matchesSearch = searchTerm === '' ||
                fullName.includes(searchTerm) ||
                firstName.includes(searchTerm) ||
                lastName.includes(searchTerm) ||
                employeeId.includes(searchTerm);

            // Status filtering
            const employeeStatus = employee.employee_status || 'Active';
            const matchesStatus = employeeStatusFilter === 'All' ||
                employeeStatus === employeeStatusFilter;

            // Company filtering
            const employeeCompany = employee.employee_company; // Company ID (number)
            const departmentCompany = selectedDepartment.company; // Company ID (number)

            const matchesCompany = employeeCompany === departmentCompany;

            console.log(`Employee ${employeeId}:`, {
                employeeCompany,
                departmentCompany,
                matchesCompany,
                matchesSearch,
                matchesStatus,
                finalResult: matchesSearch && matchesStatus && matchesCompany
            });

            return matchesSearch && matchesStatus && matchesCompany;
        });

        console.log('Final filtered result:', {
            filteredCount: filtered.length,
            totalEmployees: employees.length,
            firstEmployee: employees[0],
            selectedDepartment: selectedDepartment
        });

        return filtered;
    }, [employees, employeeSearchTerm, employeeStatusFilter, selectedDepartment]);

    // Pagination
    const totalPages = Math.ceil(filteredDepartments.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentDepartments = filteredDepartments.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, companyFilter, locationFilter]);

    // Clear all filters
    const clearFilters = () => {
        setSearchTerm('');
        setCompanyFilter('');
        setLocationFilter('');
        setCurrentPage(1);
    };

    // Get departments for parent department selection (excluding current department when editing)
    const getParentDepartmentOptions = () => {
        return departments.filter(dept =>
            dept.company == formData.company &&
            dept.id !== (selectedDepartment ? selectedDepartment.id : null)
        );
    };

    // PERMISSIONS: Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Company Management" title="Company Department Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Checking permissions...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    if (loading) {
        return (
            <>
                <PageTitle subName="Company Management" title="Company Department Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading departments...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="company-department" requiredAction="view">
            <>
                <PageTitle subName="Company Management" title="Company Department Management" />

                {/* Alert */}
                {alert.show && (
                    <Row>
                        <Col xl={12}>
                            <Alert variant={alert.type} dismissible onClose={() => setAlert({ show: false, message: '', type: '' })}>
                                {alert.message}
                            </Alert>
                        </Col>
                    </Row>
                )}

                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader className="border-bottom">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <CardTitle as={'h4'} className="mb-0">Company Department List</CardTitle>
                                    {uiPermissions.canCreate && (
                                        <Button variant="primary" size="sm" onClick={handleAddClick}>
                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                            Add Department
                                        </Button>
                                    )}
                                </div>

                                {/* Search and Filters */}
                                <Row className="g-3">
                                    <Col md={4}>
                                        <InputGroup>
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-broken" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search departments..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Select
                                            value={companyFilter}
                                            onChange={(e) => setCompanyFilter(e.target.value)}
                                        >
                                            <option value="">All Companies</option>
                                            {filterOptions.companyNames.map(company => (
                                                <option key={company} value={company}>{company}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Select
                                            value={locationFilter}
                                            onChange={(e) => setLocationFilter(e.target.value)}
                                        >
                                            <option value="">All Locations</option>
                                            {filterOptions.locationNames.map(location => (
                                                <option key={location} value={location}>{location}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Button
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                            disabled={!searchTerm && !companyFilter && !locationFilter}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear
                                        </Button>
                                    </Col>
                                </Row>

                                {/* Filter Summary */}
                                {(searchTerm || companyFilter || locationFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredDepartments.length} of {departments.length} departments
                                            {searchTerm && <span className="ms-1">• Search: "{searchTerm}"</span>}
                                            {companyFilter && <span className="ms-1">• Company: {companyFilter}</span>}
                                            {locationFilter && <span className="ms-1">• Location: {locationFilter}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentDepartments.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:buildings-3-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Departments Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredDepartments.length === 0 && departments.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "Get started by adding your first company department"
                                            }
                                        </p>
                                        {filteredDepartments.length === 0 && departments.length > 0 ? (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        ) : (
                                            <>
                                                {uiPermissions.canCreate && (
                                                    <Button variant="primary" onClick={handleAddClick}>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Add Department
                                                    </Button>
                                                )}
                                            </>

                                        )}
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th style={{ width: '50px' }}>#</th>
                                                    <th>Department Name</th>
                                                    <th>Company</th>
                                                    <th>Location</th>
                                                    <th>Parent Department</th>
                                                    <th>ID Prefix</th>
                                                    <th>Types</th>
                                                    <th style={{ width: '150px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentDepartments.map((department, idx) => (
                                                    <tr key={department.id}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon icon="solar:buildings-3-broken" className="text-primary fs-18" />
                                                                </div>
                                                                <div>
                                                                    <span
                                                                        className={`text-dark fw-medium fs-15 ${uiPermissions.canAssign ? 'cursor-pointer text-decoration-underline' : ''}`}
                                                                        onClick={() => uiPermissions.canAssign ? handleAssignClick(department) : null}
                                                                        style={{ cursor: uiPermissions.canAssign ? 'pointer' : 'default' }}
                                                                        title={uiPermissions.canAssign ? "Click to assign employees" : ""}
                                                                    >
                                                                        {department.name}
                                                                    </span>
                                                                    {department.description && (
                                                                        <p className="text-muted mb-0 fs-12">
                                                                            {department.description.length > 30 ?
                                                                                department.description.substring(0, 30) + '...' :
                                                                                department.description
                                                                            }
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <span className="text-muted">
                                                                {department.company_name || 'N/A'}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <span className="text-muted">
                                                                {department.location_name || 'Not assigned'}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <span className="text-muted">
                                                                {department.parent_department_name || 'None'}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <Badge bg="secondary" className="fs-12">
                                                                {department.department_id_prefix}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            {department.department_type_names && department.department_type_names.length > 0 ? (
                                                                <div className="d-flex flex-wrap gap-1">
                                                                    {department.department_type_names.slice(0, 2).map((type, idx) => (
                                                                        <Badge key={idx} bg="info" className="fs-12">
                                                                            {type}
                                                                        </Badge>
                                                                    ))}
                                                                    {department.department_type_names.length > 2 && (
                                                                        <Badge bg="secondary" className="fs-12">
                                                                            +{department.department_type_names.length - 2}
                                                                        </Badge>
                                                                    )}
                                                                </div>
                                                            ) : (
                                                                <span className="text-muted">No types</span>
                                                            )}
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <Button
                                                                    variant="light"
                                                                    size="sm"
                                                                    title="View Department"
                                                                    onClick={() => handleViewClick(department)}
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" className="align-middle fs-16" />
                                                                </Button>
                                                                {uiPermissions.canAssign && (
                                                                    <Button
                                                                        variant="soft-success"
                                                                        size="sm"
                                                                        title="Assign Employees"
                                                                        onClick={() => handleAssignClick(department)}
                                                                    >
                                                                        <IconifyIcon icon="solar:users-group-two-rounded-broken" className="align-middle fs-16" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canUpdate && (
                                                                    <Button
                                                                        variant="soft-primary"
                                                                        size="sm"
                                                                        title="Edit Department"
                                                                        onClick={() => handleEditClick(department)}
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" className="align-middle fs-16" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        title="Delete Department"
                                                                        onClick={() => handleDeleteClick(department)}
                                                                    >
                                                                        <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="align-middle fs-16" />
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredDepartments.length)} of {filteredDepartments.length} departments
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

                {/* Employee Assignment Modal */}
                <Modal show={showAssignModal} onHide={() => {
                    setShowAssignModal(false);
                    setSelectedDepartment(null); // Clear it here instead
                }} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-2" />
                            Assign Employees to {selectedDepartment?.name}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        {/* Employee Search and Filters */}
                        <Row className="mb-3">
                            <Col md={6}>
                                <InputGroup>
                                    <InputGroup.Text>
                                        <IconifyIcon icon="solar:magnifer-broken" />
                                    </InputGroup.Text>
                                    <Form.Control
                                        type="text"
                                        placeholder="Search employees..."
                                        value={employeeSearchTerm}
                                        onChange={(e) => setEmployeeSearchTerm(e.target.value)}
                                    />
                                </InputGroup>
                            </Col>
                            <Col md={6}>
                                <Form.Select
                                    value={employeeStatusFilter}
                                    onChange={(e) => setEmployeeStatusFilter(e.target.value)}
                                >
                                    <option value="Active">Active Employees</option>
                                    <option value="Inactive">Inactive Employees</option>
                                    <option value="All">All Employees</option>
                                </Form.Select>
                            </Col>
                            {/* <Col md={3}>
                            <Form.Select
                                value={selectedDesignation}
                                onChange={(e) => setSelectedDesignation(e.target.value)}
                            >
                                <option value="">No Designation Change</option>
                                {availableDesignations.map(designation => (
                                    <option key={designation.id} value={designation.id}>
                                        {designation.title}
                                        {designation.department_specific && ' (Dept. Specific)'}
                                    </option>
                                ))}
                            </Form.Select>
                        </Col> */}
                            {/* <Col md={2}>
                            <div className="text-muted small">
                                {selectedEmployees.filter(id => !alreadyAssignedEmployees.includes(id)).length} new selected
                            </div>
                        </Col> */}
                        </Row>

                        {/* Select All Checkbox */}
                        {filteredEmployeesForAssignment.length > 0 && (
                            <div className="mb-3">
                                <Form.Check
                                    type="checkbox"
                                    id="select-all-employees"
                                    label={`Select All Available (${filteredEmployeesForAssignment.filter(emp => !alreadyAssignedEmployees.includes(emp.employee_id)).length} selectable, ${alreadyAssignedEmployees.length} already assigned)`}
                                    checked={
                                        filteredEmployeesForAssignment
                                            .filter(emp => !alreadyAssignedEmployees.includes(emp.employee_id))
                                            .every(emp => selectedEmployees.includes(emp.employee_id))
                                    }
                                    onChange={() => handleSelectAllEmployees(filteredEmployeesForAssignment)}
                                />
                            </div>
                        )}

                        {/* Employees List */}
                        {(employeesLoading || loadingDepartmentEmployees) ? (
                            <div className="text-center py-4">
                                <div className="spinner-border text-primary" role="status">
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                <p className="text-muted mt-2">
                                    {loadingDepartmentEmployees
                                        ? `Loading current department employees...`
                                        : `Loading employees for ${selectedDepartment?.company_name || 'company'}...`
                                    }
                                </p>
                            </div>
                        ) : filteredEmployeesForAssignment.length === 0 ? (
                            <div className="text-center py-4">
                                <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-48 text-muted mb-3" />
                                <h5 className="text-muted">No Employees Found</h5>
                                <p className="text-muted">
                                    {employeeSearchTerm || employeeStatusFilter !== 'Active'
                                        ? "Try adjusting your search or filter criteria"
                                        : `No employees available in ${selectedDepartment?.company_name || 'this company'}`
                                    }
                                </p>
                            </div>
                        ) : (
                            <div className="row">
                                {filteredEmployeesForAssignment.map((employee) => {
                                    const firstName = employee.employee_first_name || '';
                                    const lastName = employee.employee_last_name || '';
                                    const employeeId = employee.employee_id || '';
                                    const status = employee.employee_status || 'Active';
                                    const designationName = employee.employee_designation_name || '';
                                    const departmentName = employee.employee_department_name || '';
                                    const companyName = employee.employee_company_name || '';

                                    const isAlreadyAssigned = alreadyAssignedEmployees.includes(employeeId);
                                    const isSelected = selectedEmployees.includes(employeeId);

                                    return (
                                        <div key={employeeId} className="col-md-6 col-lg-4 mb-3">
                                            <div
                                                className={`card h-100 ${isSelected ? 'border-primary bg-primary bg-opacity-10' : ''} ${isAlreadyAssigned ? 'border-success' : ''} ${!isAlreadyAssigned ? 'cursor-pointer' : ''}`}
                                                onClick={() => handleEmployeeSelection(employeeId)}
                                                style={{
                                                    cursor: isAlreadyAssigned ? 'not-allowed' : 'pointer',
                                                    transition: 'all 0.2s ease'
                                                }}
                                                onMouseEnter={(e) => {
                                                    if (!isAlreadyAssigned) {
                                                        e.target.style.transform = 'translateY(-2px)';
                                                        e.target.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
                                                    }
                                                }}
                                                onMouseLeave={(e) => {
                                                    if (!isAlreadyAssigned) {
                                                        e.target.style.transform = 'translateY(0)';
                                                        e.target.style.boxShadow = '';
                                                    }
                                                }}
                                            >
                                                <div className="card-body">
                                                    <div className="d-flex align-items-start gap-3">
                                                        <Form.Check
                                                            type="checkbox"
                                                            id={`employee-${employeeId}`}
                                                            checked={isSelected}
                                                            onChange={() => { }} // Empty onChange since div handles the click
                                                            className="mt-1"
                                                            disabled={isAlreadyAssigned}
                                                            style={{ pointerEvents: 'none' }} // Prevent checkbox from intercepting clicks
                                                        />
                                                        <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center flex-shrink-0">
                                                            <IconifyIcon icon="solar:user-broken" className="text-primary fs-18" />
                                                        </div>
                                                        <div className="flex-grow-1">
                                                            <h6 className="mb-1 d-flex align-items-center gap-2">
                                                                {firstName} {lastName}
                                                                {isAlreadyAssigned && (
                                                                    <Badge bg="success" className="fs-11">
                                                                        Already in Dept
                                                                    </Badge>
                                                                )}
                                                            </h6>
                                                            <p className="text-muted mb-1 fs-12">ID: {employeeId}</p>
                                                            <div className="d-flex align-items-center gap-2 mb-2">
                                                                <Badge
                                                                    bg={status === 'Active' ? 'success' : 'secondary'}
                                                                    className="fs-11"
                                                                >
                                                                    {status}
                                                                </Badge>
                                                                {designationName && (
                                                                    <Badge bg="info" className="fs-11">
                                                                        {designationName}
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                            {companyName && (
                                                                <p className="text-muted mb-1 fs-12">
                                                                    Company: {companyName}
                                                                </p>
                                                            )}
                                                            {departmentName && (
                                                                <p className="text-muted mb-0 fs-12">
                                                                    Current Dept: {departmentName}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowAssignModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleAssignSubmit}
                            disabled={assignmentLoading || selectedEmployees.filter(id => !alreadyAssignedEmployees.includes(id)).length === 0}
                        >
                            {assignmentLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Assigning...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Assign {selectedEmployees.filter(id => !alreadyAssignedEmployees.includes(id)).length} New Employee{selectedEmployees.filter(id => !alreadyAssignedEmployees.includes(id)).length !== 1 ? 's' : ''}
                                    {selectedDesignation && ' with Designation'}
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Add Department Modal */}
                <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Add New Department
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        <Form>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="company"
                                            value={formData.company}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.company}
                                        >
                                            <option value="">Select Company</option>
                                            {companies.map(company => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.company}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Location</Form.Label>
                                        <Form.Select
                                            name="location"
                                            value={formData.location}
                                            onChange={handleInputChange}
                                            disabled={!formData.company}
                                        >
                                            <option value="">Select Location (Optional)</option>
                                            {filteredLocations.map(location => (
                                                <option key={location.id} value={location.id}>
                                                    {location.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Text className="text-muted">
                                            {!formData.company ? 'Select a company first' : 'Optional - Department can span multiple locations'}
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Department Name <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleInputChange}
                                            placeholder="Enter department name"
                                            isInvalid={!!formErrors.name}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.name}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Department ID Prefix</Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="department_id_prefix"
                                            value={formData.department_id_prefix}
                                            onChange={handleInputChange}
                                            placeholder="Enter department ID prefix"
                                        />
                                        <Form.Text className="text-muted">
                                            Used for generating employee IDs
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Form.Group className="mb-3">
                                <Form.Label>Parent Department</Form.Label>
                                <Form.Select
                                    name="parent_department"
                                    value={formData.parent_department}
                                    onChange={handleInputChange}
                                    disabled={!formData.company}
                                >
                                    <option value="">Select Parent Department (Optional)</option>
                                    {getParentDepartmentOptions().map(dept => (
                                        <option key={dept.id} value={dept.id}>
                                            {dept.name}
                                        </option>
                                    ))}
                                </Form.Select>
                                <Form.Text className="text-muted">
                                    {!formData.company ? 'Select a company first' : 'Optional - Creates department hierarchy'}
                                </Form.Text>
                            </Form.Group>

                            <Form.Group className="mb-3">
                                <Form.Label>Description</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    name="description"
                                    value={formData.description}
                                    onChange={handleInputChange}
                                    placeholder="Enter department description (optional)"
                                />
                            </Form.Group>

                            <Form.Group className="mb-3">
                                <Form.Label>Department Types</Form.Label>
                                {filteredDepartmentTypes.length > 0 ? (
                                    <div className="row">
                                        {filteredDepartmentTypes.map(type => (
                                            <div key={type.id} className="col-md-6 col-lg-4 mb-2">
                                                <Form.Check
                                                    type="checkbox"
                                                    id={`dept-type-${type.id}`}
                                                    value={type.id}
                                                    checked={formData.department_type.includes(type.id)}
                                                    onChange={handleDepartmentTypeChange}
                                                    label={type.department_type}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="alert alert-info">
                                        {!formData.company
                                            ? 'Select a company first to see available department types'
                                            : 'No department types available for this company. Please create department types first.'
                                        }
                                    </div>
                                )}
                                <Form.Text className="text-muted">
                                    Select one or more types that describe this department
                                </Form.Text>
                            </Form.Group>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowAddModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleAddSubmit}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Creating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Create Department
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Edit Department Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Department
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        <Form>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="company"
                                            value={formData.company}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.company}
                                        >
                                            <option value="">Select Company</option>
                                            {companies.map(company => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.company}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Location</Form.Label>
                                        <Form.Select
                                            name="location"
                                            value={formData.location}
                                            onChange={handleInputChange}
                                            disabled={!formData.company}
                                        >
                                            <option value="">Select Location (Optional)</option>
                                            {filteredLocations.map(location => (
                                                <option key={location.id} value={location.id}>
                                                    {location.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Text className="text-muted">
                                            {!formData.company ? 'Select a company first' : 'Optional - Department can span multiple locations'}
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Department Name <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleInputChange}
                                            placeholder="Enter department name"
                                            isInvalid={!!formErrors.name}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.name}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Department ID Prefix</Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="department_id_prefix"
                                            value={formData.department_id_prefix}
                                            onChange={handleInputChange}
                                            placeholder="Enter department ID prefix"
                                        />
                                        <Form.Text className="text-muted">
                                            Used for generating employee IDs
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Form.Group className="mb-3">
                                <Form.Label>Parent Department</Form.Label>
                                <Form.Select
                                    name="parent_department"
                                    value={formData.parent_department}
                                    onChange={handleInputChange}
                                    disabled={!formData.company}
                                >
                                    <option value="">Select Parent Department (Optional)</option>
                                    {getParentDepartmentOptions().map(dept => (
                                        <option key={dept.id} value={dept.id}>
                                            {dept.name}
                                        </option>
                                    ))}
                                </Form.Select>
                                <Form.Text className="text-muted">
                                    {!formData.company ? 'Select a company first' : 'Optional - Creates department hierarchy'}
                                </Form.Text>
                            </Form.Group>

                            <Form.Group className="mb-3">
                                <Form.Label>Description</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    name="description"
                                    value={formData.description}
                                    onChange={handleInputChange}
                                    placeholder="Enter department description (optional)"
                                />
                            </Form.Group>

                            <Form.Group className="mb-3">
                                <Form.Label>Department Types</Form.Label>
                                {filteredDepartmentTypes.length > 0 ? (
                                    <div className="row">
                                        {filteredDepartmentTypes.map(type => (
                                            <div key={type.id} className="col-md-6 col-lg-4 mb-2">
                                                <Form.Check
                                                    type="checkbox"
                                                    id={`dept-type-edit-${type.id}`}
                                                    value={type.id}
                                                    checked={formData.department_type.includes(type.id)}
                                                    onChange={handleDepartmentTypeChange}
                                                    label={type.department_type}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="alert alert-info">
                                        {!formData.company
                                            ? 'Select a company first to see available department types'
                                            : 'No department types available for this company. Please create department types first.'
                                        }
                                    </div>
                                )}
                                <Form.Text className="text-muted">
                                    Select one or more types that describe this department
                                </Form.Text>
                            </Form.Group>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowEditModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleEditSubmit}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Update Department
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* View Department Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Department Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedDepartment && (
                            <div>
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Department Name</label>
                                            <p className="text-muted mb-0">{selectedDepartment.name}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Company</label>
                                            <p className="text-muted mb-0">{selectedDepartment.company_name || 'Not provided'}</p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Location</label>
                                            <p className="text-muted mb-0">{selectedDepartment.location_name || 'Not assigned'}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">ID Prefix</label>
                                            <p className="mb-0">
                                                <Badge bg="secondary" className="fs-12">
                                                    {selectedDepartment.department_id_prefix}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Parent Department</label>
                                            <p className="text-muted mb-0">{selectedDepartment.parent_department_name || 'None'}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Department Types</label>
                                            {selectedDepartment.department_type_names && selectedDepartment.department_type_names.length > 0 ? (
                                                <div className="d-flex flex-wrap gap-1">
                                                    {selectedDepartment.department_type_names.map((type, idx) => (
                                                        <Badge key={idx} bg="info" className="fs-12">
                                                            {type}
                                                        </Badge>
                                                    ))}
                                                </div>
                                            ) : (
                                                <p className="text-muted mb-0">No types assigned</p>
                                            )}
                                        </div>
                                    </Col>
                                </Row>

                                {selectedDepartment.description && (
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Description</label>
                                        <p className="text-muted mb-0">{selectedDepartment.description}</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowViewModal(false)}>
                            Close
                        </Button>
                        {uiPermissions.canUpdate && (
                            <Button
                                variant="primary"
                                onClick={() => {
                                    setShowViewModal(false);
                                    handleEditClick(selectedDepartment);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Department
                            </Button>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Delete Confirmation Modal */}
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                            Confirm Delete
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedDepartment && (
                            <div>
                                <p className="mb-3">Are you sure you want to delete this department? This action cannot be undone.</p>
                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="avatar-md bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:buildings-3-broken" className="text-danger fs-24" />
                                        </div>
                                        <div>
                                            <h6 className="mb-1">{selectedDepartment.name}</h6>
                                            <p className="text-muted mb-0">
                                                {selectedDepartment.company_name} • {selectedDepartment.location_name || 'No location'}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="danger"
                            onClick={handleDeleteConfirm}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-1" />
                                    Delete Department
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>
                <style jsx>{`

.employee-card-selectable {
    transition: all 0.2s ease;
    cursor: pointer;
}

.employee-card-selectable:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
}

.employee-card-disabled {
    cursor: not-allowed;
    opacity: 0.7;
}

            `}</style>
            </>
        </PageAccessGuard>
    );
};

export default CompanyDepartmentManagementPage;