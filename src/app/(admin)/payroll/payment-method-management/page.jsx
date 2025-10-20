'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form,
    Modal, InputGroup, Alert, Badge, Table, Spinner, Nav, Tabs, Tab
} from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import { secureTokenManager } from '@/utils/secureTokenManager';

const SearchableEmployeeDropdown = ({
    employees,
    value,
    onChange,
    placeholder = "Select Employee",
    isInvalid = false,
    name = "employee",
    paymentMethods = [] // Add this prop to show payment method status
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedEmployee, setSelectedEmployee] = useState(null);

    useEffect(() => {
        if (value) {
            const employee = employees.find(emp => emp.employee_id.toString() === value.toString());
            setSelectedEmployee(employee);
        } else {
            setSelectedEmployee(null);
        }
    }, [value, employees]);

    const filteredEmployees = useMemo(() => {
        if (!searchTerm) return employees;
        return employees.filter(employee =>
            `${employee.employee_first_name} ${employee.employee_last_name}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
            employee.employee_id?.toString().includes(searchTerm)
        );
    }, [employees, searchTerm]);

    // Check if employee has active payment methods - wrapped in useCallback
    const hasActivePaymentMethod = useCallback((employeeId) => {
        return paymentMethods.some(method =>
            method.employee === employeeId && method.is_active
        );
    }, [paymentMethods]);

    const handleSelect = (employee) => {
        setSelectedEmployee(employee);
        onChange({
            target: {
                name: name,
                value: employee.employee_id
            }
        });
        setIsOpen(false);
        setSearchTerm('');
    };

    // Group employees by payment method status
    const groupedEmployees = useMemo(() => {
        const withPaymentMethods = [];
        const withoutPaymentMethods = [];

        filteredEmployees.forEach(employee => {
            if (hasActivePaymentMethod(employee.employee_id)) {
                withPaymentMethods.push(employee);
            } else {
                withoutPaymentMethods.push(employee);
            }
        });

        return { withPaymentMethods, withoutPaymentMethods };
    }, [filteredEmployees, hasActivePaymentMethod]);

    return (
        <div className="position-relative">
            <div
                className={`form-control d-flex align-items-center justify-content-between ${isInvalid ? 'is-invalid' : ''}`}
                style={{ cursor: 'pointer' }}
                onClick={() => setIsOpen(!isOpen)}
            >
                <span className={selectedEmployee ? 'text-dark' : 'text-muted'}>
                    {selectedEmployee ? `${selectedEmployee.employee_first_name} ${selectedEmployee.employee_last_name} (ID: ${selectedEmployee.employee_id})` : placeholder}
                </span>
                <IconifyIcon icon={isOpen ? "solar:alt-arrow-up-broken" : "solar:alt-arrow-down-broken"} />
            </div>

            {isOpen && (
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

                    {groupedEmployees.withoutPaymentMethods.length === 0 && groupedEmployees.withPaymentMethods.length === 0 ? (
                        <div className="dropdown-item-text text-muted text-center py-3">
                            No employees found
                        </div>
                    ) : (
                        <>
                            {/* Employees without Payment Methods Section */}
                            {groupedEmployees.withoutPaymentMethods.length > 0 && (
                                <>
                                    <div className="dropdown-header bg-success bg-opacity-10 text-success fw-medium">
                                        <IconifyIcon icon="solar:user-plus-broken" className="me-1" />
                                        No Payment Methods ({groupedEmployees.withoutPaymentMethods.length})
                                    </div>
                                    {groupedEmployees.withoutPaymentMethods.map(employee => (
                                        <button
                                            key={`no-payment-${employee.employee_id}`}
                                            type="button"
                                            className="dropdown-item d-flex align-items-center"
                                            onClick={() => handleSelect(employee)}
                                        >
                                            <div className="me-2">
                                                <div className="avatar-xs bg-success bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                    <IconifyIcon icon="solar:user-broken" className="text-success fs-12" />
                                                </div>
                                            </div>
                                            <div className="flex-grow-1">
                                                <div className="fw-medium">{employee.employee_first_name} {employee.employee_last_name}</div>
                                                <small className="text-muted">ID: {employee.employee_id}</small>
                                            </div>
                                            <Badge bg="success" className="fs-10">Available</Badge>
                                        </button>
                                    ))}
                                </>
                            )}

                            {/* Employees with Payment Methods Section */}
                            {groupedEmployees.withPaymentMethods.length > 0 && (
                                <>
                                    <div className="dropdown-header bg-info bg-opacity-10 text-info fw-medium">
                                        <IconifyIcon icon="solar:card-broken" className="me-1" />
                                        Has Payment Methods ({groupedEmployees.withPaymentMethods.length})
                                    </div>
                                    {groupedEmployees.withPaymentMethods.map(employee => (
                                        <button
                                            key={`has-payment-${employee.employee_id}`}
                                            type="button"
                                            className="dropdown-item d-flex align-items-center"
                                            onClick={() => handleSelect(employee)}
                                        >
                                            <div className="me-2">
                                                <div className="avatar-xs bg-info bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                    <IconifyIcon icon="solar:user-broken" className="text-info fs-12" />
                                                </div>
                                            </div>
                                            <div className="flex-grow-1">
                                                <div className="fw-medium">{employee.employee_first_name} {employee.employee_last_name}</div>
                                                <small className="text-muted">ID: {employee.employee_id}</small>
                                            </div>
                                            <Badge bg="info" className="fs-10">Has Methods</Badge>
                                        </button>
                                    ))}
                                </>
                            )}
                        </>
                    )}
                </div>
            )}
        </div>
    );
};

const PaymentMethodManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // ✅ PERMISSIONS
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('payment-method-management', [
        'view', 'create', 'update', 'delete', 'assign'
    ]);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canAssign: hasPermission('assign'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // States
    const [loading, setLoading] = useState(true);
    const [paymentMethods, setPaymentMethods] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [companies, setCompanies] = useState([]);

    // Filter states
    const [filters, setFilters] = useState({
        employeeId: '',
        methodType: '',
        isActive: '',
        isPrimary: ''
    });

    const [modalErrors, setModalErrors] = useState({});
    const [modalAlert, setModalAlert] = useState({ show: false, message: '', type: '' });

    // Add this function to show alerts specifically in modals
    const showModalAlert = useCallback((message, type) => {
        setModalAlert({ show: true, message, type });
        setTimeout(() => setModalAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    // Modal states
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState(null);

    // Form states
    const [formData, setFormData] = useState({
        employee: '',
        method_type: 'BANK',
        credentials: {},
        is_primary: false,
        is_active: true
    });

    // Credentials form based on method type
    const [credentials, setCredentials] = useState({
        bank_name: '',
        branch_name: '',
        account_number: '',
        routing_number: '',
        swift_code: '',
        mobile_number: '',
        mobile_money_provider: '',
        cheque_number: '',
        wallet_id: '',
        provider_name: ''
    });

    // Processing states
    const [submitting, setSubmitting] = useState(false);

    // Alert state
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Search
    const [searchTerm, setSearchTerm] = useState('');

    // Method Type Options
    const methodTypes = [
        { value: 'BANK', label: 'Bank Transfer', icon: 'solar:card-broken' },
        { value: 'CASH', label: 'Cash', icon: 'solar:banknote-2-broken' },
        { value: 'CHEQUE', label: 'Cheque', icon: 'solar:document-broken' },
        { value: 'MOBILE', label: 'Mobile Money', icon: 'solar:smartphone-broken' },
        { value: 'E_WALLET', label: 'Digital Wallet', icon: 'solar:wallet-broken' },
        { value: 'OTHER', label: 'Other', icon: 'solar:question-circle-broken' }
    ];

    // Required fields mapping
    const requiredFields = {
        'BANK': ['bank_name', 'branch_name', 'account_number', 'routing_number', 'swift_code'],
        'MOBILE': ['mobile_number', 'mobile_money_provider'],
        'CHEQUE': ['cheque_number', 'bank_name'],
        'E_WALLET': ['wallet_id', 'provider_name'],
        'CASH': [],
        'OTHER': []
    };

    // ==================== API FUNCTIONS ====================

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);


    const fetchPaymentMethods = useCallback(async () => {
        try {

            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payment-methods/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setPaymentMethods(data || []);
            }
        } catch (error) {
            // console.error('Error fetching payment methods:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchEmployees = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setEmployees(data || []);
            }
        } catch (error) {
            // console.error('Error fetching employees:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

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
                setCompanies(data || []);
            }
        } catch (error) {
            // console.error('Error fetching companies:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchInitialData = useCallback(async () => {
        try {
            setLoading(true);
            await Promise.all([
                fetchPaymentMethods(),
                fetchEmployees(),
                fetchCompanies()
            ]);
        } catch (error) {
            // console.error('Error fetching initial data:', error);
            showAlert('Failed to load initial data', 'danger');
        } finally {
            setLoading(false);
        }
    }, [fetchPaymentMethods, fetchEmployees, fetchCompanies, showAlert]);

    const validateCredentials = () => {
        const required = requiredFields[formData.method_type] || [];
        const errors = {};

        required.forEach(field => {
            if (!credentials[field]?.trim()) {
                errors[field] = `${field.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())} is required`;
            }
        });

        return errors;
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.employee) {
            errors.employee = 'Employee is required';
        }
        if (!formData.method_type) {
            errors.method_type = 'Payment method type is required';
        }

        // Add credential validation
        const credentialErrors = validateCredentials();
        Object.assign(errors, credentialErrors);

        setModalErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // Update the createPaymentMethod function
    const createPaymentMethod = async () => {
        if (!uiPermissions.canCreate) {
            showModalAlert('You do not have permission to create payment methods', 'warning');
            return;
        }

        // Clear previous errors
        setModalErrors({});
        setModalAlert({ show: false, message: '', type: '' });

        if (!validateForm()) {
            showModalAlert('Please fix the errors below and try again', 'danger');
            return;
        }

        try {
            setSubmitting(true);

            // Build credentials object based on method type
            const methodCredentials = {};
            const required = requiredFields[formData.method_type] || [];

            required.forEach(field => {
                if (credentials[field]) {
                    methodCredentials[field] = credentials[field];
                }
            });

            const payload = {
                ...formData,
                credentials: methodCredentials
            };

            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payment-methods/create/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                showAlert('Payment method created successfully', 'success');
                setShowCreateModal(false);
                resetForm();
                fetchPaymentMethods();
            } else {
                const error = await response.json();
                if (error.errors && typeof error.errors === 'object') {
                    // Handle field-specific errors
                    setModalErrors(error.errors);
                    showModalAlert('Please fix the errors below and try again', 'danger');
                } else {
                    showModalAlert(error.error || 'Failed to create payment method', 'danger');
                }
            }
        } catch (error) {
            console.error('Error creating payment method:', error);
            showModalAlert('Failed to create payment method. Please try again.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Update the updatePaymentMethod function
    const updatePaymentMethod = async () => {
        if (!uiPermissions.canUpdate) {
            showModalAlert('You do not have permission to update payment methods', 'warning');
            return;
        }

        // Clear previous errors
        setModalErrors({});
        setModalAlert({ show: false, message: '', type: '' });

        if (!validateForm()) {
            showModalAlert('Please fix the errors below and try again', 'danger');
            return;
        }

        try {
            setSubmitting(true);

            // Build credentials object based on method type
            const methodCredentials = {};
            const required = requiredFields[formData.method_type] || [];

            required.forEach(field => {
                if (credentials[field]) {
                    methodCredentials[field] = credentials[field];
                }
            });

            const payload = {
                ...formData,
                credentials: methodCredentials
            };

            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payment-methods/${selectedPaymentMethod.id}/update/`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                showAlert('Payment method updated successfully', 'success');
                setShowEditModal(false);
                resetForm();
                fetchPaymentMethods();
            } else {
                const error = await response.json();
                if (error.errors && typeof error.errors === 'object') {
                    // Handle field-specific errors
                    setModalErrors(error.errors);
                    showModalAlert('Please fix the errors below and try again', 'danger');
                } else {
                    showModalAlert(error.error || 'Failed to update payment method', 'danger');
                }
            }
        } catch (error) {
            console.error('Error updating payment method:', error);
            showModalAlert('Failed to update payment method. Please try again.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const deletePaymentMethod = async (id) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete payment methods', 'warning');
            return;
        }

        if (!confirm('Are you sure you want to delete this payment method?')) {
            return;
        }

        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payment-methods/${id}/delete/`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                showAlert('Payment method deleted successfully', 'success');
                fetchPaymentMethods();
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to delete payment method', 'danger');
            }
        } catch (error) {
            // console.error('Error deleting payment method:', error);
            showAlert('Failed to delete payment method', 'danger');
        }
    };

    const setPrimaryPaymentMethod = async (id) => {
        if (!uiPermissions.canAssign) {
            showAlert('You do not have permission to set primary payment methods', 'warning');
            return;
        }

        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payment-methods/${id}/set-primary/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                showAlert('Primary payment method updated successfully', 'success');
                fetchPaymentMethods();
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to set primary payment method', 'danger');
            }
        } catch (error) {
            // console.error('Error setting primary payment method:', error);
            showAlert('Failed to set primary payment method', 'danger');
        }
    };

    // ==================== HELPER FUNCTIONS ====================

    const resetForm = () => {
        setFormData({
            employee: '',
            method_type: 'BANK',
            credentials: {},
            is_primary: false,
            is_active: true
        });
        setCredentials({
            bank_name: '',
            branch_name: '',
            account_number: '',
            routing_number: '',
            swift_code: '',
            mobile_number: '',
            mobile_money_provider: '',
            cheque_number: '',
            wallet_id: '',
            provider_name: ''
        });
        setModalErrors({});
        setModalAlert({ show: false, message: '', type: '' });
    };

    const handleCreateModalOpen = () => {
        resetForm();
        setShowCreateModal(true);
    };

    const handleEditModalOpen = (paymentMethod) => {
        setSelectedPaymentMethod(paymentMethod);
        setFormData({
            employee: paymentMethod.employee,
            method_type: paymentMethod.method_type,
            is_primary: paymentMethod.is_primary,
            is_active: paymentMethod.is_active
        });

        // Populate credentials
        const methodCredentials = paymentMethod.credentials || {};
        setCredentials({
            bank_name: methodCredentials.bank_name || '',
            branch_name: methodCredentials.branch_name || '',
            account_number: methodCredentials.account_number || '',
            routing_number: methodCredentials.routing_number || '',
            swift_code: methodCredentials.swift_code || '',
            mobile_number: methodCredentials.mobile_number || '',
            mobile_money_provider: methodCredentials.mobile_money_provider || '',
            cheque_number: methodCredentials.cheque_number || '',
            wallet_id: methodCredentials.wallet_id || '',
            provider_name: methodCredentials.provider_name || ''
        });

        setModalErrors({});
        setModalAlert({ show: false, message: '', type: '' });
        setShowEditModal(true);
    };

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleFormChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const handleCredentialChange = (e) => {
        const { name, value } = e.target;
        setCredentials(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleEdit = (paymentMethod) => {
        setSelectedPaymentMethod(paymentMethod);
        setFormData({
            employee: paymentMethod.employee,
            method_type: paymentMethod.method_type,
            is_primary: paymentMethod.is_primary,
            is_active: paymentMethod.is_active
        });

        // Populate credentials
        const methodCredentials = paymentMethod.credentials || {};
        setCredentials({
            bank_name: methodCredentials.bank_name || '',
            branch_name: methodCredentials.branch_name || '',
            account_number: methodCredentials.account_number || '',
            routing_number: methodCredentials.routing_number || '',
            swift_code: methodCredentials.swift_code || '',
            mobile_number: methodCredentials.mobile_number || '',
            mobile_money_provider: methodCredentials.mobile_money_provider || '',
            cheque_number: methodCredentials.cheque_number || '',
            wallet_id: methodCredentials.wallet_id || '',
            provider_name: methodCredentials.provider_name || ''
        });

        setShowEditModal(true);
    };

    const getMethodTypeIcon = (methodType) => {
        const method = methodTypes.find(mt => mt.value === methodType);
        return method ? method.icon : 'solar:question-circle-broken';
    };

    const getMethodTypeLabel = (methodType) => {
        const method = methodTypes.find(mt => mt.value === methodType);
        return method ? method.label : methodType;
    };

    const formatCredentials = (methodType, credentials) => {
        if (!credentials) return 'No details available';

        switch (methodType) {
            case 'BANK':
                return `${credentials.bank_name || 'N/A'} - ${credentials.account_number || 'N/A'}`;
            case 'MOBILE':
                return `${credentials.mobile_money_provider || 'N/A'} - ${credentials.mobile_number || 'N/A'}`;
            case 'CHEQUE':
                return `${credentials.bank_name || 'N/A'} - ${credentials.cheque_number || 'N/A'}`;
            case 'E_WALLET':
                return `${credentials.provider_name || 'N/A'} - ${credentials.wallet_id || 'N/A'}`;
            default:
                return 'Cash Payment';
        }
    };

    const renderCredentialsFormWithErrors = () => {
        const required = requiredFields[formData.method_type] || [];

        switch (formData.method_type) {
            case 'BANK':
                return (
                    <Row className="g-3">
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Bank Name <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    name="bank_name"
                                    value={credentials.bank_name}
                                    onChange={handleCredentialChange}
                                    isInvalid={!!modalErrors.bank_name}
                                    required
                                />
                                {modalErrors.bank_name && (
                                    <Form.Control.Feedback type="invalid">
                                        {modalErrors.bank_name}
                                    </Form.Control.Feedback>
                                )}
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Branch Name <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    name="branch_name"
                                    value={credentials.branch_name}
                                    onChange={handleCredentialChange}
                                    isInvalid={!!modalErrors.branch_name}
                                    required
                                />
                                {modalErrors.branch_name && (
                                    <Form.Control.Feedback type="invalid">
                                        {modalErrors.branch_name}
                                    </Form.Control.Feedback>
                                )}
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Account Number <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    name="account_number"
                                    value={credentials.account_number}
                                    onChange={handleCredentialChange}
                                    isInvalid={!!modalErrors.account_number}
                                    required
                                />
                                {modalErrors.account_number && (
                                    <Form.Control.Feedback type="invalid">
                                        {modalErrors.account_number}
                                    </Form.Control.Feedback>
                                )}
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Routing Number <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    name="routing_number"
                                    value={credentials.routing_number}
                                    onChange={handleCredentialChange}
                                    isInvalid={!!modalErrors.routing_number}
                                    required
                                />
                                {modalErrors.routing_number && (
                                    <Form.Control.Feedback type="invalid">
                                        {modalErrors.routing_number}
                                    </Form.Control.Feedback>
                                )}
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>SWIFT Code <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    name="swift_code"
                                    value={credentials.swift_code}
                                    onChange={handleCredentialChange}
                                    isInvalid={!!modalErrors.swift_code}
                                    required
                                />
                                {modalErrors.swift_code && (
                                    <Form.Control.Feedback type="invalid">
                                        {modalErrors.swift_code}
                                    </Form.Control.Feedback>
                                )}
                            </Form.Group>
                        </Col>
                    </Row>
                );

            case 'MOBILE':
                return (
                    <Row className="g-3">
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Mobile Number <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    name="mobile_number"
                                    value={credentials.mobile_number}
                                    onChange={handleCredentialChange}
                                    isInvalid={!!modalErrors.mobile_number}
                                    required
                                />
                                {modalErrors.mobile_number && (
                                    <Form.Control.Feedback type="invalid">
                                        {modalErrors.mobile_number}
                                    </Form.Control.Feedback>
                                )}
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Mobile Money Provider <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    name="mobile_money_provider"
                                    value={credentials.mobile_money_provider}
                                    onChange={handleCredentialChange}
                                    placeholder="e.g., bKash, Nagad, Rocket"
                                    isInvalid={!!modalErrors.mobile_money_provider}
                                    required
                                />
                                {modalErrors.mobile_money_provider && (
                                    <Form.Control.Feedback type="invalid">
                                        {modalErrors.mobile_money_provider}
                                    </Form.Control.Feedback>
                                )}
                            </Form.Group>
                        </Col>
                    </Row>
                );

            case 'CHEQUE':
                return (
                    <Row className="g-3">
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Bank Name <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    name="bank_name"
                                    value={credentials.bank_name}
                                    onChange={handleCredentialChange}
                                    isInvalid={!!modalErrors.bank_name}
                                    required
                                />
                                {modalErrors.bank_name && (
                                    <Form.Control.Feedback type="invalid">
                                        {modalErrors.bank_name}
                                    </Form.Control.Feedback>
                                )}
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Cheque Number <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    name="cheque_number"
                                    value={credentials.cheque_number}
                                    onChange={handleCredentialChange}
                                    isInvalid={!!modalErrors.cheque_number}
                                    required
                                />
                                {modalErrors.cheque_number && (
                                    <Form.Control.Feedback type="invalid">
                                        {modalErrors.cheque_number}
                                    </Form.Control.Feedback>
                                )}
                            </Form.Group>
                        </Col>
                    </Row>
                );

            case 'E_WALLET':
                return (
                    <Row className="g-3">
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Wallet ID <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    name="wallet_id"
                                    value={credentials.wallet_id}
                                    onChange={handleCredentialChange}
                                    isInvalid={!!modalErrors.wallet_id}
                                    required
                                />
                                {modalErrors.wallet_id && (
                                    <Form.Control.Feedback type="invalid">
                                        {modalErrors.wallet_id}
                                    </Form.Control.Feedback>
                                )}
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Provider Name <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    name="provider_name"
                                    value={credentials.provider_name}
                                    onChange={handleCredentialChange}
                                    placeholder="e.g., PayPal, Skrill"
                                    isInvalid={!!modalErrors.provider_name}
                                    required
                                />
                                {modalErrors.provider_name && (
                                    <Form.Control.Feedback type="invalid">
                                        {modalErrors.provider_name}
                                    </Form.Control.Feedback>
                                )}
                            </Form.Group>
                        </Col>
                    </Row>
                );

            default:
                return (
                    <div className="text-center py-3">
                        <p className="text-muted">No additional details required for this payment method.</p>
                    </div>
                );
        }
    };

    // Render credentials form based on method type
    const renderCredentialsForm = () => {
        const required = requiredFields[formData.method_type] || [];

        switch (formData.method_type) {
            case 'BANK':
                return (
                    <Row className="g-3">
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Bank Name <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    name="bank_name"
                                    value={credentials.bank_name}
                                    onChange={handleCredentialChange}
                                    required
                                />
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Branch Name <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    name="branch_name"
                                    value={credentials.branch_name}
                                    onChange={handleCredentialChange}
                                    required
                                />
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Account Number <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    name="account_number"
                                    value={credentials.account_number}
                                    onChange={handleCredentialChange}
                                    required
                                />
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Routing Number <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    name="routing_number"
                                    value={credentials.routing_number}
                                    onChange={handleCredentialChange}
                                    required
                                />
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>SWIFT Code <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    name="swift_code"
                                    value={credentials.swift_code}
                                    onChange={handleCredentialChange}
                                    required
                                />
                            </Form.Group>
                        </Col>
                    </Row>
                );

            case 'MOBILE':
                return (
                    <Row className="g-3">
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Mobile Number <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    name="mobile_number"
                                    value={credentials.mobile_number}
                                    onChange={handleCredentialChange}
                                    required
                                />
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Mobile Money Provider <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    name="mobile_money_provider"
                                    value={credentials.mobile_money_provider}
                                    onChange={handleCredentialChange}
                                    placeholder="e.g., bKash, Nagad, Rocket"
                                    required
                                />
                            </Form.Group>
                        </Col>
                    </Row>
                );

            case 'CHEQUE':
                return (
                    <Row className="g-3">
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Bank Name <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    name="bank_name"
                                    value={credentials.bank_name}
                                    onChange={handleCredentialChange}
                                    required
                                />
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Cheque Number <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    name="cheque_number"
                                    value={credentials.cheque_number}
                                    onChange={handleCredentialChange}
                                    required
                                />
                            </Form.Group>
                        </Col>
                    </Row>
                );

            case 'E_WALLET':
                return (
                    <Row className="g-3">
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Wallet ID <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    name="wallet_id"
                                    value={credentials.wallet_id}
                                    onChange={handleCredentialChange}
                                    required
                                />
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Provider Name <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    name="provider_name"
                                    value={credentials.provider_name}
                                    onChange={handleCredentialChange}
                                    placeholder="e.g., PayPal, Skrill"
                                    required
                                />
                            </Form.Group>
                        </Col>
                    </Row>
                );

            default:
                return (
                    <div className="text-center py-3">
                        <p className="text-muted">No additional details required for this payment method.</p>
                    </div>
                );
        }
    };

    // Filter data
    const filteredPaymentMethods = useMemo(() => {
        let filtered = paymentMethods;

        if (filters.employeeId) {
            filtered = filtered.filter(method => method.employee_id_display === filters.employeeId);
        }

        if (filters.methodType) {
            filtered = filtered.filter(method => method.method_type === filters.methodType);
        }

        if (filters.isActive !== '') {
            filtered = filtered.filter(method => method.is_active.toString() === filters.isActive);
        }

        if (filters.isPrimary !== '') {
            filtered = filtered.filter(method => method.is_primary.toString() === filters.isPrimary);
        }

        if (searchTerm.trim()) {
            const searchLower = searchTerm.toLowerCase().trim();
            filtered = filtered.filter(method =>
                method.employee_name?.toLowerCase().includes(searchLower) ||
                method.employee_id_display?.toLowerCase().includes(searchLower)
            );
        }

        return filtered;
    }, [paymentMethods, filters, searchTerm]);

    // Pagination
    const totalPages = Math.ceil(filteredPaymentMethods.length / itemsPerPage);
    const currentData = useMemo(() => {
        const start = (currentPage - 1) * itemsPerPage;
        const end = start + itemsPerPage;
        return filteredPaymentMethods.slice(start, end);
    }, [filteredPaymentMethods, currentPage, itemsPerPage]);

    // Effects
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchInitialData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchInitialData]);

    // useEffect(() => {
    //     if (filters.employeeId) {
    //         fetchPaymentMethods();
    //     }
    // }, [filters.employeeId, fetchPaymentMethods]);

    // Loading states
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Payroll Management" title="Payment Method Management" />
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
                <PageTitle subName="Payroll Management" title="Payment Method Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading payment methods...</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="payment-method-management" requiredAction="view">
            <>
                <PageTitle subName="Payroll Management" title="Payment Method Management" />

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

                {/* Main Content */}
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader>
                                <div className="d-flex justify-content-between align-items-center">
                                    <CardTitle as={'h4'} className="mb-0">
                                        Payment Methods
                                        {uiPermissions.isReadOnly && (
                                            <Badge bg="secondary" className="ms-2">Read Only</Badge>
                                        )}
                                    </CardTitle>
                                    {uiPermissions.canCreate && (
                                        <Button
                                            variant="primary"
                                            onClick={() => setShowCreateModal(true)}
                                        >
                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                            Add Payment Method
                                        </Button>
                                    )}
                                </div>

                                {/* Filters */}
                                <Row className="g-3 mt-3">
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label>Employee</Form.Label>
                                            <SearchableEmployeeDropdown
                                                employees={employees}
                                                value={filters.employeeId}
                                                onChange={(e) => handleFilterChange(e)}
                                                placeholder="All Employees"
                                                isInvalid={false}
                                                name="employeeId"
                                                paymentMethods={paymentMethods}
                                                allowClear={true}
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label>Method Type</Form.Label>
                                            <Form.Select
                                                name="methodType"
                                                value={filters.methodType}
                                                onChange={handleFilterChange}
                                            >
                                                <option value="">All Types</option>
                                                {methodTypes.map(type => (
                                                    <option key={type.value} value={type.value}>
                                                        {type.label}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label>Status</Form.Label>
                                            <Form.Select
                                                name="isActive"
                                                value={filters.isActive}
                                                onChange={handleFilterChange}
                                            >
                                                <option value="">All Status</option>
                                                <option value="true">Active</option>
                                                <option value="false">Inactive</option>
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label>Primary</Form.Label>
                                            <Form.Select
                                                name="isPrimary"
                                                value={filters.isPrimary}
                                                onChange={handleFilterChange}
                                            >
                                                <option value="">All</option>
                                                <option value="true">Primary</option>
                                                <option value="false">Secondary</option>
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label>Search</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search employee..."
                                                    value={searchTerm}
                                                    onChange={(e) => setSearchTerm(e.target.value)}
                                                />
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>
                                </Row>
                            </CardHeader>

                            <CardBody>
                                {currentData.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:card-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Payment Methods Found</h5>
                                        <p className="text-muted">
                                            {filteredPaymentMethods.length === 0
                                                ? 'No payment methods have been set up yet.'
                                                : 'No payment methods match your current filters.'
                                            }
                                        </p>
                                        {uiPermissions.canCreate && (
                                            <Button
                                                variant="primary"
                                                onClick={() => setShowCreateModal(true)}
                                            >
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Add Payment Method
                                            </Button>
                                        )}
                                    </div>
                                ) : (
                                    <>
                                        <div className="table-responsive">
                                            <Table striped hover>
                                                <thead>
                                                    <tr>
                                                        <th>Employee</th>
                                                        <th>Method Type</th>
                                                        <th>Status</th>
                                                        <th>Primary</th>
                                                        <th>Created</th>
                                                        <th>Actions</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {currentData.map((method) => (
                                                        <tr key={method.id}>
                                                            <td>
                                                                <div>
                                                                    <div className="fw-medium">{method.employee_name}</div>
                                                                    <small className="text-muted">ID: {method.employee_id_display}</small>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div className="d-flex align-items-center">
                                                                    <IconifyIcon
                                                                        icon={getMethodTypeIcon(method.method_type)}
                                                                        className="me-2 text-primary"
                                                                    />
                                                                    {getMethodTypeLabel(method.method_type)}
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <Badge bg={method.is_active ? 'success' : 'secondary'}>
                                                                    {method.is_active ? 'Active' : 'Inactive'}
                                                                </Badge>
                                                            </td>
                                                            <td>
                                                                {method.is_primary ? (
                                                                    <Badge bg="primary">
                                                                        <IconifyIcon icon="solar:star-broken" className="me-1" />
                                                                        Primary
                                                                    </Badge>
                                                                ) : (
                                                                    <span className="text-muted">Secondary</span>
                                                                )}
                                                            </td>
                                                            <td>{new Date(method.created_at).toLocaleDateString()}</td>
                                                            <td>
                                                                <div className="d-flex gap-1">
                                                                    {!method.is_primary && uiPermissions.canAssign && (
                                                                        <Button
                                                                            variant="soft-success"
                                                                            onClick={() => setPrimaryPaymentMethod(method.id)}
                                                                            title="Set as Primary"
                                                                        >
                                                                            <IconifyIcon icon="solar:star-broken" />
                                                                        </Button>
                                                                    )}
                                                                    {uiPermissions.canUpdate && (
                                                                        <Button
                                                                            variant="soft-warning"
                                                                            onClick={() => handleEdit(method)}
                                                                        >
                                                                            <IconifyIcon icon="solar:pen-2-broken" />
                                                                        </Button>
                                                                    )}
                                                                    {uiPermissions.canDelete && (
                                                                        <Button
                                                                            variant="soft-danger"
                                                                            onClick={() => deletePaymentMethod(method.id)}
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

                                        {/* Pagination */}
                                        {totalPages > 1 && (
                                            <div className="d-flex justify-content-center mt-3">
                                                <nav>
                                                    <ul className="pagination">
                                                        <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                                                            <button
                                                                className="page-link"
                                                                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                                                disabled={currentPage === 1}
                                                            >
                                                                Previous
                                                            </button>
                                                        </li>
                                                        {[...Array(totalPages)].map((_, index) => (
                                                            <li key={index} className={`page-item ${currentPage === index + 1 ? 'active' : ''}`}>
                                                                <button
                                                                    className="page-link"
                                                                    onClick={() => setCurrentPage(index + 1)}
                                                                >
                                                                    {index + 1}
                                                                </button>
                                                            </li>
                                                        ))}
                                                        <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                                                            <button
                                                                className="page-link"
                                                                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                                                disabled={currentPage === totalPages}
                                                            >
                                                                Next
                                                            </button>
                                                        </li>
                                                    </ul>
                                                </nav>
                                            </div>
                                        )}
                                    </>
                                )}
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* Create Payment Method Modal */}
                <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Add Payment Method
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {/* Modal Alert */}
                        {modalAlert.show && (
                            <Alert variant={modalAlert.type} dismissible onClose={() => setModalAlert({ show: false, message: '', type: '' })} className="mb-3">
                                {modalAlert.message}
                            </Alert>
                        )}

                        <Form>
                            <Row className="g-3">
                                <Col md={12}>
                                    <Form.Group>
                                        <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
                                        <SearchableEmployeeDropdown
                                            employees={employees}
                                            value={formData.employee}
                                            onChange={handleFormChange}
                                            placeholder="Select Employee"
                                            isInvalid={!!modalErrors.employee}
                                            name="employee"
                                            paymentMethods={paymentMethods}
                                        />
                                        {modalErrors.employee && (
                                            <div className="invalid-feedback d-block">
                                                {modalErrors.employee}
                                            </div>
                                        )}
                                    </Form.Group>
                                </Col>

                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Method Type <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="method_type"
                                            value={formData.method_type}
                                            onChange={handleFormChange}
                                            isInvalid={!!modalErrors.method_type}
                                            required
                                        >
                                            {methodTypes.map(type => (
                                                <option key={type.value} value={type.value}>
                                                    {type.label}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        {modalErrors.method_type && (
                                            <Form.Control.Feedback type="invalid">
                                                {modalErrors.method_type}
                                            </Form.Control.Feedback>
                                        )}
                                    </Form.Group>
                                </Col>

                                <Col md={6}>
                                    <div className="d-flex gap-3 mt-4">
                                        <Form.Check
                                            type="checkbox"
                                            name="is_primary"
                                            checked={formData.is_primary}
                                            onChange={handleFormChange}
                                            label="Set as Primary"
                                        />
                                        <Form.Check
                                            type="checkbox"
                                            name="is_active"
                                            checked={formData.is_active}
                                            onChange={handleFormChange}
                                            label="Active"
                                        />
                                    </div>
                                </Col>

                                <Col md={12}>
                                    <h6 className="mt-3">Payment Details</h6>
                                    <hr />
                                    {renderCredentialsFormWithErrors()}
                                </Col>
                            </Row>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowCreateModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={createPaymentMethod}
                            disabled={submitting || !formData.employee || !formData.method_type}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Creating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Create Payment Method
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Edit Payment Method Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Payment Method
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {/* Modal Alert */}
                        {modalAlert.show && (
                            <Alert variant={modalAlert.type} dismissible onClose={() => setModalAlert({ show: false, message: '', type: '' })} className="mb-3">
                                {modalAlert.message}
                            </Alert>
                        )}

                        <Form>
                            <Row className="g-3">
                                <Col md={12}>
                                    <Form.Group>
                                        <Form.Label>Employee</Form.Label>
                                        <div style={{ pointerEvents: 'none', opacity: 0.6 }}>
                                            <SearchableEmployeeDropdown
                                                employees={employees}
                                                value={formData.employee}
                                                onChange={handleFormChange}
                                                placeholder="Select Employee"
                                                isInvalid={false}
                                                name="employee"
                                                paymentMethods={paymentMethods}
                                            />
                                        </div>
                                        <Form.Text className="text-muted">
                                            Employee cannot be changed after creation
                                        </Form.Text>
                                    </Form.Group>
                                </Col>

                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Method Type <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="method_type"
                                            value={formData.method_type}
                                            onChange={handleFormChange}
                                            isInvalid={!!modalErrors.method_type}
                                            required
                                        >
                                            {methodTypes.map(type => (
                                                <option key={type.value} value={type.value}>
                                                    {type.label}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        {modalErrors.method_type && (
                                            <Form.Control.Feedback type="invalid">
                                                {modalErrors.method_type}
                                            </Form.Control.Feedback>
                                        )}
                                    </Form.Group>
                                </Col>

                                <Col md={6}>
                                    <div className="d-flex gap-3 mt-4">
                                        <Form.Check
                                            type="checkbox"
                                            name="is_primary"
                                            checked={formData.is_primary}
                                            onChange={handleFormChange}
                                            label="Set as Primary"
                                        />
                                        <Form.Check
                                            type="checkbox"
                                            name="is_active"
                                            checked={formData.is_active}
                                            onChange={handleFormChange}
                                            label="Active"
                                        />
                                    </div>
                                </Col>

                                <Col md={12}>
                                    <h6 className="mt-3">Payment Details</h6>
                                    <hr />
                                    {renderCredentialsFormWithErrors()}
                                </Col>
                            </Row>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowEditModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={updatePaymentMethod}
                            disabled={submitting || !formData.method_type}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Update Payment Method
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>
                <style jsx>{`
               .avatar-xs {
    width: 24px;
    height: 24px;
    font-size: 0.75rem;
    display: flex !important;
    align-items: center;
    justify-content: center;
}

.fs-10 {
    font-size: 0.625rem;
}

.fs-12 {
    font-size: 0.75rem;
}

.dropdown-header {
    padding: 0.5rem 1rem;
    margin-bottom: 0;
    font-size: 0.75rem;
    color: inherit;
    white-space: nowrap;
    background-color: transparent;
    border-bottom: 1px solid #dee2e6;
}

.dropdown-item .badge {
    font-size: 0.625rem;
    padding: 0.25rem 0.5rem;
}

.dropdown-item:hover .badge {
    background-color: inherit !important;
}

.dropdown-menu.show {
    border: 1px solid #dee2e6;
    border-radius: 0.375rem;
}

.dropdown-item:hover {
    background-color: #f8f9fa;
}

.dropdown-item:active {
    background-color: #e9ecef;
}
    `}</style>
            </>
        </PageAccessGuard>
    );
};

export default PaymentMethodManagementPage;