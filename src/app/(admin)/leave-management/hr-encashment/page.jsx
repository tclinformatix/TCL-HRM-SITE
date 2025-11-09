'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form,
    InputGroup, Alert, Badge, Table, Spinner, Modal
} from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import BaseURL from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const HREncashmentPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // ✅ PERMISSIONS: Hook for hr-encashment permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('hr-encashment', ['view', 'create', 'update', 'delete']);

    // ✅ PERMISSIONS: UI permissions object
    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // State Management
    const [companies, setCompanies] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [encashmentRequests, setEncashmentRequests] = useState([]);
    const [filteredRequests, setFilteredRequests] = useState([]);
    const [modalDataLoading, setModalDataLoading] = useState(false);
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [confirmAction, setConfirmAction] = useState(null);

    // Loading states
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Filter States
    const [selectedCompany, setSelectedCompany] = useState('');
    const [selectedStatus, setSelectedStatus] = useState('');
    const [selectedEmployee, setSelectedEmployee] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');
    const [showEmployeeDropdown, setShowEmployeeDropdown] = useState(false);
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());

    // Modal States
    const [showModal, setShowModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [modalMode, setModalMode] = useState('create'); // 'create', 'edit', 'view'
    const [selectedRequest, setSelectedRequest] = useState(null);

    const [filteredEmployees, setFilteredEmployees] = useState([]);
    const [validationErrors, setValidationErrors] = useState({});

    // Form States
    const [formData, setFormData] = useState({
        company: '',
        employee: '',
        number_of_days_requested: '',
        status: 'Pending'
    });

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Status options
    const statusOptions = [
        { value: '', label: 'All Status' },
        { value: 'Pending', label: 'Pending' },
        { value: 'Approved', label: 'Approved' },
        { value: 'Rejected', label: 'Rejected' },
        { value: 'Cancelled', label: 'Cancelled' }
    ];

    // Helper Functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    const employeeDropdownRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (employeeDropdownRef.current && !employeeDropdownRef.current.contains(event.target)) {
                setShowEmployeeDropdown(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Confirmation Modal Handlers
    const handleConfirmAction = (action, request) => {
        setConfirmAction({ type: action, request });
        setShowConfirmModal(true);
    };

    const handleConfirmCancel = () => {
        setShowConfirmModal(false);
        setConfirmAction(null);
    };

    const executeConfirmAction = () => {
        if (!confirmAction) return;

        switch (confirmAction.type) {
            case 'delete':
                handleDeleteRequest(confirmAction.request.id);
                break;
            default:
                break;
        }
        setShowConfirmModal(false);
        setConfirmAction(null);
    };

    // Generate year options (current year and previous 5 years)
    const yearOptions = useMemo(() => {
        const currentYear = new Date().getFullYear();
        const years = [];
        for (let i = 0; i <= 5; i++) {
            years.push({
                value: (currentYear - i).toString(),
                label: (currentYear - i).toString()
            });
        }
        return years;
    }, []);

    // API Calls
    const fetchCompanies = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                }
            });
            const data = await response.json();
            if (response.ok) {
                setCompanies(data || []);
            }
        } catch (error) {
            console.error('Error fetching companies:', error);
        }
    };

    const fetchEmployees = async (companyId = null) => {
        try {
            const url = companyId
                ? `${API_BASE_URL}/api/employee/employees/fetch-all-employees-by-company/${companyId}/`
                : `${API_BASE_URL}/api/employee/employees/fetch-all/`;

            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                }
            });
            const data = await response.json();
            if (response.ok) {
                setEmployees(data || []);
            }
        } catch (error) {
            console.error('Error fetching employees:', error);
        }
    };

    const fetchEncashmentRequests = async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/encashment/hr/fetch/?encashment_year=${selectedYear}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                }
            });
            const data = await response.json();
            if (response.ok) {
                setEncashmentRequests(data.encashemnts || []);
                setFilteredRequests(data.encashemnts || []);
            } else {
                showAlert(data.error || 'Failed to fetch encashment requests', 'danger');
            }
        } catch (error) {
            console.error('Error fetching encashment requests:', error);
            showAlert('Error fetching encashment requests', 'danger');
        } finally {
            setLoading(false);
        }
    };

    // Initial data fetch
    useEffect(() => {
        if (uiPermissions.canView) {
            fetchCompanies();
            fetchEmployees();
            fetchEncashmentRequests();
        }
    }, [uiPermissions.canView, selectedYear]);

    // Filtering Logic
    useEffect(() => {
        let filtered = [...encashmentRequests];

        // Filter by company
        if (selectedCompany) {
            filtered = filtered.filter(req => req.employee?.employee_company?.id === parseInt(selectedCompany));
        }

        // Filter by employee
        if (selectedEmployee) {
            filtered = filtered.filter(req => req.employee?.id === parseInt(selectedEmployee));
        }

        // Filter by status
        if (selectedStatus) {
            filtered = filtered.filter(req => req.status === selectedStatus);
        }

        // Filter by search term
        if (searchTerm) {
            filtered = filtered.filter(req =>
                req.employee?.employee_full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                req.employee?.employee_id?.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }

        setFilteredRequests(filtered);
    }, [selectedCompany, selectedEmployee, selectedStatus, searchTerm, encashmentRequests]);

    // Employee filtering for modal
    useEffect(() => {
        if (formData.company) {
            const companyEmployees = employees.filter(emp =>
                emp.employee_company?.id === parseInt(formData.company)
            );
            setFilteredEmployees(companyEmployees);
        } else {
            setFilteredEmployees(employees);
        }
    }, [formData.company, employees]);

    // Filter employees based on search term
    const searchFilteredEmployees = useMemo(() => {
        if (!employeeSearchTerm) return filteredEmployees;
        return filteredEmployees.filter(emp =>
            emp.employee_full_name?.toLowerCase().includes(employeeSearchTerm.toLowerCase()) ||
            emp.employee_id?.toLowerCase().includes(employeeSearchTerm.toLowerCase())
        );
    }, [employeeSearchTerm, filteredEmployees]);

    const SearchableEmployeeDropdown = ({
        employees,
        value,
        onChange,
        placeholder = "Select Employee",
        isInvalid = false,
        name = "employee",
        disabled = false
    }) => {
        const [isOpen, setIsOpen] = useState(false);
        const [searchTerm, setSearchTerm] = useState('');
        const [selectedEmployee, setSelectedEmployee] = useState(null);

        useEffect(() => {
            if (value) {
                const employee = employees.find(emp => emp.id?.toString() === value.toString());
                setSelectedEmployee(employee);
            } else {
                setSelectedEmployee(null);
            }
        }, [value, employees]);

        const filteredEmployees = useMemo(() => {
            if (!searchTerm) return employees;
            return employees.filter(employee =>
                `${employee.employee_full_name}`
                    .toLowerCase().includes(searchTerm.toLowerCase()) ||
                employee.employee_id?.toString().includes(searchTerm)
            );
        }, [employees, searchTerm]);

        const handleSelect = (employee) => {
            setSelectedEmployee(employee);
            onChange({
                target: {
                    name: name,
                    value: employee.id
                }
            });
            setIsOpen(false);
            setSearchTerm('');
        };

        return (
            <div className="position-relative">
                <div
                    className={`form-control d-flex align-items-center justify-content-between ${isInvalid ? 'is-invalid' : ''} ${disabled ? 'bg-light' : ''}`}
                    style={{ cursor: disabled ? 'not-allowed' : 'pointer' }}
                    onClick={() => !disabled && setIsOpen(!isOpen)}
                >
                    <span className={selectedEmployee ? 'text-dark' : 'text-muted'}>
                        {selectedEmployee ?
                            `${selectedEmployee.employee_full_name} (ID: ${selectedEmployee.employee_id})` :
                            placeholder
                        }
                    </span>
                    <IconifyIcon icon={isOpen ? "solar:alt-arrow-up-broken" : "solar:alt-arrow-down-broken"} />
                </div>

                {isOpen && !disabled && (
                    <div
                        className="dropdown-menu show w-100 shadow-lg"
                        style={{
                            position: 'absolute',
                            top: '100%',
                            left: 0,
                            right: 0,
                            zIndex: 1050,
                            maxHeight: '350px',
                            overflow: 'auto'
                        }}
                    >
                        <div className="p-2">
                            <input
                                type="text"
                                className="form-control form-control-sm"
                                placeholder="Search employees by name or ID..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                autoFocus
                            />
                        </div>

                        {filteredEmployees.length === 0 ? (
                            <div className="dropdown-item-text text-muted text-center py-3">
                                No employees found for this company
                            </div>
                        ) : (
                            filteredEmployees.map(employee => (
                                <button
                                    key={employee.id}
                                    type="button"
                                    className="dropdown-item d-flex align-items-center"
                                    onClick={() => handleSelect(employee)}
                                >
                                    <div className="me-2">
                                        <div className="avatar-xs bg-light rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:user-broken" className="text-muted fs-12" />
                                        </div>
                                    </div>
                                    <div className="flex-grow-1">
                                        <div className="fw-medium">
                                            {employee.employee_full_name}
                                        </div>
                                        <small className="text-muted">ID: {employee.employee_id}</small>
                                    </div>
                                </button>
                            ))
                        )}
                    </div>
                )}
            </div>
        );
    };

    // Form Handlers
    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
        // Clear validation error for this field
        if (validationErrors[name]) {
            setValidationErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    const handleEmployeeSelect = (employee) => {
        setFormData(prev => ({
            ...prev,
            employee: employee.id
        }));
        setEmployeeSearchTerm(employee.employee_full_name);
        setShowEmployeeDropdown(false);
        if (validationErrors.employee) {
            setValidationErrors(prev => ({
                ...prev,
                employee: ''
            }));
        }
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.company) {
            errors.company = 'Company is required';
        }
        if (!formData.employee) {
            errors.employee = 'Employee is required';
        }
        if (!formData.number_of_days_requested || formData.number_of_days_requested <= 0) {
            errors.number_of_days_requested = 'Number of days must be greater than 0';
        }

        setValidationErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const resetForm = () => {
        setFormData({
            company: '',
            employee: '',
            number_of_days_requested: '',
            status: 'Pending'
        });
        setEmployeeSearchTerm('');
        setValidationErrors({});
        setSelectedRequest(null);
    };

    const handleOpenModal = (mode, request = null) => {
        setModalMode(mode);
        if (request) {
            setSelectedRequest(request);
            setFormData({
                company: request.employee?.employee_company?.id || '',
                employee: request.employee?.id || '',
                number_of_days_requested: request.number_of_days_requested || '',
                status: request.status || 'Pending'
            });
            setEmployeeSearchTerm(request.employee?.employee_full_name || '');
        } else {
            resetForm();
        }
        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        resetForm();
    };

    const handleCreateRequest = async () => {
        if (!validateForm()) {
            showAlert('Please fill all required fields correctly', 'danger');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/encashment/hr/create/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    employee: formData.employee,
                    number_of_days_requested: parseInt(formData.number_of_days_requested)
                })
            });

            const data = await response.json();

            if (response.ok) {
                showAlert('Encashment request created successfully', 'success');
                handleCloseModal();
                fetchEncashmentRequests();
            } else {
                showAlert(data.error || 'Failed to create encashment request', 'danger');
            }
        } catch (error) {
            console.error('Error creating encashment request:', error);
            showAlert('Error creating encashment request', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleUpdateRequest = async () => {
        if (!validateForm()) {
            showAlert('Please fill all required fields correctly', 'danger');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/encashment/hr/${selectedRequest.id}/update/`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    employee: formData.employee,
                    number_of_days_requested: parseInt(formData.number_of_days_requested)
                })
            });

            const data = await response.json();

            if (response.ok) {
                showAlert('Encashment request updated successfully', 'success');
                handleCloseModal();
                fetchEncashmentRequests();
            } else {
                showAlert(data.error || 'Failed to update encashment request', 'danger');
            }
        } catch (error) {
            console.error('Error updating encashment request:', error);
            showAlert('Error updating encashment request', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDeleteRequest = async (requestId) => {
        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/encashment/hr/${requestId}/delete/`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                }
            });

            const data = await response.json();

            if (response.ok) {
                showAlert('Encashment request deleted successfully', 'success');
                fetchEncashmentRequests();
            } else {
                showAlert(data.error || 'Failed to delete encashment request', 'danger');
            }
        } catch (error) {
            console.error('Error deleting encashment request:', error);
            showAlert('Error deleting encashment request', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleViewDetails = (request) => {
        setSelectedRequest(request);
        setShowDetailsModal(true);
    };

    // Status badge helper
    const getStatusBadge = (status) => {
        const statusConfig = {
            'Pending': { bg: 'warning', icon: 'solar:clock-circle-broken' },
            'Approved': { bg: 'success', icon: 'solar:check-circle-broken' },
            'Rejected': { bg: 'danger', icon: 'solar:close-circle-broken' },
            'Cancelled': { bg: 'secondary', icon: 'solar:forbidden-circle-broken' }
        };

        const config = statusConfig[status] || statusConfig['Pending'];

        return (
            <Badge bg={config.bg} className="d-flex align-items-center gap-1" style={{ width: 'fit-content' }}>
                <IconifyIcon icon={config.icon} />
                {status}
            </Badge>
        );
    };

    // Calculate statistics
    const statistics = useMemo(() => {
        const stats = {
            total: filteredRequests.length,
            pending: filteredRequests.filter(r => r.status === 'Pending').length,
            approved: filteredRequests.filter(r => r.status === 'Approved').length,
            rejected: filteredRequests.filter(r => r.status === 'Rejected').length,
            totalDays: filteredRequests.reduce((sum, r) => sum + (r.number_of_days_requested || 0), 0),
            totalAmount: filteredRequests.reduce((sum, r) => sum + parseFloat(r.total_amount_encashed || 0), 0)
        };
        return stats;
    }, [filteredRequests]);

    return (
        <PageAccessGuard featureName="hr-encashment" requiredAction="view">
            <>
                <PageTitle title="HR Encashment Management" />

                {/* Alert */}
                {alert.show && (
                    <Alert variant={alert.type} dismissible onClose={() => setAlert({ show: false, message: '', type: '' })}>
                        <div className="d-flex align-items-center">
                            <IconifyIcon
                                icon={alert.type === 'success' ? 'solar:check-circle-broken' : 'solar:danger-circle-broken'}
                                className="me-2"
                            />
                            {alert.message}
                        </div>
                    </Alert>
                )}

                {/* Statistics Cards */}
                <Row className="mb-4">
                    <Col lg={3} md={6} className="mb-3">
                        <Card className="border-0 shadow-sm">
                            <CardBody>
                                <div className="d-flex align-items-center justify-content-between">
                                    <div>
                                        <p className="text-muted mb-1 small">Total Requests</p>
                                        <h3 className="mb-0">{statistics.total}</h3>
                                    </div>
                                    <div className="bg-primary bg-opacity-10 p-3 rounded">
                                        <IconifyIcon icon="solar:document-text-broken" className="text-primary" fontSize="24px" />
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col lg={3} md={6} className="mb-3">
                        <Card className="border-0 shadow-sm">
                            <CardBody>
                                <div className="d-flex align-items-center justify-content-between">
                                    <div>
                                        <p className="text-muted mb-1 small">Pending</p>
                                        <h3 className="mb-0">{statistics.pending}</h3>
                                    </div>
                                    <div className="bg-warning bg-opacity-10 p-3 rounded">
                                        <IconifyIcon icon="solar:clock-circle-broken" className="text-warning" fontSize="24px" />
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col lg={3} md={6} className="mb-3">
                        <Card className="border-0 shadow-sm">
                            <CardBody>
                                <div className="d-flex align-items-center justify-content-between">
                                    <div>
                                        <p className="text-muted mb-1 small">Total Days</p>
                                        <h3 className="mb-0">{statistics.totalDays}</h3>
                                    </div>
                                    <div className="bg-info bg-opacity-10 p-3 rounded">
                                        <IconifyIcon icon="solar:calendar-broken" className="text-info" fontSize="24px" />
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col lg={3} md={6} className="mb-3">
                        <Card className="border-0 shadow-sm">
                            <CardBody>
                                <div className="d-flex align-items-center justify-content-between">
                                    <div>
                                        <p className="text-muted mb-1 small">Total Amount</p>
                                        <h3 className="mb-0">৳{statistics.totalAmount.toFixed(2)}</h3>
                                    </div>
                                    <div className="bg-success bg-opacity-10 p-3 rounded">
                                        <IconifyIcon icon="solar:dollar-broken" className="text-success" fontSize="24px" />
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* Filters and Actions */}
                <Card className="border-0 shadow-sm mb-4">
                    <CardBody>
                        <Row className="g-3">
                            {/* Year Filter */}
                            <Col lg={2} md={4} sm={6}>
                                <Form.Group>
                                    <Form.Label className="small mb-1">
                                        <IconifyIcon icon="solar:calendar-broken" className="me-1" />
                                        Year
                                    </Form.Label>
                                    <Form.Select
                                        size="sm"
                                        value={selectedYear}
                                        onChange={(e) => setSelectedYear(e.target.value)}
                                    >
                                        {yearOptions.map(year => (
                                            <option key={year.value} value={year.value}>{year.label}</option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>

                            {/* Company Filter */}
                            <Col lg={2} md={4} sm={6}>
                                <Form.Group>
                                    <Form.Label className="small mb-1">
                                        <IconifyIcon icon="solar:buildings-2-broken" className="me-1" />
                                        Company
                                    </Form.Label>
                                    <Form.Select
                                        size="sm"
                                        value={selectedCompany}
                                        onChange={(e) => setSelectedCompany(e.target.value)}
                                    >
                                        <option value="">All Companies</option>
                                        {companies.map(company => (
                                            <option key={company.id} value={company.id}>{company.name}</option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>

                            {/* Employee Filter */}
                            <Col lg={2} md={4} sm={6}>
                                <Form.Group>
                                    <Form.Label className="small mb-1">
                                        <IconifyIcon icon="solar:user-broken" className="me-1" />
                                        Employee
                                    </Form.Label>
                                    <Form.Select
                                        size="sm"
                                        value={selectedEmployee}
                                        onChange={(e) => setSelectedEmployee(e.target.value)}
                                    >
                                        <option value="">All Employees</option>
                                        {employees.map(emp => (
                                            <option key={emp.id} value={emp.id}>
                                                {emp.employee_full_name} ({emp.employee_id})
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>

                            {/* Status Filter */}
                            <Col lg={2} md={4} sm={6}>
                                <Form.Group>
                                    <Form.Label className="small mb-1">
                                        <IconifyIcon icon="solar:filter-broken" className="me-1" />
                                        Status
                                    </Form.Label>
                                    <Form.Select
                                        size="sm"
                                        value={selectedStatus}
                                        onChange={(e) => setSelectedStatus(e.target.value)}
                                    >
                                        {statusOptions.map(status => (
                                            <option key={status.value} value={status.value}>{status.label}</option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>

                            {/* Search */}
                            <Col lg={3} md={6}>
                                <Form.Group>
                                    <Form.Label className="small mb-1">
                                        <IconifyIcon icon="solar:magnifer-broken" className="me-1" />
                                        Search
                                    </Form.Label>
                                    <InputGroup size="sm">
                                        <InputGroup.Text className="bg-white">
                                            <IconifyIcon icon="solar:magnifer-broken" />
                                        </InputGroup.Text>
                                        <Form.Control
                                            placeholder="Search by employee name or ID"
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                        />
                                    </InputGroup>
                                </Form.Group>
                            </Col>

                            {/* Create Button */}
                            {uiPermissions.canCreate && (
                                <Col lg={1} md={2} className="d-flex align-items-end">
                                    <Button
                                        variant="primary"
                                        size="sm"
                                        className="w-100"
                                        onClick={() => handleOpenModal('create')}
                                    >
                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                        Create
                                    </Button>
                                </Col>
                            )}
                        </Row>
                    </CardBody>
                </Card>

                {/* Table */}
                <Card className="border-0 shadow-sm">
                    <CardBody className="p-0">
                        {loading ? (
                            <div className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-3 text-muted">Loading encashment requests...</p>
                            </div>
                        ) : filteredRequests.length === 0 ? (
                            <div className="text-center py-5">
                                <IconifyIcon icon="solar:inbox-broken" fontSize="48px" className="text-muted mb-3" />
                                <p className="text-muted">No encashment requests found</p>
                            </div>
                        ) : (
                            <div className="table-responsive">
                                <Table hover className="mb-0">
                                    <thead className="bg-light">
                                        <tr>
                                            <th className="border-0 small">#</th>
                                            <th className="border-0 small">Employee</th>
                                            <th className="border-0 small">Company</th>
                                            <th className="border-0 small">Days Requested</th>
                                            <th className="border-0 small">Amount</th>
                                            <th className="border-0 small">Status</th>
                                            <th className="border-0 small">Created At</th>
                                            <th className="border-0 small text-center">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredRequests.map((request, index) => (
                                            <tr key={request.id}>
                                                <td className="small">{index + 1}</td>
                                                <td className="small">
                                                    <div>
                                                        <div className="fw-semibold">{request.employee?.employee_full_name}</div>
                                                        <small className="text-muted">{request.employee?.employee_id}</small>
                                                    </div>
                                                </td>
                                                <td className="small">{request.employee?.employee_company?.name}</td>
                                                <td className="small">{request.number_of_days_requested}</td>
                                                <td className="small">৳{parseFloat(request.total_amount_encashed || 0).toFixed(2)}</td>
                                                <td className="small">{getStatusBadge(request.status)}</td>
                                                <td className="small">
                                                    {new Date(request.created_at).toLocaleDateString('en-US', {
                                                        year: 'numeric',
                                                        month: 'short',
                                                        day: 'numeric'
                                                    })}
                                                </td>
                                                <td className="small">
                                                    <div className="d-flex gap-2 justify-content-center">
                                                        <Button
                                                            variant="outline-info"
                                                            size="sm"
                                                            onClick={() => handleViewDetails(request)}
                                                            title="View Details"
                                                        >
                                                            <IconifyIcon icon="solar:eye-broken" />
                                                        </Button>
                                                        {uiPermissions.canUpdate && request.status === 'Pending' && (
                                                            <Button
                                                                variant="outline-warning"
                                                                size="sm"
                                                                onClick={() => handleOpenModal('edit', request)}
                                                                title="Edit"
                                                            >
                                                                <IconifyIcon icon="solar:pen-broken" />
                                                            </Button>
                                                        )}
                                                        {uiPermissions.canDelete && request.status === 'Pending' && (
                                                            <Button
                                                                variant="outline-danger"
                                                                size="sm"
                                                                onClick={() => handleConfirmAction('delete', request)}
                                                                title="Delete"
                                                            >
                                                                <IconifyIcon icon="solar:trash-bin-trash-broken" />
                                                            </Button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            </div>
                        )}
                    </CardBody>
                </Card>

                {/* Create/Edit Modal */}
                <Modal show={showModal} onHide={handleCloseModal} size="lg" centered>
                    <Modal.Header closeButton className="border-0 pb-0">
                        <Modal.Title>
                            <div className="d-flex align-items-center">
                                <IconifyIcon
                                    icon={modalMode === 'create' ? 'solar:add-circle-broken' : 'solar:pen-broken'}
                                    className="me-2 text-primary"
                                    fontSize="24px"
                                />
                                {modalMode === 'create' ? 'Create Encashment Request' : 'Edit Encashment Request'}
                            </div>
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Row>
                                {/* Company Selection */}
                                <Col md={6} className="mb-3">
                                    <Form.Group>
                                        <Form.Label className="d-flex align-items-center">
                                            <IconifyIcon icon="solar:buildings-2-broken" className="me-2" />
                                            Company <span className="text-danger ms-1">*</span>
                                        </Form.Label>
                                        <Form.Select
                                            name="company"
                                            value={formData.company}
                                            onChange={handleInputChange}
                                            isInvalid={!!validationErrors.company}
                                            disabled={modalMode === 'edit'}
                                        >
                                            <option value="">Select Company</option>
                                            {companies.map(company => (
                                                <option key={company.id} value={company.id}>{company.name}</option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">
                                            {validationErrors.company}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>

                                {/* Employee Selection with Search */}
                                <Col md={6} className="mb-3">
                                    <Form.Group ref={employeeDropdownRef}>
                                        <Form.Label className="d-flex align-items-center">
                                            <IconifyIcon icon="solar:user-broken" className="me-2" />
                                            Employee <span className="text-danger ms-1">*</span>
                                        </Form.Label>
                                        <Form.Control
                                            type="text"
                                            placeholder="Search employee..."
                                            value={employeeSearchTerm}
                                            onChange={(e) => {
                                                setEmployeeSearchTerm(e.target.value);
                                                setShowEmployeeDropdown(true);
                                            }}
                                            onFocus={() => setShowEmployeeDropdown(true)}
                                            isInvalid={!!validationErrors.employee}
                                            disabled={modalMode === 'edit'}
                                        />
                                        {showEmployeeDropdown && searchFilteredEmployees.length > 0 && (
                                            <div className="position-absolute w-100 mt-1 bg-white border rounded shadow-sm" style={{ maxHeight: '200px', overflowY: 'auto', zIndex: 1000 }}>
                                                {searchFilteredEmployees.map(emp => (
                                                    <div
                                                        key={emp.id}
                                                        className="p-2 cursor-pointer hover-bg-light"
                                                        style={{ cursor: 'pointer' }}
                                                        onClick={() => handleEmployeeSelect(emp)}
                                                    >
                                                        <div className="small fw-semibold">{emp.employee_full_name}</div>
                                                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>{emp.employee_id}</div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                        <Form.Control.Feedback type="invalid">
                                            {validationErrors.employee}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>

                                {/* Number of Days */}
                                <Col md={6} className="mb-3">
                                    <Form.Group>
                                        <Form.Label className="d-flex align-items-center">
                                            <IconifyIcon icon="solar:calendar-broken" className="me-2" />
                                            Number of Days <span className="text-danger ms-1">*</span>
                                        </Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="number_of_days_requested"
                                            value={formData.number_of_days_requested}
                                            onChange={handleInputChange}
                                            isInvalid={!!validationErrors.number_of_days_requested}
                                            placeholder="Enter number of days"
                                            min="1"
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {validationErrors.number_of_days_requested}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>

                                {/* Status (for edit mode) */}
                                {modalMode === 'edit' && (
                                    <Col md={6} className="mb-3">
                                        <Form.Group>
                                            <Form.Label className="d-flex align-items-center">
                                                <IconifyIcon icon="solar:flag-broken" className="me-2" />
                                                Status
                                            </Form.Label>
                                            <Form.Control
                                                type="text"
                                                value={formData.status}
                                                disabled
                                            />
                                        </Form.Group>
                                    </Col>
                                )}
                            </Row>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer className="border-0 pt-0">
                        <Button variant="outline-secondary" onClick={handleCloseModal} disabled={submitting}>
                            <IconifyIcon icon="solar:close-circle-broken" className="me-2" />
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={modalMode === 'create' ? handleCreateRequest : handleUpdateRequest}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    {modalMode === 'create' ? 'Creating...' : 'Updating...'}
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon={modalMode === 'create' ? 'solar:add-circle-broken' : 'solar:diskette-broken'} className="me-2" />
                                    {modalMode === 'create' ? 'Create Request' : 'Update Request'}
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Details Modal */}
                <Modal show={showDetailsModal} onHide={() => setShowDetailsModal(false)} size="lg" centered>
                    <Modal.Header closeButton className="border-0 pb-0">
                        <Modal.Title>
                            <div className="d-flex align-items-center">
                                <IconifyIcon icon="solar:document-text-broken" className="me-2 text-info" fontSize="24px" />
                                Encashment Request Details
                            </div>
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedRequest && (
                            <div>
                                <Row className="mb-3">
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <small className="text-muted d-flex align-items-center mb-1">
                                                <IconifyIcon icon="solar:user-broken" className="me-2" />
                                                Employee
                                            </small>
                                            <div className="fw-semibold">{selectedRequest.employee?.employee_full_name}</div>
                                            <small className="text-muted">{selectedRequest.employee?.employee_id}</small>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <small className="text-muted d-flex align-items-center mb-1">
                                                <IconifyIcon icon="solar:buildings-2-broken" className="me-2" />
                                                Company
                                            </small>
                                            <div className="fw-semibold">{selectedRequest.employee?.employee_company?.name}</div>
                                        </div>
                                    </Col>
                                </Row>

                                <Row className="mb-3">
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <small className="text-muted d-flex align-items-center mb-1">
                                                <IconifyIcon icon="solar:calendar-broken" className="me-2" />
                                                Days Requested
                                            </small>
                                            <div className="fw-semibold">{selectedRequest.number_of_days_requested} days</div>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <small className="text-muted d-flex align-items-center mb-1">
                                                <IconifyIcon icon="solar:dollar-broken" className="me-2" />
                                                Total Amount
                                            </small>
                                            <div className="fw-semibold">৳{parseFloat(selectedRequest.total_amount_encashed || 0).toFixed(2)}</div>
                                        </div>
                                    </Col>
                                </Row>

                                <Row className="mb-3">
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <small className="text-muted d-flex align-items-center mb-1">
                                                <IconifyIcon icon="solar:flag-broken" className="me-2" />
                                                Status
                                            </small>
                                            <div>{getStatusBadge(selectedRequest.status)}</div>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <small className="text-muted d-flex align-items-center mb-1">
                                                <IconifyIcon icon="solar:calendar-mark-broken" className="me-2" />
                                                Created At
                                            </small>
                                            <div className="fw-semibold">
                                                {new Date(selectedRequest.created_at).toLocaleDateString('en-US', {
                                                    year: 'numeric',
                                                    month: 'long',
                                                    day: 'numeric',
                                                    hour: '2-digit',
                                                    minute: '2-digit'
                                                })}
                                            </div>
                                        </div>
                                    </Col>
                                </Row>

                                {selectedRequest.updated_at && (
                                    <Row>
                                        <Col md={12}>
                                            <div className="mb-3">
                                                <small className="text-muted d-flex align-items-center mb-1">
                                                    <IconifyIcon icon="solar:calendar-mark-broken" className="me-2" />
                                                    Last Updated
                                                </small>
                                                <div className="fw-semibold">
                                                    {new Date(selectedRequest.updated_at).toLocaleDateString('en-US', {
                                                        year: 'numeric',
                                                        month: 'long',
                                                        day: 'numeric',
                                                        hour: '2-digit',
                                                        minute: '2-digit'
                                                    })}
                                                </div>
                                            </div>
                                        </Col>
                                    </Row>
                                )}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer className="border-0 pt-0">
                        <Button variant="outline-secondary" onClick={() => setShowDetailsModal(false)}>
                            <IconifyIcon icon="solar:close-circle-broken" className="me-2" />
                            Close
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Confirmation Modal */}
                <Modal show={showConfirmModal} onHide={handleConfirmCancel} centered>
                    <Modal.Header closeButton className="border-0 pb-0">
                        <Modal.Title>
                            <div className="d-flex align-items-center">
                                <IconifyIcon icon="solar:danger-triangle-broken" className="me-2 text-warning" fontSize="24px" />
                                Confirm Action
                            </div>
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {confirmAction && (
                            <p>
                                Are you sure you want to {confirmAction.type} this encashment request for{' '}
                                <strong>{confirmAction.request?.employee?.employee_full_name}</strong>?
                            </p>
                        )}
                    </Modal.Body>
                    <Modal.Footer className="border-0 pt-0">
                        <Button variant="outline-secondary" onClick={handleConfirmCancel} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button
                            variant={confirmAction?.type === 'delete' ? 'danger' : 'primary'}
                            onClick={executeConfirmAction}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Processing...
                                </>
                            ) : (
                                <>Confirm</>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default HREncashmentPage;