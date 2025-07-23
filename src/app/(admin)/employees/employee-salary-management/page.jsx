'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Spinner, Dropdown, Table } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';

const EmployeeSalaryManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // States
    const [employees, setEmployees] = useState([]);
    const [salaryStructures, setSalaryStructures] = useState([]);
    const [employeesWithoutStructure, setEmployeesWithoutStructure] = useState([]);
    const [selectedEmployeeSalary, setSelectedEmployeeSalary] = useState(null);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [departmentFilter, setDepartmentFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('with_structure');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    const [companies, setCompanies] = useState([]);
    const [locations, setLocations] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [filteredLocations, setFilteredLocations] = useState([]);
    const [filteredDepartments, setFilteredDepartments] = useState([]);

    const [companyFilter, setCompanyFilter] = useState('');
    const [locationFilter, setLocationFilter] = useState('');

    // Modal states
    const [showSalaryBreakdownModal, setShowSalaryBreakdownModal] = useState(false);
    const [showBulkAssignModal, setShowBulkAssignModal] = useState(false);
    const [showAnalysisModal, setShowAnalysisModal] = useState(false);
    const [showExportModal, setShowExportModal] = useState(false);

    // Form states
    const [bulkAssignData, setBulkAssignData] = useState({
        employee_ids: [],
        salary_structure_id: '',
        effective_from: new Date().toISOString().split('T')[0],
        custom_base_salary: ''
    });

    const [exportData, setExportData] = useState({
        export_type: 'salary_breakdown',
        date_range: 'current_month',
        include_inactive: false
    });

    const [salaryAnalysis, setSalaryAnalysis] = useState(null);
    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // ✅ PERMISSIONS - Based on Action model choices
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('employee-salary-management', [
        'view', 'create', 'update', 'delete', 'import',
        'approve', 'reject', 'generate', 'preview'
    ]);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canImport: hasPermission('import'),
        canApprove: hasPermission('approve'),
        canReject: hasPermission('reject'),
        canGenerate: hasPermission('generate'),
        canPreview: hasPermission('preview'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 4000);
    }, []);

    const fetchCompanies = useCallback(async () => {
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
                // console.log('Fetched companies:', data);
                setCompanies(data);
            }
        } catch (error) {
            // console.error('Error fetching companies:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchLocations = useCallback(async () => {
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
            // console.error('Error fetching locations:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchDepartments = useCallback(async () => {
        try {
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
            }
        } catch (error) {
            // console.error('Error fetching departments:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchEmployees = useCallback(async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setEmployees(data.filter(emp => emp.employee_status === 'Active'));
            } else {
                throw new Error('Failed to fetch employees');
            }
        } catch (error) {
            // console.error('Error fetching employees:', error);
            showAlert('Failed to fetch employees', 'danger');
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchRelatedData = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-structures/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setSalaryStructures(data.filter(struct => struct.is_active));
            }
        } catch (error) {
            // console.error('Error fetching salary structures:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchEmployeesWithoutStructure = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-salary-management/employees-without-structure/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setEmployeesWithoutStructure(data.employees || []);
            }
        } catch (error) {
            // console.error('Error fetching employees without structure:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchEmployees();
            fetchRelatedData();
            fetchEmployeesWithoutStructure();
            fetchCompanies();
            fetchLocations();
            fetchDepartments();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchCompanies, fetchLocations, fetchDepartments, fetchEmployees, fetchRelatedData, fetchEmployeesWithoutStructure]);

    // Filter locations based on selected company
    useEffect(() => {
        if (companyFilter) {
            const filtered = locations.filter(location =>
                location.company === parseInt(companyFilter)
            );
            setFilteredLocations(filtered);

            // Reset location and department when company changes
            setLocationFilter('');
            setDepartmentFilter('');
            setFilteredDepartments([]);
        } else {
            setFilteredLocations([]);
            setLocationFilter('');
            setDepartmentFilter('');
            setFilteredDepartments([]);
        }
    }, [companyFilter, locations]);

    // Filter departments based on selected company and location
    useEffect(() => {
        if (companyFilter && locationFilter) {
            let filtered = departments.filter(dept => {
                const companyMatch = dept.company === parseInt(companyFilter);
                const locationMatch = dept.location === parseInt(locationFilter);
                return companyMatch && locationMatch;
            });
            setFilteredDepartments(filtered);

            // Reset department when location changes
            setDepartmentFilter('');
        } else {
            setFilteredDepartments([]);
            setDepartmentFilter('');
        }
    }, [companyFilter, locationFilter, departments]);

    const handleCompanyFilterChange = (value) => {
        setCompanyFilter(value);
    };

    const handleLocationFilterChange = (value) => {
        setLocationFilter(value);
    };

    const handleDepartmentFilterChange = (value) => {
        setDepartmentFilter(value);
    };

    // ==================== API FUNCTIONS ====================





    const fetchEmployeeSalaryBreakdown = async (employeeId, date = null) => {
        try {
            setSubmitLoading(true);
            const params = new URLSearchParams({ employee_id: employeeId });
            if (date) params.append('date', date);

            const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-salary-management/salary-breakdown/?${params}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setSelectedEmployeeSalary(data);
                setShowSalaryBreakdownModal(true);
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to fetch salary breakdown');
            }
        } catch (error) {
            // console.error('Error fetching salary breakdown:', error);
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const bulkAssignStructures = async (assignmentData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-salary-management/bulk-assign-structure/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(assignmentData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to bulk assign structures');
        }

        return response.json();
    };

    // ==================== HELPER FUNCTIONS ====================

    const resetBulkAssignForm = () => {
        setBulkAssignData({
            employee_ids: [],
            salary_structure_id: '',
            effective_from: new Date().toISOString().split('T')[0],
            custom_base_salary: ''
        });
        setFormErrors({});
    };

    const validateBulkAssignForm = () => {
        const errors = {};

        if (bulkAssignData.employee_ids.length === 0) {
            errors.employee_ids = 'Please select at least one employee';
        }
        if (!bulkAssignData.salary_structure_id) {
            errors.salary_structure_id = 'Salary structure is required';
        }
        if (!bulkAssignData.effective_from) {
            errors.effective_from = 'Effective from date is required';
        }
        if (bulkAssignData.custom_base_salary && bulkAssignData.custom_base_salary <= 0) {
            errors.custom_base_salary = 'Custom base salary must be greater than zero';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // ==================== MODAL HANDLERS ====================

    const handleSalaryBreakdownClick = (employeeId) => {
        if (!uiPermissions.canView) {
            showAlert('You do not have permission to view salary breakdowns', 'warning');
            return;
        }
        fetchEmployeeSalaryBreakdown(employeeId);
    };

    const handleBulkAssignClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to assign salary structures', 'warning');
            return;
        }
        resetBulkAssignForm();
        setShowBulkAssignModal(true);
    };

    // Form handlers
    const handleBulkAssignInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setBulkAssignData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));

        if (formErrors[name]) {
            setFormErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    const handleEmployeeSelection = (employeeId) => {
        setBulkAssignData(prev => ({
            ...prev,
            employee_ids: prev.employee_ids.includes(employeeId)
                ? prev.employee_ids.filter(id => id !== employeeId)
                : [...prev.employee_ids, employeeId]
        }));
    };

    const handleSelectAllEmployees = () => {
        const allIds = employeesWithoutStructure.map(emp => emp.employee_id);
        setBulkAssignData(prev => ({
            ...prev,
            employee_ids: prev.employee_ids.length === allIds.length ? [] : allIds
        }));
    };

    const handleBulkAssignSubmit = async () => {
        if (!validateBulkAssignForm()) return;

        setSubmitLoading(true);
        try {
            const result = await bulkAssignStructures(bulkAssignData);
            setShowBulkAssignModal(false);
            resetBulkAssignForm();
            showAlert(`Successfully assigned structure to ${result.assignments?.length || 0} employees`, 'success');
            // await fetchEmployees();
            await fetchRelatedData();
            await fetchEmployeesWithoutStructure();
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleExportSubmit = async () => {
        // Mock export functionality
        showAlert('Export functionality will be implemented', 'info');
        setShowExportModal(false);
    };

    // ==================== COMPUTED VALUES ====================

    const displayedEmployees = useMemo(() => {
        let employeeList = [];

        if (statusFilter === 'without_structure') {
            employeeList = employeesWithoutStructure;
        } else if (statusFilter === 'with_structure') {
            const withoutStructureIds = employeesWithoutStructure.map(emp => emp.employee_id);
            employeeList = employees.filter(emp => !withoutStructureIds.includes(emp.employee_id));
        } else {
            employeeList = employees;
        }

        return employeeList.filter(employee => {
            // Search filter - search by name and employee ID
            const matchesSearch = searchTerm === '' ||
                (employee.employee_full_name || employee.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                (employee.employee_id || '').toString().includes(searchTerm.toLowerCase());

            // Company filter - try multiple possible field names
            const matchesCompany = companyFilter === '' ||
                (employee.employee_company_id || employee.company_id || employee.company) === parseInt(companyFilter) ||
                (employee.employee_company_name || employee.company_name || '').toLowerCase().includes(
                    companies.find(c => c.id === parseInt(companyFilter))?.name?.toLowerCase() || ''
                );

            // Location filter - try multiple possible field names
            // const matchesLocation = locationFilter === '' ||
            //     (employee.employee_location_id || employee.location_id || employee.location) === parseInt(locationFilter) ||
            //     (employee.employee_location_name || employee.location_name || '').toLowerCase().includes(
            //         filteredLocations.find(l => l.id === parseInt(locationFilter))?.name?.toLowerCase() || ''
            //     );

            // Department filter - try multiple possible field names
            const matchesDepartment = departmentFilter === '' ||
                (employee.employee_department_id || employee.department_id || employee.department) === parseInt(departmentFilter) ||
                (employee.employee_department_name || employee.department_name || '').toLowerCase().includes(
                    filteredDepartments.find(d => d.id === parseInt(departmentFilter))?.name?.toLowerCase() || ''
                );

            return matchesSearch && matchesCompany && matchesDepartment;
        });
    }, [employees, employeesWithoutStructure, searchTerm, companyFilter, departmentFilter, statusFilter, companies, filteredDepartments]);


    // Pagination
    const totalPages = Math.ceil(displayedEmployees.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentEmployees = displayedEmployees.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, companyFilter, locationFilter, departmentFilter, statusFilter]);

    const clearFilters = () => {
        setSearchTerm('');
        setCompanyFilter('');
        setLocationFilter('');
        setDepartmentFilter('');
        setStatusFilter('with_structure');
        setCurrentPage(1);
    };

    const formatCurrency = (amount) => {
        if (!amount) return '0';
        return new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

    // Loading states
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Payroll Management" title="Employee Salary Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <Spinner animation="border" variant="primary" />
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
                <PageTitle subName="Payroll Management" title="Employee Salary Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <Spinner animation="border" variant="primary" />
                                    <span className="ms-2">Loading employee data...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="employee-salary-management" requiredAction="view">
            <>
                <PageTitle subName="Payroll Management" title="Employee Salary Management" />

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

                {/* Stats Cards */}
                <Row className="mb-4">
                    <Col md={3}>
                        <Card className="border-0 bg-primary bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:users-group-rounded-broken" className="text-primary fs-24 mb-2" />
                                <h4 className="mb-1 text-primary">{employees.length}</h4>
                                <p className="text-muted mb-0 fs-12">Total Active Employees</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-success bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:check-circle-broken" className="text-success fs-24 mb-2" />
                                <h4 className="mb-1 text-success">{employees.length - employeesWithoutStructure.length}</h4>
                                <p className="text-muted mb-0 fs-12">With Salary Structure</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-warning bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:user-minus-broken" className="text-warning fs-24 mb-2" />
                                <h4 className="mb-1 text-warning">{employeesWithoutStructure.length}</h4>
                                <p className="text-muted mb-0 fs-12">Without Structure</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-info bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:bookmark-circle-broken" className="text-info fs-24 mb-2" />
                                <h4 className="mb-1 text-info">{salaryStructures.length}</h4>
                                <p className="text-muted mb-0 fs-12">Available Structures</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader className="border-bottom">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <CardTitle as={'h4'} className="mb-0">
                                        Employee Salary Management
                                        {uiPermissions.isReadOnly && (
                                            <Badge bg="secondary" className="ms-2">
                                                <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                                Read Only
                                            </Badge>
                                        )}
                                    </CardTitle>
                                    <div className="d-flex gap-2 flex-wrap">
                                        {employeesWithoutStructure.length > 0 && uiPermissions.canCreate && (
                                            <Button variant="outline-warning" size="sm" onClick={handleBulkAssignClick}>
                                                <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-1" />
                                                Bulk Assign ({employeesWithoutStructure.length})
                                            </Button>
                                        )}
                                    </div>
                                </div>

                                {/* Search and Filters */}
                                <Row className="g-3">
                                    <Col md={3}>
                                        <InputGroup>
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-broken" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search by name or ID..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={companyFilter}
                                            onChange={(e) => handleCompanyFilterChange(e.target.value)}
                                            disabled={loading}
                                        >
                                            <option value="">All Companies</option>
                                            {companies.map(company => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={locationFilter}
                                            onChange={(e) => handleLocationFilterChange(e.target.value)}
                                            disabled={!companyFilter || loading}
                                        >
                                            <option value="">All Locations</option>
                                            {filteredLocations.map(location => (
                                                <option key={location.id} value={location.id}>
                                                    {location.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={departmentFilter}
                                            onChange={(e) => handleDepartmentFilterChange(e.target.value)}
                                            disabled={!companyFilter || !locationFilter || loading}
                                        >
                                            <option value="">All Departments</option>
                                            {filteredDepartments.map(department => (
                                                <option key={department.id} value={department.id}>
                                                    {department.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={statusFilter}
                                            onChange={(e) => setStatusFilter(e.target.value)}
                                        >
                                            <option value="with_structure">With Structure</option>
                                            <option value="without_structure">Without Structure</option>
                                            <option value="all">All Employees</option>
                                        </Form.Select>
                                    </Col>
                                    <Col md={1}>
                                        <Button
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                            disabled={!searchTerm && !companyFilter && !locationFilter && !departmentFilter && statusFilter === 'with_structure'}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" />
                                        </Button>
                                    </Col>
                                </Row>

                                {/* Filter Summary */}
                                {(searchTerm || companyFilter || locationFilter || departmentFilter || statusFilter !== 'with_structure') && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {displayedEmployees.length} of {employees.length} employees
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {companyFilter && <span className="ms-1">• Company: &quot;{companies.find(c => c.id === parseInt(companyFilter))?.name}&quot;</span>}
                                            {locationFilter && <span className="ms-1">• Location: &quot;{filteredLocations.find(l => l.id === parseInt(locationFilter))?.name}&quot;</span>}
                                            {departmentFilter && <span className="ms-1">• Department: &quot;{filteredDepartments.find(d => d.id === parseInt(departmentFilter))?.name}&quot;</span>}
                                            {statusFilter !== 'with_structure' && <span className="ms-1">• Status: {statusFilter.replace('_', ' ')}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentEmployees.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Employees Found</h5>
                                        <p className="text-muted mb-3">
                                            {displayedEmployees.length === 0 && employees.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "No employees available to display"
                                            }
                                        </p>
                                        {displayedEmployees.length === 0 && employees.length > 0 && (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        )}
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th style={{ width: '50px' }}>#</th>
                                                    <th>Employee</th>
                                                    <th>Company</th>
                                                    <th>Department</th>
                                                    <th>Position</th>
                                                    <th>Salary Status</th>
                                                    <th style={{ width: '200px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentEmployees.map((employee, idx) => {
                                                    const hasStructure = !employeesWithoutStructure.some(emp => emp.employee_id === employee.employee_id);

                                                    return (
                                                        <tr key={employee.employee_id}>
                                                            <td>{startIndex + idx + 1}</td>
                                                            <td>
                                                                <div className="d-flex align-items-center gap-2">
                                                                    <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                        <IconifyIcon icon="solar:user-broken" className="text-primary fs-18" />
                                                                    </div>
                                                                    <div>
                                                                        <span className="text-dark fw-medium fs-15">
                                                                            {employee.employee_full_name || employee.full_name || 'N/A'}
                                                                        </span>
                                                                        <small className="text-muted d-block">
                                                                            ID: {employee.employee_id}
                                                                        </small>
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <span className="text-dark">
                                                                    {employee.employee_company_name || employee.company_name || 'N/A'}
                                                                </span>
                                                                {(employee.employee_location_name || employee.location_name) && (
                                                                    <small className="text-muted d-block">
                                                                        📍 {employee.employee_location_name || employee.location_name}
                                                                    </small>
                                                                )}
                                                            </td>
                                                            <td>
                                                                <span className="text-dark">
                                                                    {employee.employee_department_name || employee.department_name || 'N/A'}
                                                                </span>
                                                            </td>
                                                            <td>
                                                                <span className="text-dark">
                                                                    {employee.employee_designation_name || employee.designation_title || 'N/A'}
                                                                </span>
                                                            </td>
                                                            <td>
                                                                {hasStructure ? (
                                                                    <Badge bg="success" className="fs-12">
                                                                        <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                                                        Structure Assigned
                                                                    </Badge>
                                                                ) : (
                                                                    <Badge bg="warning" className="fs-12">
                                                                        <IconifyIcon icon="solar:clock-circle-broken" className="me-1" />
                                                                        No Structure
                                                                    </Badge>
                                                                )}
                                                            </td>
                                                            <td>
                                                                <div className="d-flex gap-1 flex-wrap align-items-center">
                                                                    {hasStructure && (
                                                                        <Button
                                                                            variant="outline-primary"
                                                                            size="sm"
                                                                            onClick={() => handleSalaryBreakdownClick(employee.employee_id)}
                                                                            className="d-flex align-items-center"
                                                                            title="View salary breakdown"
                                                                        >
                                                                            <IconifyIcon icon="solar:calculator-broken" className="me-1" />
                                                                            <span className="d-none d-lg-inline">Breakdown</span>
                                                                        </Button>
                                                                    )}

                                                                    {!hasStructure && uiPermissions.canCreate && (
                                                                        <Button
                                                                            variant="outline-primary"
                                                                            size="sm"
                                                                            onClick={() => setBulkAssignData(prev => ({ ...prev, employee_ids: [employee.employee_id] })) || setShowBulkAssignModal(true)}
                                                                            className="d-flex align-items-center"
                                                                            title="Assign Structure"
                                                                        >
                                                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                                            Assign Structure
                                                                        </Button>
                                                                    )}
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, displayedEmployees.length)} of {displayedEmployees.length} employees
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

                {/* Salary Breakdown Modal */}
                <Modal show={showSalaryBreakdownModal} onHide={() => setShowSalaryBreakdownModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:calculator-broken" className="me-2" />
                            Salary Breakdown
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedEmployeeSalary ? (
                            <div>
                                <Row className="mb-4">
                                    <Col md={6}>
                                        <h6 className="text-muted mb-2">Employee Information</h6>
                                        <div className="bg-light-subtle p-3 rounded">
                                            <p className="mb-1"><strong>Employee ID:</strong> {selectedEmployeeSalary.employee_id}</p>
                                            <p className="mb-1"><strong>Calculation Date:</strong> {new Date(selectedEmployeeSalary.calculation_date).toLocaleDateString()}</p>
                                            <p className="mb-0"><strong>Structure:</strong> {selectedEmployeeSalary.salary_structure?.name}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <h6 className="text-muted mb-2">Salary Summary</h6>
                                        <div className="bg-primary bg-opacity-10 p-3 rounded">
                                            <p className="mb-1"><strong>Base Salary:</strong> ৳{formatCurrency(selectedEmployeeSalary.base_salary)}</p>
                                            <p className="mb-1"><strong>Gross Salary:</strong> ৳{formatCurrency(selectedEmployeeSalary.totals?.gross_salary)}</p>
                                            <p className="mb-0 text-primary fs-18"><strong>Net Salary:</strong> ৳{formatCurrency(selectedEmployeeSalary.totals?.net_salary)}</p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <h6 className="text-success mb-3">
                                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                                            Allowances (৳{formatCurrency(selectedEmployeeSalary.totals?.total_allowances)})
                                        </h6>
                                        {selectedEmployeeSalary.allowances?.length > 0 ? (
                                            <div className="border rounded p-3">
                                                {selectedEmployeeSalary.allowances.map((allowance, index) => (
                                                    <div key={index} className="d-flex justify-content-between align-items-center py-2 border-bottom">
                                                        <span>{allowance.type}</span>
                                                        <span className="text-success fw-medium">+৳{formatCurrency(allowance.amount)}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="text-center text-muted py-3">
                                                <IconifyIcon icon="solar:file-broken" className="fs-24 mb-2" />
                                                <p>No allowances found</p>
                                            </div>
                                        )}
                                    </Col>
                                    <Col md={6}>
                                        <h6 className="text-danger mb-3">
                                            <IconifyIcon icon="solar:minus-circle-broken" className="me-2" />
                                            Deductions (৳{formatCurrency(selectedEmployeeSalary.totals?.total_deductions)})
                                        </h6>
                                        {selectedEmployeeSalary.deductions?.length > 0 ? (
                                            <div className="border rounded p-3">
                                                {selectedEmployeeSalary.deductions.map((deduction, index) => (
                                                    <div key={index} className="d-flex justify-content-between align-items-center py-2 border-bottom">
                                                        <span>{deduction.type}</span>
                                                        <span className="text-danger fw-medium">-৳{formatCurrency(deduction.amount)}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="text-center text-muted py-3">
                                                <IconifyIcon icon="solar:file-broken" className="fs-24 mb-2" />
                                                <p>No deductions found</p>
                                            </div>
                                        )}
                                    </Col>
                                </Row>
                            </div>
                        ) : (
                            <div className="text-center py-4">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-3 text-muted">Loading salary breakdown...</p>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowSalaryBreakdownModal(false)}>
                            Close
                        </Button>
                        {uiPermissions.canGenerate && selectedEmployeeSalary && (
                            <Button variant="primary" onClick={() => showAlert('Pay slip generation will be implemented', 'info')}>
                                <IconifyIcon icon="solar:document-broken" className="me-1" />
                                Generate Pay Slip
                            </Button>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Bulk Assign Modal */}
                <Modal show={showBulkAssignModal} onHide={() => setShowBulkAssignModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-2" />
                            Bulk Assign Salary Structure
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Salary Structure <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="salary_structure_id"
                                        value={bulkAssignData.salary_structure_id}
                                        onChange={handleBulkAssignInputChange}
                                        isInvalid={!!formErrors.salary_structure_id}
                                    >
                                        <option value="">Select Structure</option>
                                        {salaryStructures.map(structure => (
                                            <option key={structure.id} value={structure.id}>
                                                {structure.structure_name} - {structure.company_name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.salary_structure_id}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Effective From <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="date"
                                        name="effective_from"
                                        value={bulkAssignData.effective_from}
                                        onChange={handleBulkAssignInputChange}
                                        isInvalid={!!formErrors.effective_from}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.effective_from}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Custom Base Salary</Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="custom_base_salary"
                                        value={bulkAssignData.custom_base_salary}
                                        onChange={handleBulkAssignInputChange}
                                        placeholder="Override default base salary (optional)"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.custom_base_salary}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.custom_base_salary}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <div className="mb-3">
                            <div className="d-flex justify-content-between align-items-center mb-2">
                                <Form.Label>Select Employees <span className="text-danger">*</span></Form.Label>
                                <Button
                                    variant="outline-primary"
                                    size="sm"
                                    onClick={handleSelectAllEmployees}
                                >
                                    {bulkAssignData.employee_ids.length === employeesWithoutStructure.length ? 'Deselect All' : 'Select All'}
                                </Button>
                            </div>

                            {formErrors.employee_ids && (
                                <div className="text-danger small mb-2">{formErrors.employee_ids}</div>
                            )}

                            <div className="border rounded p-3" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                {employeesWithoutStructure.length > 0 ? (
                                    employeesWithoutStructure.map(employee => (
                                        <div key={employee.employee_id} className="form-check py-2">
                                            <input
                                                className="form-check-input"
                                                type="checkbox"
                                                id={`employee_${employee.employee_id}`}
                                                checked={bulkAssignData.employee_ids.includes(employee.employee_id)}
                                                onChange={() => handleEmployeeSelection(employee.employee_id)}
                                            />
                                            <label className="form-check-label" htmlFor={`employee_${employee.employee_id}`}>
                                                <div className="d-flex align-items-center">
                                                    <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-2">
                                                        <IconifyIcon icon="solar:user-broken" className="text-primary" />
                                                    </div>
                                                    <div>
                                                        <div className="fw-medium">{employee.full_name}</div>
                                                        <small className="text-muted">ID: {employee.employee_id} • {employee.department_name || 'N/A'}</small>
                                                    </div>
                                                </div>
                                            </label>
                                        </div>
                                    ))
                                ) : (
                                    <div className="text-center text-muted py-3">
                                        <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-24 mb-2" />
                                        <p>All employees have salary structures assigned</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {bulkAssignData.employee_ids.length > 0 && (
                            <div className="bg-light-subtle p-3 rounded">
                                <small className="text-muted">
                                    Selected {bulkAssignData.employee_ids.length} of {employeesWithoutStructure.length} employees
                                </small>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowBulkAssignModal(false)} disabled={submitLoading}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleBulkAssignSubmit}
                            disabled={submitLoading || bulkAssignData.employee_ids.length === 0}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Assigning...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Assign to {bulkAssignData.employee_ids.length} Employee{bulkAssignData.employee_ids.length !== 1 ? 's' : ''}
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Analysis Modal */}
                <Modal show={showAnalysisModal} onHide={() => setShowAnalysisModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:chart-broken" className="me-2" />
                            Salary Analysis Report
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {salaryAnalysis ? (
                            <div>
                                <Row className="mb-4">
                                    <Col md={3}>
                                        <div className="text-center bg-primary bg-opacity-10 p-3 rounded">
                                            <h3 className="text-primary mb-1">{salaryAnalysis.total_employees}</h3>
                                            <small className="text-muted">Total Employees</small>
                                        </div>
                                    </Col>
                                    <Col md={3}>
                                        <div className="text-center bg-success bg-opacity-10 p-3 rounded">
                                            <h3 className="text-success mb-1">{salaryAnalysis.employees_with_structure}</h3>
                                            <small className="text-muted">With Structure</small>
                                        </div>
                                    </Col>
                                    <Col md={3}>
                                        <div className="text-center bg-warning bg-opacity-10 p-3 rounded">
                                            <h3 className="text-warning mb-1">{salaryAnalysis.employees_without_structure}</h3>
                                            <small className="text-muted">Without Structure</small>
                                        </div>
                                    </Col>
                                    <Col md={3}>
                                        <div className="text-center bg-info bg-opacity-10 p-3 rounded">
                                            <h3 className="text-info mb-1">৳{formatCurrency(salaryAnalysis.average_salary)}</h3>
                                            <small className="text-muted">Average Salary</small>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <h6 className="mb-3">Salary Distribution</h6>
                                        <Table striped bordered size="sm">
                                            <thead>
                                                <tr>
                                                    <th>Salary Range</th>
                                                    <th>Employees</th>
                                                    <th>Percentage</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {salaryAnalysis.salary_distribution?.map((item, index) => (
                                                    <tr key={index}>
                                                        <td>{item.range}</td>
                                                        <td>{item.count}</td>
                                                        <td>{item.percentage}%</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </Table>
                                    </Col>
                                    <Col md={6}>
                                        <h6 className="mb-3">Department Breakdown</h6>
                                        <Table striped bordered size="sm">
                                            <thead>
                                                <tr>
                                                    <th>Department</th>
                                                    <th>Employees</th>
                                                    <th>Avg. Salary</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {salaryAnalysis.department_breakdown?.map((item, index) => (
                                                    <tr key={index}>
                                                        <td>{item.department}</td>
                                                        <td>{item.employees}</td>
                                                        <td>৳{formatCurrency(item.avg_salary)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </Table>
                                    </Col>
                                </Row>
                            </div>
                        ) : (
                            <div className="text-center py-4">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-3 text-muted">Generating analysis...</p>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowAnalysisModal(false)}>
                            Close
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Export Modal */}
                <Modal show={showExportModal} onHide={() => setShowExportModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:export-broken" className="me-2" />
                            Export Data
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form.Group className="mb-3">
                            <Form.Label>Export Type</Form.Label>
                            <Form.Select
                                name="export_type"
                                value={exportData.export_type}
                                onChange={(e) => setExportData(prev => ({ ...prev, export_type: e.target.value }))}
                            >
                                <option value="salary_breakdown">Salary Breakdown</option>
                                <option value="employee_list">Employee List</option>
                                <option value="analysis_report">Analysis Report</option>
                            </Form.Select>
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Date Range</Form.Label>
                            <Form.Select
                                name="date_range"
                                value={exportData.date_range}
                                onChange={(e) => setExportData(prev => ({ ...prev, date_range: e.target.value }))}
                            >
                                <option value="current_month">Current Month</option>
                                <option value="last_month">Last Month</option>
                                <option value="current_quarter">Current Quarter</option>
                                <option value="current_year">Current Year</option>
                            </Form.Select>
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Check
                                type="checkbox"
                                name="include_inactive"
                                checked={exportData.include_inactive}
                                onChange={(e) => setExportData(prev => ({ ...prev, include_inactive: e.target.checked }))}
                                label="Include inactive employees"
                            />
                        </Form.Group>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowExportModal(false)}>
                            Cancel
                        </Button>
                        <Button variant="primary" onClick={handleExportSubmit}>
                            <IconifyIcon icon="solar:download-broken" className="me-1" />
                            Export
                        </Button>
                    </Modal.Footer>
                </Modal>

                <style jsx>{`
                    .hover-shadow:hover {
                        box-shadow: 0 4px 12px rgba(0,0,0,0.1);
                        transform: translateY(-1px);
                        transition: all 0.2s ease;
                    }

                    .table-hover tbody tr:hover {
                        background-color: rgba(0, 0, 0, 0.02);
                    }

                    .avatar-sm {
                        width: 32px;
                        height: 32px;
                        font-size: 0.875rem;
                        display: flex !important;
                        align-items: center;
                        justify-content: center;
                    }

                    .fs-12 {
                        font-size: 0.75rem;
                    }

                    .fs-15 {
                        font-size: 0.9375rem;
                    }

                    .fs-18 {
                        font-size: 1.125rem;
                    }

                    .fs-24 {
                        font-size: 1.5rem;
                    }

                    .fs-48 {
                        font-size: 3rem;
                    }
                `}</style>
            </>
        </PageAccessGuard>
    );
};

export default EmployeeSalaryManagementPage;