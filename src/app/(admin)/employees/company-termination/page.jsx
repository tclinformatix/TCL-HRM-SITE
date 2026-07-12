'use client';

import PageTitle from '@/components/ui/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/utils/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import { secureTokenManager } from '@/utils/secureTokenManager';

const CompanyTerminationPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('company-termination', ['view', 'create', 'update', 'delete']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);


    // Add these new states after the existing form states
    const [employeeSearch, setEmployeeSearch] = useState('');
    const [showEmployeeDropdown, setShowEmployeeDropdown] = useState(false);

    // States
    const [terminations, setTerminations] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitLoading, setSubmitLoading] = useState(false);

    // Modal states
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [selectedTermination, setSelectedTermination] = useState(null);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteLoading, setDeleteLoading] = useState(false);

    // Form states
    const [formData, setFormData] = useState({
        employee: '',
        termination_type: 'termination_by_company',
        termination_reason: '',
        reason_details: '',
        initiated_by: 'hr_department',
        initiation_date: new Date().toISOString().split('T')[0],
        notice_period_type: 'standard',
        standard_notice_period_days: 30,
        actual_notice_period_days: '',
        notice_period_start_date: '',
        payment_in_lieu_amount: '',
        settlement_amount: '',
        employee_agreement: false,
        employee_comments: ''
    });
    const [formErrors, setFormErrors] = useState({});
    const [alert, setAlert] = useState({
 show: false,
message: '',
type: '' 
});

    // Filter states
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [typeFilter, setTypeFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Options
    const TERMINATION_TYPES = [
        {
 value: 'termination_by_company',
label: 'Termination by Company' 
},
        {
 value: 'mutual_agreement',
label: 'Mutual Agreement' 
},
        {
 value: 'early_retirement',
label: 'Early Retirement' 
},
        {
 value: 'voluntary_redundancy',
label: 'Voluntary Redundancy' 
},
        {
 value: 'end_of_contract',
label: 'End of Contract' 
}
    ];

    const TERMINATION_REASONS = [
        {
 value: 'performance_issues',
label: 'Performance Issues' 
},
        {
 value: 'misconduct',
label: 'Misconduct' 
},
        {
 value: 'violation_of_policy',
label: 'Violation of Company Policy' 
},
        {
 value: 'redundancy',
label: 'Redundancy' 
},
        {
 value: 'cost_cutting',
label: 'Cost Cutting' 
},
        {
 value: 'restructuring',
label: 'Company Restructuring' 
},
        {
 value: 'attendance_issues',
label: 'Attendance Issues' 
},
        {
 value: 'insubordination',
label: 'Insubordination' 
},
        {
 value: 'breach_of_contract',
label: 'Breach of Contract' 
},
        {
 value: 'mutual_agreement',
label: 'Mutual Agreement' 
},
        {
 value: 'early_retirement_mutual',
label: 'Early Retirement (Mutual)' 
},
        {
 value: 'voluntary_redundancy_mutual',
label: 'Voluntary Redundancy' 
},
        {
 value: 'settlement',
label: 'Settlement' 
},
        {
 value: 'contract_completion',
label: 'Contract Completion' 
},
        {
 value: 'other',
label: 'Other' 
}
    ];

    const INITIATED_BY_CHOICES = [
        {
 value: 'department_head',
label: 'Department Head' 
},
        {
 value: 'hr_department',
label: 'HR Department' 
},
        {
 value: 'management',
label: 'Management' 
}
    ];

    const STATUS_CHOICES = [
        {
 value: 'initiated',
label: 'Initiated' 
},
        {
 value: 'pending_approval',
label: 'Pending Approval' 
},
        {
 value: 'approved',
label: 'Approved' 
},
        {
 value: 'rejected',
label: 'Rejected' 
},
        {
 value: 'completed',
label: 'Completed' 
},
        {
 value: 'cancelled',
label: 'Cancelled' 
}
    ];

    const NOTICE_PERIOD_TYPES = [
        {
 value: 'standard',
label: 'Standard Notice Period' 
},
        {
 value: 'payment_in_lieu',
label: 'Payment in Lieu of Notice' 
},
        {
 value: 'immediate',
label: 'Immediate Termination' 
},
        {
 value: 'extended',
label: 'Extended Notice Period' 
},
        {
 value: 'negotiated',
label: 'Negotiated Notice Period' 
}
    ];

    // Helper functions
    const showAlert = useCallback((message, type) => {
        setAlert({
 show: true,
message,
type 
});
        setTimeout(() => setAlert({
 show: false,
message: '',
type: '' 
}), 5000);
    }, []);

    const getStatusBadge = (status) => {
        const statusConfig = {
            'initiated': 'primary',
            'pending_approval': 'warning',
            'approved': 'success',
            'rejected': 'danger',
            'completed': 'success',
            'cancelled': 'secondary'
        };
        return statusConfig[status] || 'secondary';
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        try {
            return new Date(dateString).toLocaleDateString('en-US', {
                day: '2-digit',
                month: 'short',
                year: 'numeric'
            });
        } catch {
            return 'Invalid Date';
        }
    };

    // API Functions
    const fetchEmployees = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                const employees = Array.isArray(data) ? data : (data.results || data.data || []);
                setEmployees(employees);
                return employees;
            }
            throw new Error('Failed to fetch employees');
        } catch (error) {
            // console.error('Error fetching employees:', error);
            showAlert('Failed to load employees', 'danger');
            return [];
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchTerminations = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/company-resignation/all-company-resignations/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                const terminations = Array.isArray(data) ? data : (data.results || data.data || []);
                setTerminations(terminations);
            } else {
                throw new Error('Failed to fetch terminations');
            }
        } catch (error) {
            // console.error('Error fetching terminations:', error);
            showAlert('Failed to fetch terminations', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchInitialData = useCallback(async () => {
        try {
            setLoading(true);
            await Promise.all([fetchEmployees(), fetchTerminations()]);
        } catch (error) {
            // console.error('Error fetching initial data:', error);
            showAlert('Failed to load data', 'danger');
        } finally {
            setLoading(false);
        }
    }, [fetchEmployees, fetchTerminations, showAlert]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            // console.log('✅ User has view permission, loading initial data...');
            fetchInitialData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            // console.log('❌ User does not have view permission, skipping data load');
            setLoading(false);
        }
    }, [fetchInitialData, permissionsLoading, uiPermissions.canView]);

    // Add this useEffect after the existing useEffect
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (showEmployeeDropdown && !event.target.closest('.position-relative')) {
                setShowEmployeeDropdown(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [showEmployeeDropdown]);

    // Form Functions
    const resetForm = () => {
        setFormData({
            employee: '',
            termination_type: 'termination_by_company',
            termination_reason: '',
            reason_details: '',
            initiated_by: 'hr_department',
            initiation_date: new Date().toISOString().split('T')[0],
            notice_period_type: 'standard',
            standard_notice_period_days: 30,
            actual_notice_period_days: '',
            notice_period_start_date: '',
            payment_in_lieu_amount: '',
            settlement_amount: '',
            employee_agreement: false,
            employee_comments: ''
        });
        setFormErrors({});
        setSelectedTermination(null);
        // Add these lines
        setEmployeeSearch('');
        setShowEmployeeDropdown(false);
    };

    const validateForm = () => {
        const errors = {};
        if (!formData.employee) errors.employee = 'Employee is required';
        if (!formData.termination_type) errors.termination_type = 'Termination type is required';
        if (!formData.termination_reason) errors.termination_reason = 'Termination reason is required';
        if (formData.standard_notice_period_days < 0) errors.standard_notice_period_days = 'Notice period cannot be negative';

        // Validate mutual agreement requirements
        const mutualTypes = ['mutual_agreement', 'early_retirement', 'voluntary_redundancy'];
        if (mutualTypes.includes(formData.termination_type)) {
            if (!formData.settlement_amount) errors.settlement_amount = 'Settlement amount is required for mutual agreement types';
            if (!formData.employee_agreement) errors.employee_agreement = 'Employee agreement is required for mutual agreement types';
        }

        // Validate payment in lieu requirement
        if (formData.notice_period_type === 'payment_in_lieu' && !formData.payment_in_lieu_amount) {
            errors.payment_in_lieu_amount = 'Payment amount is required for payment in lieu notice type';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // Add this after the existing helper functions
    const filteredEmployees = useMemo(() => {
        if (!employeeSearch) return employees;
        return employees.filter(employee => {
            const fullName = `${employee.employee_full_name || ''}`.toLowerCase();
            const employeeId = (employee.employee_id || employee.id || '').toString().toLowerCase();
            const searchTerm = employeeSearch.toLowerCase();
            return fullName.includes(searchTerm) || employeeId.includes(searchTerm);
        });
    }, [employees, employeeSearch]);

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        let processedValue = value;

        if (type === 'checkbox') {
            processedValue = checked;
        } else if (type === 'number' && value === '') {
            processedValue = '';
        } else if (type === 'number') {
            processedValue = parseFloat(value) || 0;
        }

        setFormData({
            ...formData,
            [name]: processedValue
        });

        // Clear settlement and agreement when type changes from mutual
        const mutualTypes = ['mutual_agreement', 'early_retirement', 'voluntary_redundancy'];
        if (name === 'termination_type' && !mutualTypes.includes(value)) {
            setFormData(prev => ({
                ...prev,
                [name]: processedValue,
                settlement_amount: '',
                employee_agreement: false
            }));
        }

        // Clear payment amount when notice type changes from payment_in_lieu
        if (name === 'notice_period_type' && value !== 'payment_in_lieu') {
            setFormData(prev => ({
 ...prev,
[name]: processedValue,
payment_in_lieu_amount: '' 
}));
        }

        if (formErrors[name]) {
            setFormErrors(prev => ({
 ...prev,
[name]: '' 
}));
        }
    };

    // Prepare data for API submission
    const prepareFormData = (data) => {
        const prepared = { ...data };

        // Convert empty strings to null for optional numeric fields
        if (prepared.actual_notice_period_days === '') prepared.actual_notice_period_days = null;
        if (prepared.payment_in_lieu_amount === '') prepared.payment_in_lieu_amount = null;
        if (prepared.settlement_amount === '') prepared.settlement_amount = null;

        // Convert empty strings to null for optional text fields
        if (prepared.reason_details === '') prepared.reason_details = null;
        if (prepared.employee_comments === '') prepared.employee_comments = null;
        if (prepared.notice_period_start_date === '') prepared.notice_period_start_date = null;

        return prepared;
    };

    // CRUD Operations
    const handleCreate = async () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create termination requests', 'warning');
            return;
        }
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            const preparedData = prepareFormData(formData);
            const response = await fetch(`${API_BASE_URL}/api/employee/company-resignation/create/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(preparedData),
            });

            if (response.ok) {
                setShowCreateModal(false);
                resetForm();
                await fetchTerminations();
                showAlert('Company termination request created successfully!', 'success');
            } else {
                const errorData = await response.json();
                showAlert(errorData.message || 'Failed to create termination', 'danger');
            }
        } catch (error) {
            showAlert('Failed to create termination', 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleEdit = async () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update termination requests', 'warning');
            return;
        }
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            const preparedData = prepareFormData(formData);
            const response = await fetch(`${API_BASE_URL}/api/employee/company-resignation/${selectedTermination.id}/update/`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(preparedData),
            });

            if (response.ok) {
                setShowEditModal(false);
                resetForm();
                await fetchTerminations();
                showAlert('Company termination request updated successfully!', 'success');
            } else {
                const errorData = await response.json();
                showAlert(errorData.message || 'Failed to update termination', 'danger');
            }
        } catch (error) {
            showAlert('Failed to update termination', 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };
    const handleDelete = async () => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete termination requests', 'warning');
            return;
        }
        if (!selectedTermination) return;

        setDeleteLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/company-resignation/${selectedTermination.id}/delete/`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                setShowDeleteModal(false);
                await fetchTerminations();
                showAlert('Company termination request deleted successfully!', 'success');
            } else {
                const errorData = await response.json();
                showAlert(errorData.message || 'Failed to delete termination request', 'danger');
            }
        } catch (error) {
            showAlert('Failed to delete termination request', 'danger');
        } finally {
            setDeleteLoading(false);
            setSelectedTermination(null);
        }
    };

    // Add this function to handle delete click
    const handleDeleteClick = (termination) => {
        setSelectedTermination(termination);
        setShowDeleteModal(true);
    };

    // Modal Handlers
    const handleCreateClick = () => {
        resetForm();
        setShowCreateModal(true);
    };

    const handleEditClick = (termination) => {
        setSelectedTermination(termination);
        setFormData({
            employee: termination.employee || '',
            termination_type: termination.termination_type || 'termination_by_company',
            termination_reason: termination.termination_reason || '',
            reason_details: termination.reason_details || '',
            initiated_by: termination.initiated_by || 'hr_department',
            initiation_date: termination.initiation_date || new Date().toISOString().split('T')[0],
            notice_period_type: termination.notice_period_type || 'standard',
            standard_notice_period_days: termination.standard_notice_period_days || 30,
            actual_notice_period_days: termination.actual_notice_period_days || '',
            notice_period_start_date: termination.notice_period_start_date || '',
            payment_in_lieu_amount: termination.payment_in_lieu_amount || '',
            settlement_amount: termination.settlement_amount || '',
            employee_agreement: termination.employee_agreement || false,
            employee_comments: termination.employee_comments || ''
        });
        setShowEditModal(true);
    };

    const handleViewClick = (termination) => {
        setSelectedTermination(termination);
        setShowViewModal(true);
    };

    // Filtering
    const filteredTerminations = useMemo(() => {
        return terminations.filter(termination => {
            const matchesSearch = searchTerm === '' ||
                (termination.employee_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                (termination.employee || '').toLowerCase().includes(searchTerm.toLowerCase());

            const matchesStatus = statusFilter === '' || termination.status === statusFilter;
            const matchesType = typeFilter === '' || termination.termination_type === typeFilter;

            return matchesSearch && matchesStatus && matchesType;
        });
    }, [terminations, searchTerm, statusFilter, typeFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredTerminations.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentTerminations = filteredTerminations.slice(startIndex, endIndex);

    // Get helper functions
    const getEmployeeName = (employeeId) => {
        const employee = employees.find(emp => emp.employee_id === employeeId || emp.id === employeeId);
        return employee ? `${employee.employee_full_name || ''}`.trim() : employeeId;
    };

    const getTypeLabel = (type) => {
        const typeObj = TERMINATION_TYPES.find(t => t.value === type);
        return typeObj ? typeObj.label : type;
    };

    const getReasonLabel = (reason) => {
        const reasonObj = TERMINATION_REASONS.find(r => r.value === reason);
        return reasonObj ? reasonObj.label : reason;
    };

    if (permissionsLoading) {
        return (
            <>
                <PageTitle title="Company Terminations" />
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
                <PageTitle title="Company Terminations" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading termination data...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="company-termination" requiredAction="view">
            <>
                <PageTitle title="Company Terminations" />

                {/* Alert */}
                {alert.show && (
                    <Row>
                        <Col xl={12}>
                            <Alert variant={alert.type} dismissible onClose={() => setAlert({
 show: false,
message: '',
type: '' 
})}>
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
                                    <CardTitle as={'h4'} className="mb-0">Company Termination Requests</CardTitle>
                                    <div className="d-flex gap-2 align-items-center">
                                        {uiPermissions.canCreate && (
                                            <AppButton variant="primary" size="sm" onClick={handleCreateClick}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Add Termination
                                            </AppButton>
                                        )}
                                    </div>
                                </div>

                                {/* Filters */}
                                <Row className="g-3">
                                    <Col md={4}>
                                        <InputGroup>
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-broken" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search terminations..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                                            <option value="">All Status</option>
                                            {STATUS_CHOICES.map(status => (
                                                <option key={status.value} value={status.value}>{status.label}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
                                            <option value="">All Types</option>
                                            {TERMINATION_TYPES.map(type => (
                                                <option key={type.value} value={type.value}>{type.label}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <AppButton
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={() => {
                                                setSearchTerm('');
                                                setStatusFilter('');
                                                setTypeFilter('');
                                            }}
                                        >
                                            Clear
                                        </AppButton>
                                    </Col>
                                </Row>
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentTerminations.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:shield-warning-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Termination Requests Found</h5>
                                        {uiPermissions.canCreate && (
                                            <>
                                                <p className="text-muted mb-3">Get started by creating a termination request</p>
                                                <AppButton variant="primary" onClick={handleCreateClick}>
                                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                    Add Termination
                                                </AppButton>
                                            </>
                                        )}
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th style={{ width: '50px' }}>#</th>
                                                    <th>Employee</th>
                                                    <th>Type</th>
                                                    <th>Reason</th>
                                                    <th>Status</th>
                                                    <th>Initiation Date</th>
                                                    <th>Effective Date</th>
                                                    <th style={{ width: '120px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentTerminations.map((termination, idx) => (
                                                    <tr key={termination.id || idx}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="avatar-sm bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon icon="solar:user-broken" className="text-danger fs-18" />
                                                                </div>
                                                                <div>
                                                                    <span className="text-dark fw-medium fs-15">
                                                                        {termination.employee_name || getEmployeeName(termination.employee)}
                                                                    </span>
                                                                    <div className="small text-muted">
                                                                        ID: {termination.employee}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <Badge bg="warning" className="fs-12">
                                                                {getTypeLabel(termination.termination_type)}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <Badge bg="info" className="fs-12">
                                                                {getReasonLabel(termination.termination_reason)}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <Badge bg={getStatusBadge(termination.status)} className="fs-12">
                                                                {termination.status_display || termination.status}
                                                            </Badge>
                                                        </td>
                                                        <td>{formatDate(termination.initiation_date)}</td>
                                                        <td>{formatDate(termination.effective_date)}</td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <AppButton
                                                                    variant="light"
                                                                    size="sm"
                                                                    title="View"
                                                                    onClick={() => handleViewClick(termination)}
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" className="fs-16" />
                                                                </AppButton>
                                                                {uiPermissions.canUpdate && (
                                                                    <AppButton
                                                                        variant="soft-primary"
                                                                        size="sm"
                                                                        title="Edit"
                                                                        onClick={() => handleEditClick(termination)}
                                                                        disabled={['completed', 'cancelled', 'approved'].includes(termination.status)}
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" className="fs-16" />
                                                                    </AppButton>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <AppButton
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        title="Delete"
                                                                        onClick={() => handleDeleteClick(termination)}
                                                                        disabled={['completed', 'approved'].includes(termination.status)}
                                                                    >
                                                                        <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-16" />
                                                                    </AppButton>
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredTerminations.length)} of {filteredTerminations.length} terminations
                                        </div>
                                        <nav>
                                            <ul className="pagination justify-content-end mb-0">
                                                <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                                                    <AppButton
                                                        className="page-link"
                                                        variant="link"
                                                        onClick={() => setCurrentPage(currentPage - 1)}
                                                        disabled={currentPage === 1}
                                                    >
                                                        Previous
                                                    </AppButton>
                                                </li>
                                                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                                    let pageNum = i + 1;
                                                    if (totalPages > 5) {
                                                        if (currentPage <= 3) pageNum = i + 1;
                                                        else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                                                        else pageNum = currentPage - 2 + i;
                                                    }
                                                    return (
                                                        <li key={pageNum} className={`page-item ${currentPage === pageNum ? 'active' : ''}`}>
                                                            <AppButton
                                                                className="page-link"
                                                                variant="link"
                                                                onClick={() => setCurrentPage(pageNum)}
                                                            >
                                                                {pageNum}
                                                            </AppButton>
                                                        </li>
                                                    );
                                                })}
                                                <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                                                    <AppButton
                                                        className="page-link"
                                                        variant="link"
                                                        onClick={() => setCurrentPage(currentPage + 1)}
                                                        disabled={currentPage === totalPages}
                                                    >
                                                        Next
                                                    </AppButton>
                                                </li>
                                            </ul>
                                        </nav>
                                    </div>
                                </CardFooter>
                            )}
                        </Card>
                    </Col>
                </Row>

                {/* Create Modal */}
                <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Create Company Termination Request
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{
 maxHeight: '70vh',
overflowY: 'auto' 
}}>
                        <Form>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
                                        <div className="position-relative">
                                            <Form.Control
                                                type="text"
                                                placeholder="Search employee by name or ID..."
                                                value={employeeSearch}
                                                onChange={(e) => {
                                                    setEmployeeSearch(e.target.value);
                                                    setShowEmployeeDropdown(true);
                                                    if (formData.employee) {
                                                        setFormData(prev => ({
 ...prev,
employee: '' 
}));
                                                    }
                                                }}
                                                onFocus={() => setShowEmployeeDropdown(true)}
                                                isInvalid={!!formErrors.employee}
                                            />
                                            {showEmployeeDropdown && (
                                                <div
                                                    className="position-absolute w-100 bg-white border rounded shadow-sm mt-1"
                                                    style={{
 zIndex: 1050,
maxHeight: '200px',
overflowY: 'auto' 
}}
                                                >
                                                    {filteredEmployees.length > 0 ? (
                                                        filteredEmployees.map(employee => (
                                                            <div
                                                                key={employee.employee_id || employee.id}
                                                                className="p-2 border-bottom cursor-pointer hover-bg-light"
                                                                style={{ cursor: 'pointer' }}
                                                                onClick={() => {
                                                                    const employeeId = employee.employee_id || employee.id;
                                                                    const employeeName = `${employee.employee_full_name || ''}`.trim();
                                                                    setFormData(prev => ({
 ...prev,
employee: employeeId 
}));
                                                                    setEmployeeSearch(`${employeeName} (${employeeId})`);
                                                                    setShowEmployeeDropdown(false);
                                                                    if (formErrors.employee) {
                                                                        setFormErrors(prev => ({
 ...prev,
employee: '' 
}));
                                                                    }
                                                                }}
                                                                onMouseEnter={(e) => e.target.style.backgroundColor = '#f8f9fa'}
                                                                onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                                                            >
                                                                <div className="d-flex align-items-center">
                                                                    <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-2">
                                                                        <IconifyIcon icon="solar:user-broken" className="text-primary fs-16" />
                                                                    </div>
                                                                    <div>
                                                                        <div className="fw-medium">
                                                                            {employee.employee_full_name}
                                                                        </div>
                                                                        <small className="text-muted">ID: {employee.employee_id || employee.id}</small>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ))
                                                    ) : (
                                                        <div className="p-3 text-center text-muted">
                                                            <IconifyIcon icon="solar:user-cross-broken" className="fs-24 mb-2" />
                                                            <div>No employees found</div>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                            <Form.Control.Feedback type="invalid">{formErrors.employee}</Form.Control.Feedback>
                                        </div>
                                        {formData.employee && (
                                            <div className="mt-1">
                                                <small className="text-success">
                                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                                    Selected: {getEmployeeName(formData.employee)}
                                                </small>
                                            </div>
                                        )}
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Termination Type <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="termination_type"
                                            value={formData.termination_type}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.termination_type}
                                        >
                                            {TERMINATION_TYPES.map(type => (
                                                <option key={type.value} value={type.value}>{type.label}</option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">{formErrors.termination_type}</Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Termination Reason <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="termination_reason"
                                            value={formData.termination_reason}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.termination_reason}
                                        >
                                            <option value="">Select Reason</option>
                                            {TERMINATION_REASONS.map(reason => (
                                                <option key={reason.value} value={reason.value}>{reason.label}</option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">{formErrors.termination_reason}</Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Initiated By</Form.Label>
                                        <Form.Select
                                            name="initiated_by"
                                            value={formData.initiated_by}
                                            onChange={handleInputChange}
                                        >
                                            {INITIATED_BY_CHOICES.map(choice => (
                                                <option key={choice.value} value={choice.value}>{choice.label}</option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Initiation Date <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="date"
                                            name="initiation_date"
                                            value={formData.initiation_date}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.initiation_date}
                                        />
                                        <Form.Control.Feedback type="invalid">{formErrors.initiation_date}</Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Notice Period Type</Form.Label>
                                        <Form.Select
                                            name="notice_period_type"
                                            value={formData.notice_period_type}
                                            onChange={handleInputChange}
                                        >
                                            {NOTICE_PERIOD_TYPES.map(type => (
                                                <option key={type.value} value={type.value}>{type.label}</option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Standard Notice Period (Days)</Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="standard_notice_period_days"
                                            value={formData.standard_notice_period_days}
                                            onChange={handleInputChange}
                                            min="0"
                                            isInvalid={!!formErrors.standard_notice_period_days}
                                        />
                                        <Form.Control.Feedback type="invalid">{formErrors.standard_notice_period_days}</Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Notice Period Start Date</Form.Label>
                                        <Form.Control
                                            type="date"
                                            name="notice_period_start_date"
                                            value={formData.notice_period_start_date}
                                            onChange={handleInputChange}
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>

                            {/* Mutual Agreement Fields */}
                            {['mutual_agreement', 'early_retirement', 'voluntary_redundancy'].includes(formData.termination_type) && (
                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Settlement Amount <span className="text-danger">*</span></Form.Label>
                                            <Form.Control
                                                type="number"
                                                name="settlement_amount"
                                                value={formData.settlement_amount}
                                                onChange={handleInputChange}
                                                min="0"
                                                step="0.01"
                                                isInvalid={!!formErrors.settlement_amount}
                                            />
                                            <Form.Control.Feedback type="invalid">{formErrors.settlement_amount}</Form.Control.Feedback>
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Employee Agreement <span className="text-danger">*</span></Form.Label>
                                            <Form.Check
                                                type="checkbox"
                                                name="employee_agreement"
                                                checked={formData.employee_agreement}
                                                onChange={handleInputChange}
                                                label="Employee agrees to termination terms"
                                                isInvalid={!!formErrors.employee_agreement}
                                            />
                                            <Form.Control.Feedback type="invalid">{formErrors.employee_agreement}</Form.Control.Feedback>
                                        </Form.Group>
                                    </Col>
                                </Row>
                            )}

                            {/* Payment in Lieu Field */}
                            {formData.notice_period_type === 'payment_in_lieu' && (
                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Payment in Lieu Amount <span className="text-danger">*</span></Form.Label>
                                            <Form.Control
                                                type="number"
                                                name="payment_in_lieu_amount"
                                                value={formData.payment_in_lieu_amount}
                                                onChange={handleInputChange}
                                                min="0"
                                                step="0.01"
                                                isInvalid={!!formErrors.payment_in_lieu_amount}
                                            />
                                            <Form.Control.Feedback type="invalid">{formErrors.payment_in_lieu_amount}</Form.Control.Feedback>
                                        </Form.Group>
                                    </Col>
                                </Row>
                            )}

                            <Form.Group className="mb-3">
                                <Form.Label>Reason Details</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    name="reason_details"
                                    value={formData.reason_details}
                                    onChange={handleInputChange}
                                    placeholder="Provide additional details about the termination..."
                                />
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label>Employee Comments</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={2}
                                    name="employee_comments"
                                    value={formData.employee_comments}
                                    onChange={handleInputChange}
                                    placeholder="Any additional comments..."
                                />
                            </Form.Group>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowCreateModal(false)}>Cancel</AppButton>
                        <AppButton variant="primary" onClick={handleCreate} disabled={submitLoading}>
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
                                    Create Termination
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Edit Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Company Termination Request
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{
 maxHeight: '70vh',
overflowY: 'auto' 
}}>
                        <Form>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Employee</Form.Label>
                                        <Form.Control
                                            type="text"
                                            value={getEmployeeName(formData.employee)}
                                            disabled
                                            className="bg-light"
                                        />
                                        <Form.Text className="text-muted">Employee cannot be changed</Form.Text>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Termination Type <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="termination_type"
                                            value={formData.termination_type}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.termination_type}
                                        >
                                            {TERMINATION_TYPES.map(type => (
                                                <option key={type.value} value={type.value}>{type.label}</option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">{formErrors.termination_type}</Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                            </Row>
                            {/* Rest of edit form - similar structure to create modal */}
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Termination Reason <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="termination_reason"
                                            value={formData.termination_reason}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.termination_reason}
                                        >
                                            <option value="">Select Reason</option>
                                            {TERMINATION_REASONS.map(reason => (
                                                <option key={reason.value} value={reason.value}>{reason.label}</option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">{formErrors.termination_reason}</Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Initiated By</Form.Label>
                                        <Form.Select
                                            name="initiated_by"
                                            value={formData.initiated_by}
                                            onChange={handleInputChange}
                                        >
                                            {INITIATED_BY_CHOICES.map(choice => (
                                                <option key={choice.value} value={choice.value}>{choice.label}</option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Form.Group className="mb-3">
                                <Form.Label>Reason Details</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    name="reason_details"
                                    value={formData.reason_details}
                                    onChange={handleInputChange}
                                    placeholder="Provide additional details about the termination..."
                                />
                            </Form.Group>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowEditModal(false)}>Cancel</AppButton>
                        <AppButton variant="primary" onClick={handleEdit} disabled={submitLoading}>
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
                                    Update Termination
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* View Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Company Termination Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedTermination && (
                            <div>
                                <div className="text-center mb-4">
                                    <div className="avatar-xl bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3">
                                        <IconifyIcon icon="solar:shield-warning-broken" className="text-danger fs-48" />
                                    </div>
                                    <h4 className="mb-1">{selectedTermination.employee_name || getEmployeeName(selectedTermination.employee)}</h4>
                                    <p className="text-muted mb-0">Company Termination Request</p>
                                </div>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Employee ID</label>
                                            <p className="text-muted mb-0">{selectedTermination.employee}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Status</label>
                                            <p className="mb-0">
                                                <Badge bg={getStatusBadge(selectedTermination.status)}>
                                                    {selectedTermination.status_display || selectedTermination.status}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Termination Type</label>
                                            <p className="text-muted mb-0">{getTypeLabel(selectedTermination.termination_type)}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Termination Reason</label>
                                            <p className="text-muted mb-0">{getReasonLabel(selectedTermination.termination_reason)}</p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Initiation Date</label>
                                            <p className="text-muted mb-0">{formatDate(selectedTermination.initiation_date)}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Effective Date</label>
                                            <p className="text-muted mb-0">{formatDate(selectedTermination.effective_date)}</p>
                                        </div>
                                    </Col>
                                </Row>

                                {selectedTermination.settlement_amount && (
                                    <Row>
                                        <Col md={6}>
                                            <div className="mb-3">
                                                <label className="form-label fw-semibold">Settlement Amount</label>
                                                <p className="text-muted mb-0">${selectedTermination.settlement_amount}</p>
                                            </div>
                                        </Col>
                                        <Col md={6}>
                                            <div className="mb-3">
                                                <label className="form-label fw-semibold">Employee Agreement</label>
                                                <p className="mb-0">
                                                    <Badge bg={selectedTermination.employee_agreement ? 'success' : 'danger'}>
                                                        {selectedTermination.employee_agreement ? 'Agreed' : 'Not Agreed'}
                                                    </Badge>
                                                </p>
                                            </div>
                                        </Col>
                                    </Row>
                                )}

                                {selectedTermination.reason_details && (
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Reason Details</label>
                                        <p className="text-muted mb-0">{selectedTermination.reason_details}</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowViewModal(false)}>Close</AppButton>
                        {uiPermissions.canUpdate && (
                            <AppButton
                                variant="primary"
                                onClick={() => {
                                    setShowViewModal(false);
                                    handleEditClick(selectedTermination);
                                }}
                                disabled={['completed', 'cancelled', 'approved'].includes(selectedTermination?.status)}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit
                            </AppButton>
                        )}
                    </Modal.Footer>
                </Modal>
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} size="md" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:trash-bin-trash-broken" className="me-2 text-danger" />
                            Delete Termination Request
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedTermination && (
                            <div className="text-center">
                                <div className="avatar-xl bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3">
                                    <IconifyIcon icon="solar:trash-bin-trash-broken" className="text-danger fs-48" />
                                </div>
                                <h5 className="mb-3">Are you sure you want to delete this termination request?</h5>
                                <div className="bg-light rounded p-3 mb-3">
                                    <div className="row">
                                        <div className="col-12 mb-2">
                                            <strong>Employee:</strong> {selectedTermination.employee_name || getEmployeeName(selectedTermination.employee)}
                                        </div>
                                        <div className="col-6 mb-2">
                                            <strong>Type:</strong> {getTypeLabel(selectedTermination.termination_type)}
                                        </div>
                                        <div className="col-6 mb-2">
                                            <strong>Status:</strong>
                                            <Badge bg={getStatusBadge(selectedTermination.status)} className="ms-1">
                                                {selectedTermination.status_display || selectedTermination.status}
                                            </Badge>
                                        </div>
                                        <div className="col-12">
                                            <strong>Initiation Date:</strong> {formatDate(selectedTermination.initiation_date)}
                                        </div>
                                    </div>
                                </div>
                                <p className="text-muted mb-0">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                    This action cannot be undone. The termination request will be permanently removed.
                                </p>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton
                            variant="secondary"
                            onClick={() => setShowDeleteModal(false)}
                            disabled={deleteLoading}
                        >
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="danger"
                            onClick={handleDelete}
                            disabled={deleteLoading}
                        >
                            {deleteLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-trash-broken" className="me-1" />
                                    Delete Termination
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default CompanyTerminationPage;