'use client';

import PageTitle from '@/components/ui/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Nav, Tab } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/utils/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import useTabState from '@/hooks/useTabState';
import { secureTokenManager } from '@/utils/secureTokenManager';

const TerminationApprovalAdminPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('termination-approval', ['view', 'create', 'approve', 'reject', 'reverse']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canApprove: hasPermission('approve'),
        canReject: hasPermission('reject'),
        canReverse: hasPermission('reverse'),
        canManage: hasAnyPermission(['create', 'approve', 'reject', 'reverse']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'approve', 'reject', 'reverse']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // States
    const [activeTab, setActiveTab] = useTabState('tab', 'pending-resignations');
    const [pendingResignations, setPendingResignations] = useState([]);
    const [pendingTerminations, setPendingTerminations] = useState([]);
    const [approvals, setApprovals] = useState([]);
    const [statistics, setStatistics] = useState({});
    const [loading, setLoading] = useState(true);
    const [submitLoading, setSubmitLoading] = useState(false);

    // Modal states
    const [showCreateWorkflowModal, setShowCreateWorkflowModal] = useState(false);
    const [showApprovalModal, setShowApprovalModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [selectedApproval, setSelectedApproval] = useState(null);

    // Form states
    const [workflowFormData, setWorkflowFormData] = useState({
        employee_resignation_id: '',
        company_termination_id: '',
        type: 'resignation' // 'resignation' or 'company_termination'
    });
    const [approvalFormData, setApprovalFormData] = useState({
        comments: '',
        action: 'approve' // 'approve', 'reject', 'reverse'
    });
    const [formErrors, setFormErrors] = useState({});
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Filter states
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [approvalTypeFilter, setApprovalTypeFilter] = useState('');
    const [terminationTypeFilter, setTerminationTypeFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Options
    const APPROVAL_TYPES = [
        { value: 'department_head', label: 'Department Head' },
        { value: 'hr', label: 'HR' },
        { value: 'management', label: 'Management' }
    ];

    const APPROVAL_STATUSES = [
        { value: 'pending', label: 'Pending' },
        { value: 'approved', label: 'Approved' },
        { value: 'rejected', label: 'Rejected' }
    ];

    const TERMINATION_TYPES = [
        { value: 'resignation', label: 'Employee Resignation' },
        { value: 'company_termination', label: 'Company Termination' }
    ];

    // Helper functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    const getEmployeeId = (employee) => {
        // Handle both cases: employee as object or employee as string
        if (typeof employee === 'string') {
            return employee;
        }
        return employee?.employee_id;
    };

    const getEmployeeName = (employee) => {
        // Handle both cases: employee as object or employee as string
        if (typeof employee === 'string') {
            return '';
        }
        const fullName = employee?.employee_full_name || '';
        return `${fullName}`.trim();
    };

    const getStatusBadge = (status) => {
        const statusConfig = {
            'initiated': 'primary',
            'pending_approval': 'warning',
            'approved': 'success',
            'rejected': 'danger',
            'completed': 'success',
            'cancelled': 'secondary',
            'pending': 'warning'
        };
        return statusConfig[status] || 'secondary';
    };

    const getApprovalTypeBadge = (type) => {
        const typeConfig = {
            'department_head': 'info',
            'hr': 'warning',
            'management': 'success'
        };
        return typeConfig[type] || 'secondary';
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
    const fetchPendingResignations = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/termination-approval/get-pending-resignations/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    setPendingResignations(data.data || []);
                } else {
                    throw new Error(data.message || 'Failed to fetch pending resignations');
                }
            } else {
                throw new Error('Failed to fetch pending resignations');
            }
        } catch (error) {
            // console.error('Error fetching pending resignations:', error);
            showAlert(error.message || 'Failed to fetch pending resignations', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchPendingTerminations = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/termination-approval/get-company-terminations/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    setPendingTerminations(data.data || []);
                } else {
                    throw new Error(data.message || 'Failed to fetch pending terminations');
                }
            } else {
                throw new Error('Failed to fetch pending terminations');
            }
        } catch (error) {
            // console.error('Error fetching pending terminations:', error);
            showAlert(error.message || 'Failed to fetch pending terminations', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchApprovals = useCallback(async () => {
        try {
            const params = new URLSearchParams();
            if (statusFilter) params.append('approval_status', statusFilter);
            if (approvalTypeFilter) params.append('approval_type', approvalTypeFilter);
            if (terminationTypeFilter) params.append('termination_type', terminationTypeFilter);

            const response = await fetch(`${API_BASE_URL}/api/employee/termination-approval/get-all-approvals/?${params}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    setApprovals(data.data || []);
                } else {
                    throw new Error(data.message || 'Failed to fetch approvals');
                }
            } else {
                throw new Error('Failed to fetch approvals');
            }
        } catch (error) {
            // console.error('Error fetching approvals:', error);
            showAlert(error.message || 'Failed to fetch approvals', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, statusFilter, approvalTypeFilter, terminationTypeFilter, showAlert]);

    const fetchStatistics = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/termination-approval/approval-statistics/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    setStatistics(data.data || {});
                } else {
                    throw new Error(data.message || 'Failed to fetch statistics');
                }
            } else {
                throw new Error('Failed to fetch statistics');
            }
        } catch (error) {
            // console.error('Error fetching statistics:', error);
            showAlert(error.message || 'Failed to fetch statistics', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    useEffect(() => {
        const loadData = async () => {
            if (!permissionsLoading && uiPermissions.canView) {
                // console.log('✅ User has view permission, loading initial data...');
                setLoading(true);
                await Promise.all([
                    fetchPendingResignations(),
                    fetchPendingTerminations(),
                    fetchApprovals(),
                    fetchStatistics()
                ]);
                setLoading(false);
            } else if (!permissionsLoading && !uiPermissions.canView) {
                // console.log('❌ User does not have view permission, skipping data load');
                setLoading(false);
            }
        };
        loadData();
    }, [fetchPendingResignations, fetchPendingTerminations, fetchApprovals, fetchStatistics, permissionsLoading, uiPermissions.canView]);

    // Form Functions
    const resetWorkflowForm = () => {
        setWorkflowFormData({
            employee_resignation_id: '',
            company_termination_id: '',
            type: 'resignation'
        });
        setFormErrors({});
        setSelectedItem(null);
    };

    const resetApprovalForm = () => {
        setApprovalFormData({
            comments: '',
            action: 'approve'
        });
        setFormErrors({});
        setSelectedApproval(null);
    };

    const validateWorkflowForm = () => {
        const errors = {};

        if (workflowFormData.type === 'resignation' && !workflowFormData.employee_resignation_id) {
            errors.employee_resignation_id = 'Please select a resignation request';
        }
        if (workflowFormData.type === 'company_termination' && !workflowFormData.company_termination_id) {
            errors.company_termination_id = 'Please select a termination request';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleWorkflowInputChange = (e) => {
        const { name, value } = e.target;
        setWorkflowFormData(prev => ({
            ...prev,
            [name]: value
        }));

        if (formErrors[name]) {
            setFormErrors(prev => ({ ...prev, [name]: '' }));
        }
    };

    const handleApprovalInputChange = (e) => {
        const { name, value } = e.target;
        setApprovalFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    // CRUD Operations
    const handleCreateWorkflow = async () => {
        if (!validateWorkflowForm()) return;

        setSubmitLoading(true);
        try {
            const requestData = {};
            if (workflowFormData.type === 'resignation') {
                requestData.employee_resignation_id = workflowFormData.employee_resignation_id;
            } else {
                requestData.company_termination_id = workflowFormData.company_termination_id;
            }

            const response = await fetch(`${API_BASE_URL}/api/employee/termination-approval/create/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(requestData),
            });

            const responseData = await response.json();

            if (response.ok && responseData.success) {
                setShowCreateWorkflowModal(false);
                resetWorkflowForm();
                await Promise.all([fetchPendingResignations(), fetchPendingTerminations(), fetchApprovals()]);
                showAlert(responseData.message || 'Approval workflow created successfully!', 'success');
            } else {
                showAlert(responseData.message || 'Failed to create workflow', 'danger');
            }
        } catch (error) {
            // console.error('Create workflow error:', error);
            showAlert('Failed to create workflow', 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleApprovalAction = async () => {
        setSubmitLoading(true);
        try {
            const { action } = approvalFormData;
            let endpoint = '';

            switch (action) {
                case 'approve':
                    endpoint = `${API_BASE_URL}/api/employee/termination-approval/${selectedApproval.id}/approve/`;
                    break;
                case 'reject':
                    endpoint = `${API_BASE_URL}/api/employee/termination-approval/${selectedApproval.id}/reject/`;
                    break;
                case 'reverse':
                    endpoint = `${API_BASE_URL}/api/employee/termination-approval/${selectedApproval.id}/reverse/`;
                    break;
                default:
                    throw new Error('Invalid action');
            }

            const response = await fetch(endpoint, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify({ comments: approvalFormData.comments }),
            });

            const responseData = await response.json();

            if (response.ok && responseData.success) {
                setShowApprovalModal(false);
                resetApprovalForm();
                await Promise.all([fetchApprovals(), fetchPendingResignations(), fetchPendingTerminations(), fetchStatistics()]);
                showAlert(responseData.message || `Approval ${action}d successfully!`, 'success');
            } else {
                showAlert(responseData.message || `Failed to ${action} approval`, 'danger');
            }
        } catch (error) {
            // console.error('Approval action error:', error);
            showAlert(`Failed to ${approvalFormData.action} approval`, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    // Modal Handlers
    const handleCreateWorkflowClick = (item, type) => {
        setSelectedItem(item);
        setWorkflowFormData({
            employee_resignation_id: type === 'resignation' ? item.id : '',
            company_termination_id: type === 'company_termination' ? item.id : '',
            type: type
        });
        setShowCreateWorkflowModal(true);
    };

    const handleApprovalClick = (approval, action) => {
        setSelectedApproval(approval);
        setApprovalFormData({
            comments: '',
            action: action
        });
        setShowApprovalModal(true);
    };

    const handleViewClick = (item) => {
        setSelectedItem(item);
        setShowViewModal(true);
    };

    // Filtering
    const filteredApprovals = useMemo(() => {
        return approvals.filter(approval => {
            // Get employee ID - try direct access first, then nested structures
            const employeeId =
                approval.employee_id ||
                getEmployeeId(approval.employee_resignation?.employee) ||
                getEmployeeId(approval.company_termination?.employee) ||
                approval.employee_resignation?.employee_id ||
                approval.company_termination?.employee_id ||
                approval.employee_resignation?.employee ||
                approval.company_termination?.employee ||
                '';

            // Get employee name - try direct access first, then nested structures
            const employeeName =
                approval.employee_name ||
                getEmployeeName(approval.employee_resignation?.employee) ||
                getEmployeeName(approval.company_termination?.employee) ||
                approval.employee_resignation?.employee_name ||
                approval.company_termination?.employee_name ||
                '';

            // Search in both employee ID and name
            const searchLower = searchTerm.toLowerCase();
            const matchesSearch = searchTerm === '' ||
                employeeId.toString().toLowerCase().includes(searchLower) ||
                employeeName.toLowerCase().includes(searchLower);

            return matchesSearch;
        });
    }, [approvals, searchTerm]);

    // Pagination
    const totalPages = Math.ceil(filteredApprovals.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentApprovals = filteredApprovals.slice(startIndex, endIndex);

    if (permissionsLoading) {
        return (
            <>
                <PageTitle title="Termination Approval Management" />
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
                <PageTitle title="Termination Approval Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading termination approval data...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="termination-approval" requiredAction="view">
            <>
                <PageTitle title="Termination Approval Management" />

                {alert.show && (
                    <Row>
                        <Col xl={12}>
                            <Alert variant={alert.type} dismissible onClose={() => setAlert({ show: false, message: '', type: '' })}>
                                {alert.message}
                            </Alert>
                        </Col>
                    </Row>
                )}

                {/* Statistics Cards */}
                <Row className="mb-4">
                    <Col md={3}>
                        <Card className="border-0 bg-primary bg-opacity-10">
                            <CardBody>
                                <div className="d-flex align-items-center">
                                    <div className="avatar-md bg-primary rounded-circle d-flex align-items-center justify-content-center">
                                        <IconifyIcon icon="solar:document-text-broken" className="text-white fs-24" />
                                    </div>
                                    <div className="ms-3">
                                        <h5 className="mb-0">{statistics.resignations?.pending_approval || 0}</h5>
                                        <p className="text-muted mb-0">Pending Employee Resignations</p>
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-warning bg-opacity-10">
                            <CardBody>
                                <div className="d-flex align-items-center">
                                    <div className="avatar-md bg-warning rounded-circle d-flex align-items-center justify-content-center">
                                        <IconifyIcon icon="solar:buildings-broken" className="text-white fs-24" />
                                    </div>
                                    <div className="ms-3">
                                        <h5 className="mb-0">{statistics.company_terminations?.pending_approval || 0}</h5>
                                        <p className="text-muted mb-0">Pending Company Terminations</p>
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-success bg-opacity-10">
                            <CardBody>
                                <div className="d-flex align-items-center">
                                    <div className="avatar-md bg-success rounded-circle d-flex align-items-center justify-content-center">
                                        <IconifyIcon icon="solar:check-circle-broken" className="text-white fs-24" />
                                    </div>
                                    <div className="ms-3">
                                        <h5 className="mb-0">{statistics.approvals?.pending || 0}</h5>
                                        <p className="text-muted mb-0">Pending Approvals</p>
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-info bg-opacity-10">
                            <CardBody>
                                <div className="d-flex align-items-center">
                                    <div className="avatar-md bg-info rounded-circle d-flex align-items-center justify-content-center">
                                        <IconifyIcon icon="solar:chart-broken" className="text-white fs-24" />
                                    </div>
                                    <div className="ms-3">
                                        <h5 className="mb-0">{statistics.approvals?.total || 0}</h5>
                                        <p className="text-muted mb-0">Total Approvals</p>
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* Main Content */}
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader className="border-bottom">
                                <CardTitle as={'h4'} className="mb-0">
                                    Termination Approval Management
                                </CardTitle>
                            </CardHeader>

                            <CardBody className="p-0">
                                <Tab.Container activeKey={activeTab} onSelect={(k) => setActiveTab(k)}>
                                    <Nav variant="tabs" className="nav-tabs-custom">
                                        <Nav.Item>
                                            <Nav.Link eventKey="pending-resignations">
                                                <IconifyIcon icon="solar:document-text-broken" className="me-1" />
                                                Pending Employee Resignations ({pendingResignations.length})
                                            </Nav.Link>
                                        </Nav.Item>
                                        <Nav.Item>
                                            <Nav.Link eventKey="pending-terminations">
                                                <IconifyIcon icon="solar:buildings-broken" className="me-1" />
                                                Pending Company Terminations ({pendingTerminations.length})
                                            </Nav.Link>
                                        </Nav.Item>
                                        <Nav.Item>
                                            <Nav.Link eventKey="approvals">
                                                <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                                All Approvals ({approvals.length})
                                            </Nav.Link>
                                        </Nav.Item>
                                    </Nav>

                                    <Tab.Content>
                                        {/* Pending Resignations Tab */}
                                        <Tab.Pane eventKey="pending-resignations">
                                            <div className="p-3">
                                                {pendingResignations.length === 0 ? (
                                                    <div className="text-center py-5">
                                                        <IconifyIcon icon="solar:document-text-broken" className="fs-48 text-muted mb-3" />
                                                        <h5 className="text-muted">No Pending Resignation Requests</h5>
                                                        <p className="text-muted">All resignation requests have been processed</p>
                                                    </div>
                                                ) : (
                                                    <div className="table-responsive">
                                                        <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                                            <thead className="bg-light-subtle">
                                                                <tr>
                                                                    <th>#</th>
                                                                    <th>Employee</th>
                                                                    <th>Reason</th>
                                                                    <th>Status</th>
                                                                    <th>Submission Date</th>
                                                                    <th>Actions</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {pendingResignations.map((resignation, idx) => (
                                                                    <tr key={resignation.id || idx}>
                                                                        <td>{idx + 1}</td>
                                                                        <td>
                                                                            <div>
                                                                                <span className="fw-medium">{resignation.employee_name}</span>
                                                                                <div className="small text-muted">
                                                                                    {getEmployeeId(resignation.employee)}
                                                                                </div>
                                                                            </div>
                                                                        </td>
                                                                        <td>
                                                                            <Badge bg="info" className="fs-12">
                                                                                {resignation.resignation_reason}
                                                                            </Badge>
                                                                        </td>
                                                                        <td>
                                                                            <Badge bg={getStatusBadge(resignation.status)} className="fs-12">
                                                                                {resignation.status}
                                                                            </Badge>
                                                                        </td>
                                                                        <td>{formatDate(resignation.submission_date)}</td>
                                                                        <td>
                                                                            <div className="d-flex gap-1">
                                                                                <AppButton
                                                                                    variant="light"
                                                                                    size="sm"
                                                                                    title="View"
                                                                                    onClick={() => handleViewClick(resignation)}
                                                                                >
                                                                                    <IconifyIcon icon="solar:eye-broken" className="fs-16" />
                                                                                </AppButton>
                                                                                {/* {uiPermissions.canCreate && (
                                                                                    <AppButton
                                                                                        variant="soft-success"
                                                                                        size="sm"
                                                                                        title="Create Workflow"
                                                                                        onClick={() => handleCreateWorkflowClick(resignation, 'resignation')}
                                                                                        disabled={resignation.status === 'pending_approval'}
                                                                                    >
                                                                                        <IconifyIcon icon="solar:settings-broken" className="fs-16" />
                                                                                    </AppButton>
                                                                                )} */}
                                                                            </div>
                                                                        </td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                )}
                                            </div>
                                        </Tab.Pane>

                                        {/* Pending Terminations Tab */}
                                        <Tab.Pane eventKey="pending-terminations">
                                            <div className="p-3">
                                                {pendingTerminations.length === 0 ? (
                                                    <div className="text-center py-5">
                                                        <IconifyIcon icon="solar:buildings-broken" className="fs-48 text-muted mb-3" />
                                                        <h5 className="text-muted">No Pending Termination Requests</h5>
                                                        <p className="text-muted">All termination requests have been processed</p>
                                                    </div>
                                                ) : (
                                                    <div className="table-responsive">
                                                        <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                                            <thead className="bg-light-subtle">
                                                                <tr>
                                                                    <th>#</th>
                                                                    <th>Employee</th>
                                                                    <th>Reason</th>
                                                                    <th>Status</th>
                                                                    <th>Termination Date</th>
                                                                    <th>Actions</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {pendingTerminations.map((termination, idx) => (
                                                                    <tr key={termination.id || idx}>
                                                                        <td>{idx + 1}</td>
                                                                        <td>
                                                                            <div>
                                                                                <span className="fw-medium">{termination.employee_name}</span>
                                                                                <div className="small text-muted">
                                                                                    {getEmployeeId(termination.employee)}
                                                                                </div>
                                                                            </div>
                                                                        </td>
                                                                        <td>
                                                                            <Badge bg="warning" className="fs-12">
                                                                                {termination.termination_reason}
                                                                            </Badge>
                                                                        </td>
                                                                        <td>
                                                                            <Badge bg={getStatusBadge(termination.status)} className="fs-12">
                                                                                {termination.status}
                                                                            </Badge>
                                                                        </td>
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
                                                                                {/* {uiPermissions.canCreate && (
                                                                                    <AppButton
                                                                                        variant="soft-success"
                                                                                        size="sm"
                                                                                        title="Create Workflow"
                                                                                        onClick={() => handleCreateWorkflowClick(termination, 'company_termination')}
                                                                                        disabled={termination.status === 'pending_approval'}
                                                                                    >
                                                                                        <IconifyIcon icon="solar:settings-broken" className="fs-16" />
                                                                                    </AppButton>
                                                                                )} */}
                                                                            </div>
                                                                        </td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                )}
                                            </div>
                                        </Tab.Pane>

                                        {/* All Approvals Tab */}
                                        <Tab.Pane eventKey="approvals">
                                            <div className="p-3">
                                                {/* Filters */}
                                                <Row className="g-3 mb-3">
                                                    <Col md={3}>
                                                        <InputGroup>
                                                            <InputGroup.Text>
                                                                <IconifyIcon icon="solar:magnifer-broken" />
                                                            </InputGroup.Text>
                                                            <Form.Control
                                                                type="text"
                                                                placeholder="Search by Employee ID or Name..."
                                                                value={searchTerm}
                                                                onChange={(e) => setSearchTerm(e.target.value)}
                                                            />
                                                        </InputGroup>
                                                    </Col>
                                                    <Col md={3}>
                                                        <Form.Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                                                            <option value="">All Status</option>
                                                            {APPROVAL_STATUSES.map(status => (
                                                                <option key={status.value} value={status.value}>{status.label}</option>
                                                            ))}
                                                        </Form.Select>
                                                    </Col>
                                                    <Col md={3}>
                                                        <Form.Select value={approvalTypeFilter} onChange={(e) => setApprovalTypeFilter(e.target.value)}>
                                                            <option value="">All Types</option>
                                                            {APPROVAL_TYPES.map(type => (
                                                                <option key={type.value} value={type.value}>{type.label}</option>
                                                            ))}
                                                        </Form.Select>
                                                    </Col>
                                                    <Col md={3}>
                                                        <AppButton
                                                            variant="outline-secondary"
                                                            className="w-100"
                                                            onClick={() => {
                                                                setSearchTerm('');
                                                                setStatusFilter('');
                                                                setApprovalTypeFilter('');
                                                                setTerminationTypeFilter('');
                                                            }}
                                                        >
                                                            Clear
                                                        </AppButton>
                                                    </Col>
                                                </Row>

                                                {filteredApprovals.length === 0 ? (
                                                    <div className="text-center py-5">
                                                        <IconifyIcon icon="solar:check-circle-broken" className="fs-48 text-muted mb-3" />
                                                        <h5 className="text-muted">No Approvals Found</h5>
                                                        <p className="text-muted">
                                                            {approvals.length === 0 ? "No approval workflows have been created yet" : "No approvals match your current filters"}
                                                        </p>
                                                    </div>
                                                ) : (
                                                    <div className="table-responsive">
                                                        <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                                            <thead className="bg-light-subtle">
                                                                <tr>
                                                                    <th>#</th>
                                                                    <th>Employee</th>
                                                                    <th>Type</th>
                                                                    <th>Approval Type</th>
                                                                    <th>Status</th>
                                                                    <th>Sequence</th>
                                                                    <th>Approved By</th>
                                                                    <th>Actions</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {currentApprovals.map((approval, idx) => (
                                                                    <tr key={approval.id || idx}>
                                                                        <td>{startIndex + idx + 1}</td>
                                                                        <td>
                                                                            <div>
                                                                                <span className="fw-medium">
                                                                                    {approval.employee_name}
                                                                                </span>
                                                                            </div>
                                                                            <small className="text-muted">
                                                                                {approval.employee_id}
                                                                            </small>
                                                                        </td>
                                                                        <td>
                                                                            <Badge bg={approval.employee_resignation ? 'info' : 'warning'} className="fs-12">
                                                                                {approval.employee_resignation ? 'Resignation' : 'Termination'}
                                                                            </Badge>
                                                                        </td>
                                                                        <td>
                                                                            <Badge bg={getApprovalTypeBadge(approval.approval_type)} className="fs-12">
                                                                                {approval.approval_type}
                                                                            </Badge>
                                                                        </td>
                                                                        <td>
                                                                            <Badge bg={getStatusBadge(approval.approval_status)} className="fs-12">
                                                                                {approval.approval_status}
                                                                            </Badge>
                                                                        </td>
                                                                        <td>
                                                                            <span className="badge bg-secondary">{approval.sequence_order}</span>
                                                                        </td>
                                                                        <td>
                                                                            <div>
                                                                                <span className="fw-medium">
                                                                                    {approval.approved_by?.employee_full_name}
                                                                                </span>
                                                                            </div>
                                                                            <small className="text-muted">
                                                                                {approval.approved_by?.employee_id || 'N/A'}
                                                                            </small>
                                                                        </td>
                                                                        <td>
                                                                            <div className="d-flex gap-1">
                                                                                <AppButton
                                                                                    variant="light"
                                                                                    size="sm"
                                                                                    title="View"
                                                                                    onClick={() => handleViewClick(approval)}
                                                                                >
                                                                                    <IconifyIcon icon="solar:eye-broken" className="fs-16" />
                                                                                </AppButton>
                                                                                {approval.approval_status === 'pending' && (
                                                                                    <>
                                                                                        {uiPermissions.canApprove && (
                                                                                            <AppButton
                                                                                                variant="soft-success"
                                                                                                size="sm"
                                                                                                title="Approve"
                                                                                                onClick={() => handleApprovalClick(approval, 'approve')}
                                                                                            >
                                                                                                <IconifyIcon icon="solar:check-circle-broken" className="fs-16" />
                                                                                            </AppButton>
                                                                                        )}
                                                                                        {uiPermissions.canReject && (
                                                                                            <AppButton
                                                                                                variant="soft-danger"
                                                                                                size="sm"
                                                                                                title="Reject"
                                                                                                onClick={() => handleApprovalClick(approval, 'reject')}
                                                                                            >
                                                                                                <IconifyIcon icon="solar:close-circle-broken" className="fs-16" />
                                                                                            </AppButton>
                                                                                        )}
                                                                                    </>
                                                                                )}
                                                                                {(approval.approval_status === 'approved' || approval.approval_status === 'rejected') && (approval.sequence_order === approvals.highest_layer) && (
                                                                                    <>
                                                                                        {uiPermissions.canReject && (
                                                                                            <AppButton
                                                                                                variant="soft-warning"
                                                                                                size="sm"
                                                                                                title="Reverse"
                                                                                                onClick={() => handleApprovalClick(approval, 'reverse')}
                                                                                            >
                                                                                                <IconifyIcon icon="solar:restart-broken" className="fs-16" />
                                                                                            </AppButton>
                                                                                        )}
                                                                                    </>
                                                                                )}
                                                                            </div>
                                                                        </td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                )}
                                            </div>

                                            {totalPages > 1 && (
                                                <CardFooter>
                                                    <div className="d-flex justify-content-between align-items-center">
                                                        <div className="text-muted">
                                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredApprovals.length)} of {filteredApprovals.length} approvals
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
                                        </Tab.Pane>
                                    </Tab.Content>
                                </Tab.Container>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* Create Workflow Modal */}
                <Modal show={showCreateWorkflowModal} onHide={() => setShowCreateWorkflowModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:settings-broken" className="me-2" />
                            Create Approval Workflow
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Form.Group className="mb-3">
                                <Form.Label>Selected Request</Form.Label>
                                <Form.Control
                                    type="text"
                                    value={selectedItem ? `${getEmployeeId(selectedItem.employee)} - ${workflowFormData.type === 'resignation' ? selectedItem.resignation_reason : selectedItem.termination_reason}` : ''}
                                    disabled
                                    className="bg-light"
                                />
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label>Workflow Type</Form.Label>
                                <Form.Control
                                    type="text"
                                    value={workflowFormData.type === 'resignation' ? 'Employee Resignation' : 'Company Termination'}
                                    disabled
                                    className="bg-light"
                                />
                            </Form.Group>
                            <Alert variant="info">
                                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                This will create an approval workflow with the appropriate sequence based on the employee&apos;s role and the type of termination.
                            </Alert>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowCreateWorkflowModal(false)}>Cancel</AppButton>
                        <AppButton variant="primary" onClick={handleCreateWorkflow} disabled={submitLoading}>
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
                                    Create Workflow
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Approval Action Modal */}
                <Modal show={showApprovalModal} onHide={() => setShowApprovalModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon
                                icon={approvalFormData.action === 'approve' ? 'solar:check-circle-broken' :
                                    approvalFormData.action === 'reject' ? 'solar:close-circle-broken' : 'solar:restart-broken'}
                                className="me-2"
                            />
                            {approvalFormData.action === 'approve' ? 'Approve' :
                                approvalFormData.action === 'reject' ? 'Reject' : 'Reverse'} Approval
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            {selectedApproval && (
                                < div className="mb-3">
                                    <div className="bg-light p-3 rounded">
                                        <div className="row">
                                            <div className="col-6">
                                                <strong>Employee:</strong><br />
                                                {selectedApproval?.employee_id}
                                            </div>
                                            <div className="col-6">
                                                <strong>Approval Type:</strong><br />
                                                {selectedApproval.approval_type}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                            <Form.Group className="mb-3">
                                <Form.Label>Comments</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    name="comments"
                                    value={approvalFormData.comments}
                                    onChange={handleApprovalInputChange}
                                    placeholder={`Enter comments for ${approvalFormData.action}...`}
                                    isInvalid={!!formErrors.comments}
                                />
                                <Form.Control.Feedback type="invalid">{formErrors.comments}</Form.Control.Feedback>
                            </Form.Group>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowApprovalModal(false)}>Cancel</AppButton>
                        <AppButton
                            variant={approvalFormData.action === 'approve' ? 'success' :
                                approvalFormData.action === 'reject' ? 'danger' : 'warning'}
                            onClick={handleApprovalAction}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Processing...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon
                                        icon={approvalFormData.action === 'approve' ? 'solar:check-circle-broken' :
                                            approvalFormData.action === 'reject' ? 'solar:close-circle-broken' : 'solar:restart-broken'}
                                        className="me-1"
                                    />
                                    {approvalFormData.action === 'approve' ? 'Approve' :
                                        approvalFormData.action === 'reject' ? 'Reject' : 'Reverse'}
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal >

                {/* View Modal */}
                < Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered >
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            View Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedItem && (
                            <div>
                                <div className="text-center mb-4">
                                    <div className="avatar-xl bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3">
                                        <IconifyIcon icon="solar:document-text-broken" className="text-primary fs-48" />
                                    </div>
                                    <h4 className="mb-1">{getEmployeeName(selectedItem.employee) || selectedItem.employee_name}</h4>
                                    <p className="text-muted mb-0">
                                        {getEmployeeId(selectedItem.employee) || selectedItem.employee_id}
                                    </p>
                                </div>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Status</label>
                                            <p className="mb-0">
                                                <Badge bg={getStatusBadge(selectedItem.status)}>
                                                    {selectedItem.status_display || selectedItem.approval_status_display}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">
                                                {selectedItem.resignation_reason ? 'Resignation Reason' : 'Termination Reason'}
                                            </label>
                                            <p className="text-muted mb-0">
                                                {selectedItem.resignation_reason || selectedItem.termination_reason}
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">
                                                {selectedItem.submission_date ? 'Submission Date' : 'Termination Date'}
                                            </label>
                                            <p className="text-muted mb-0">
                                                {formatDate(selectedItem.submission_date || selectedItem.effective_date)}
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Last Working Day</label>
                                            <p className="text-muted mb-0">
                                                {formatDate(selectedItem.last_working_day)}
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                {(selectedItem.reason_details || selectedItem.termination_details) && (
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Details</label>
                                        <p className="text-muted mb-0">
                                            {selectedItem.reason_details || selectedItem.termination_details}
                                        </p>
                                    </div>
                                )}

                                {selectedItem.employee_comments && (
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Employee Comments</label>
                                        <p className="text-muted mb-0">{selectedItem.employee_comments}</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowViewModal(false)}>Close</AppButton>
                    </Modal.Footer>
                </Modal >
            </>
        </PageAccessGuard>
    );
};

export default TerminationApprovalAdminPage;