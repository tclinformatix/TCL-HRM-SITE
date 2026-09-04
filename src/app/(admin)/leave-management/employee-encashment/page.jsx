'use client';

import PageTitle from '@/components/ui/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, InputGroup, Alert, Badge, Table, Spinner, Modal, ProgressBar } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { useSearchParams, useRouter } from 'next/navigation';

// ✅ Date Formatter Utility - dd/mm/yyyy
const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-GB');
};

const formatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return `${date.toLocaleDateString('en-GB')} ${date.toLocaleTimeString('en-GB')}`;
};

// ✅ Status Badge Component
const StatusBadge = ({ status }) => {
    const statusConfig = {
        'Pending': { bg: 'warning', icon: 'solar:clock-circle-broken' },
        'Approved': { bg: 'success', icon: 'solar:check-circle-broken' },
        'Rejected': { bg: 'danger', icon: 'solar:close-circle-broken' },
        'Cancelled': { bg: 'secondary', icon: 'solar:forbidden-circle-broken' }
    };

    const config = statusConfig[status] || { bg: 'secondary', icon: 'solar:question-circle-broken' };

    return (
        <Badge bg={config.bg} className="align-items-center gap-1">
            <IconifyIcon icon={config.icon} className="me-1" />
            {status}
        </Badge>
    );
};

// ✅ Approval History Component
const ApprovalHistoryList = ({ approvals }) => {
    if (!approvals || approvals.length === 0) {
        return <p className="text-muted">No approval history available.</p>;
    }

    return (
        <div className="mt-3">
            <h6 className="mb-3">Approval History:</h6>
            {approvals.map((approval, index) => (
                <div key={index} className="border rounded p-3 mb-2">
                    <div className="d-flex justify-content-between align-items-start mb-2">
                        <div>
                            <strong>{approval.layer_name || `Layer ${approval.layer_number}`}</strong>
                            <span className="ms-2">
                                <StatusBadge status={approval.layer_status} />
                            </span>
                        </div>
                        <small className="text-muted">
                            {formatDateTime(approval.action_date)}
                        </small>
                    </div>

                    {approval.action_by && (
                        <div className="mb-2">
                            <small className="text-muted">Action by:</small>
                            <div className="ms-2">
                                <strong>{approval.action_by.employee_name}</strong>
                                <span className="text-muted"> ({approval.action_by.employee_id})</span>
                                {approval.action_by.designation && (
                                    <span className="text-muted"> - {approval.action_by.designation}</span>
                                )}
                            </div>
                        </div>
                    )}

                    {approval.comments && typeof approval.comments === 'string' && approval.comments.trim() !== '' && (
                        <div className="bg-light p-2 rounded">
                            <small className="text-muted">Comments:</small>
                            <div className="mt-1">
                                <small>{approval.comments}</small>
                            </div>
                        </div>
                    )}

                    {approval.comments && typeof approval.comments === 'object' && Object.keys(approval.comments).length > 0 && (
                        <div className="bg-light p-2 rounded">
                            <small className="text-muted">Comments:</small>
                            <div className="mt-1">
                                {Object.entries(approval.comments).map(([key, value]) => (
                                    <div key={key}>
                                        <small><strong>{key}:</strong> {value}</small>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {approval.all_signatories && approval.all_signatories.length > 0 && (
                        <div className="mt-2">
                            <small className="text-muted">Signatories ({approval.total_signatories}):</small>
                            <ul className="mb-0 mt-1">
                                {approval.all_signatories.map((sig, idx) => (
                                    <li key={idx}>
                                        <small>
                                            {sig.employee_name} ({sig.employee_id})
                                            {sig.designation && ` - ${sig.designation}`}
                                        </small>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
};

const EmployeeEncashmentPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // ✅ PERMISSIONS: Hook for employee-encashment permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('employee-encashment', ['view', 'create', 'update', 'delete']);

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

    const searchParams = useSearchParams();
    const router = useRouter();
    const requestId = searchParams.get('id');
    const [modalError, setModalError] = useState('');

    // State Management
    const [earnedLeaveBalance, setEarnedLeaveBalance] = useState(0);
    const [myEncashments, setMyEncashments] = useState([]);
    const [encashmentPolicy, setEncashmentPolicy] = useState(null);

    // Loading states
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [balanceLoading, setBalanceLoading] = useState(true);

    // Filter States
    const [statusFilter, setStatusFilter] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    // Modal States
    const [showModal, setShowModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showCancelModal, setShowCancelModal] = useState(false);
    const [modalMode, setModalMode] = useState('create'); // 'create' or 'edit'
    const [selectedRequest, setSelectedRequest] = useState(null);

    // Alert States
    const [alert, setAlert] = useState({ show: false, message: '', variant: '' });

    // Form Data
    const [formData, setFormData] = useState({
        number_of_days_requested: ''
    });

    // Form Errors
    const [formErrors, setFormErrors] = useState({});

    // ✅ FETCH: Earned Leave Balance
    const fetchEarnedLeaveBalance = useCallback(async () => {
        setBalanceLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/encashment/my-earned-leave-balance/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const data = await response.json();
                setEarnedLeaveBalance(data.earned_leave_balance || 0);
            } else {
                showAlert('Failed to fetch earned leave balance', 'danger');
            }
        } catch (error) {
            console.error('Error fetching earned leave balance:', error);
            showAlert('Error fetching earned leave balance', 'danger');
        } finally {
            setBalanceLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN]);

    // ✅ FETCH: My Encashment Requests
    const fetchMyEncashments = useCallback(async () => {
        setLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/encashment/my-encashments/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const data = await response.json();
                let requests = Array.isArray(data) ? data : [];

                // Filter by ID if present in URL
                if (requestId) {
                    requests = requests.filter(req => req.id === parseInt(requestId));
                }

                setMyEncashments(requests);
            } else {
                showAlert('Failed to fetch encashment requests', 'danger');
            }
        } catch (error) {
            console.error('Error fetching encashment requests:', error);
            showAlert('Error fetching encashment requests', 'danger');
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, requestId]);

    // ✅ FETCH: Encashment Policy
    const fetchEncashmentPolicy = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/policies/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const data = await response.json();
                // Find the policy with earned leave
                const earnedLeavePolicy = data.find(policy => policy.include_earned_leave);
                setEncashmentPolicy(earnedLeavePolicy);
            }
        } catch (error) {
            console.error('Error fetching encashment policy:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    // ✅ Initial Data Fetch
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchEarnedLeaveBalance();
            fetchMyEncashments();
            fetchEncashmentPolicy();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchEarnedLeaveBalance, fetchMyEncashments, fetchEncashmentPolicy]);

    // ✅ Alert Handler
    const showAlert = (message, variant = 'success') => {
        setAlert({ show: true, message, variant });
        setTimeout(() => setAlert({ show: false, message: '', variant: '' }), 5000);
    };

    // ✅ Handle Form Change
    const handleFormChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
        // Clear error for this field
        if (formErrors[name]) {
            setFormErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    // ✅ Validate Form
    const validateForm = () => {
        const errors = {};

        if (!formData.number_of_days_requested || formData.number_of_days_requested < 1) {
            errors.number_of_days_requested = 'Number of days must be at least 1';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // ✅ Reset Form
    const resetForm = () => {
        setFormData({
            number_of_days_requested: ''
        });
        setFormErrors({});
    };

    // ✅ Handle Show Modal
    const handleShowModal = (mode, request = null) => {
        setModalMode(mode);

        if (mode === 'edit' && request) {
            setSelectedRequest(request);
            setFormData({
                number_of_days_requested: request.number_of_days_requested
            });
        } else {
            resetForm();
        }

        setShowModal(true);
    };

    // ✅ Handle Close Modal
    const handleCloseModal = () => {
        setShowModal(false);
        resetForm();
        setSelectedRequest(null);
        setModalError(''); // Clear modal error
    };

    // ✅ CREATE: Encashment Request
    const createRequest = async () => {
        if (!validateForm()) return;

        setSubmitting(true);
        setModalError(''); // Clear previous errors
        try {
            const payload = {
                number_of_days_requested: parseInt(formData.number_of_days_requested)
            };

            const response = await fetch(
                `${API_BASE_URL}/api/service_leave_management/encashment/create-request/`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(payload)
                }
            );

            const data = await response.json();

            if (response.ok) {
                showAlert('Encashment request created successfully!', 'success');
                handleCloseModal();
                fetchMyEncashments();
                fetchEarnedLeaveBalance();
            } else {
                const errorMessage = data.error || data.detail || Object.values(data).flat().join(', ') || 'Failed to create encashment request';
                setModalError(errorMessage); // Set error in modal instead
            }
        } catch (error) {
            console.error('Error creating encashment request:', error);
            setModalError('Error creating encashment request'); // Set error in modal
        } finally {
            setSubmitting(false);
        }
    };

    // ✅ UPDATE: Encashment Request
    const updateRequest = async () => {
        if (!validateForm() || !selectedRequest) return;

        setSubmitting(true);
        setModalError(''); // Clear previous errors
        try {
            const payload = {
                number_of_days_requested: parseInt(formData.number_of_days_requested)
            };

            const response = await fetch(
                `${API_BASE_URL}/api/service_leave_management/encashment/${selectedRequest.id}/update-request/`,
                {
                    method: 'PUT',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(payload)
                }
            );

            const data = await response.json();

            if (response.ok) {
                showAlert('Encashment request updated successfully!', 'success');
                handleCloseModal();
                fetchMyEncashments();
                fetchEarnedLeaveBalance();
            } else {
                const errorMessage = Object.values(data.error).flat().join(', ') || 'Failed to update encashment request';
                setModalError(errorMessage); // Set error in modal instead
            }
        } catch (error) {
            console.error('Error updating encashment request:', error);
            setModalError('Error updating encashment request'); // Set error in modal
        } finally {
            setSubmitting(false);
        }
    };

    // ✅ CANCEL: Encashment Request
    const cancelRequest = async () => {
        if (!selectedRequest) return;

        setSubmitting(true);
        setModalError(''); // Clear previous errors
        try {
            const response = await fetch(
                `${API_BASE_URL}/api/service_leave_management/encashment/${selectedRequest.id}/cancel-request/`,
                {
                    method: 'PUT',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json'
                    }
                }
            );

            const data = await response.json();

            if (response.ok) {
                showAlert('Encashment request cancelled successfully!', 'success');
                setShowCancelModal(false);
                setSelectedRequest(null);
                fetchMyEncashments();
                fetchEarnedLeaveBalance();
            } else {
                const errorMessage = data.error || 'Failed to cancel encashment request';
                setModalError(errorMessage); // Set error in modal instead
            }
        } catch (error) {
            console.error('Error cancelling encashment request:', error);
            setModalError('Error cancelling encashment request'); // Set error in modal
        } finally {
            setSubmitting(false);
        }
    };

    // ✅ VIEW: Request Details
    const viewRequest = (request) => {
        setSelectedRequest(request);
        setShowViewModal(true);
    };

    // ✅ Filter and Pagination Logic
    const filteredRequests = useMemo(() => {
        // Ensure myEncashments is an array
        if (!Array.isArray(myEncashments)) return [];
        let filtered = [...myEncashments];

        // Filter by status
        if (statusFilter) {
            filtered = filtered.filter(req => req.status === statusFilter);
        }

        // Filter by search term (days requested)
        if (searchTerm) {
            filtered = filtered.filter(req =>
                req.number_of_days_requested.toString().includes(searchTerm) ||
                req.status.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }

        // Sort by created_at (newest first)
        filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

        return filtered;
    }, [myEncashments, statusFilter, searchTerm]);

    // Pagination
    const totalPages = Math.ceil(filteredRequests.length / itemsPerPage);
    const paginatedRequests = useMemo(() => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        return filteredRequests.slice(startIndex, startIndex + itemsPerPage);
    }, [filteredRequests, currentPage, itemsPerPage]);

    // Reset to page 1 when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [statusFilter, searchTerm]);

    // ✅ Statistics
    const statistics = useMemo(() => {
        // Ensure myEncashments is an array
        if (!Array.isArray(myEncashments)) {
            return { total: 0, pending: 0, approved: 0, rejected: 0, cancelled: 0 };
        }
        return {
            total: myEncashments.length,
            pending: myEncashments.filter(req => req.status === 'Pending').length,
            approved: myEncashments.filter(req => req.status === 'Approved').length,
            rejected: myEncashments.filter(req => req.status === 'Rejected').length,
            cancelled: myEncashments.filter(req => req.status === 'Cancelled').length
        };
    }, [myEncashments]);

    // ✅ RENDER: Loading State
    if (permissionsLoading) {
        return (
            <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
                <Spinner animation="border" variant="primary" />
            </div>
        );
    }

    return (
        <PageAccessGuard featureName="employee-encashment" requiredAction="view">
            <>
                <PageTitle
                    title="My Encashment Requests"
                    subName="Leave Management"
                />

                {/* ✅ Alert */}
                {alert.show && (
                    <Alert
                        variant={alert.variant}
                        onClose={() => setAlert({ show: false, message: '', variant: '' })}
                        dismissible
                        className="mb-3"
                    >
                        <div className="d-flex align-items-center">
                            <IconifyIcon
                                icon={alert.variant === 'success' ? 'solar:check-circle-broken' : 'solar:danger-circle-broken'}
                                className="me-2 fs-20"
                            />
                            <span>{alert.message}</span>
                        </div>
                    </Alert>
                )}

                {/* ✅ Balance and Statistics Cards */}
                <Row className="mb-3">
                    {/* Earned Leave Balance Card */}
                    <Col lg={4}>
                        <Card className="card-animate">
                            <CardBody>
                                <div className="d-flex align-items-center">
                                    <div className="flex-grow-1">
                                        <p className="text-uppercase fw-medium text-muted mb-0">
                                            Earned Leave Balance
                                        </p>
                                    </div>
                                    <div className="flex-shrink-0">
                                        <div className="avatar-sm">
                                            <div className="avatar-title bg-success bg-opacity-10 text-success rounded fs-20">
                                                <IconifyIcon icon="solar:calendar-mark-broken" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="d-flex align-items-end justify-content-between mt-3">
                                    <div>
                                        {balanceLoading ? (
                                            <Spinner animation="border" size="sm" />
                                        ) : (
                                            <h4 className="fs-22 fw-semibold mb-0">
                                                <span className="counter-value">
                                                    {earnedLeaveBalance}
                                                </span> Days
                                            </h4>
                                        )}
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>

                    {/* Pending Requests Card */}
                    <Col lg={4}>
                        <Card className="card-animate">
                            <CardBody>
                                <div className="d-flex align-items-center">
                                    <div className="flex-grow-1">
                                        <p className="text-uppercase fw-medium text-muted mb-0">
                                            Pending Requests
                                        </p>
                                    </div>
                                    <div className="flex-shrink-0">
                                        <div className="avatar-sm">
                                            <div className="avatar-title bg-warning bg-opacity-10 text-warning rounded fs-20">
                                                <IconifyIcon icon="solar:clock-circle-broken" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="d-flex align-items-end justify-content-between mt-3">
                                    <div>
                                        <h4 className="fs-22 fw-semibold mb-0">
                                            <span className="counter-value">
                                                {statistics.pending}
                                            </span>
                                        </h4>
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>

                    {/* Approved Requests Card */}
                    <Col lg={4}>
                        <Card className="card-animate">
                            <CardBody>
                                <div className="d-flex align-items-center">
                                    <div className="flex-grow-1">
                                        <p className="text-uppercase fw-medium text-muted mb-0">
                                            Approved Requests
                                        </p>
                                    </div>
                                    <div className="flex-shrink-0">
                                        <div className="avatar-sm">
                                            <div className="avatar-title bg-success bg-opacity-10 text-success rounded fs-20">
                                                <IconifyIcon icon="solar:check-circle-broken" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="d-flex align-items-end justify-content-between mt-3">
                                    <div>
                                        <h4 className="fs-22 fw-semibold mb-0">
                                            <span className="counter-value">
                                                {statistics.approved}
                                            </span>
                                        </h4>
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* ✅ Filters and Actions Card */}
                <Card className="mb-3">
                    <CardBody>
                        <Row className="g-3 align-items-center">
                            {/* Search */}
                            <Col lg={4}>
                                <InputGroup>
                                    <InputGroup.Text>
                                        <IconifyIcon icon="solar:magnifer-broken" />
                                    </InputGroup.Text>
                                    <Form.Control
                                        type="text"
                                        placeholder="Search by days or status..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                </InputGroup>
                            </Col>

                            {/* Status Filter */}
                            <Col lg={3}>
                                <Form.Select
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                >
                                    <option value="">All Status</option>
                                    <option value="Pending">Pending</option>
                                    <option value="Approved">Approved</option>
                                    <option value="Rejected">Rejected</option>
                                    <option value="Cancelled">Cancelled</option>
                                </Form.Select>
                            </Col>

                            {/* Stats */}
                            <Col lg={3}>
                                <div className="d-flex align-items-center gap-2">
                                    <Badge bg="primary" className="px-3 py-2">
                                        <IconifyIcon icon="solar:document-text-broken" className="me-1" />
                                        {filteredRequests.length} Request{filteredRequests.length !== 1 ? 's' : ''}
                                    </Badge>
                                </div>
                            </Col>

                            {/* Create Button */}
                            <Col lg={2} className="text-end">
                                {uiPermissions.canCreate && (
                                    <AppButton
                                        variant="primary"
                                        onClick={() => handleShowModal('create')}
                                        className="w-100"
                                        disabled={earnedLeaveBalance === 0}
                                        title={earnedLeaveBalance === 0 ? 'No earned leave balance' : 'Create new request'}
                                    >
                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                        New Request
                                    </AppButton>
                                )}
                            </Col>
                            {requestId && (
                                <Col lg={2}>
                                    <AppButton
                                        variant="outline-primary"
                                        onClick={() => router.push('/leave-management/employee-encashment')}
                                    >
                                        <IconifyIcon icon="solar:list-bold" className="me-2" />
                                        See All Requests
                                    </AppButton>
                                </Col>
                            )}
                        </Row>
                    </CardBody>
                </Card>

                {/* ✅ Encashment Requests Table */}
                <Card>
                    <CardHeader>
                        <CardTitle className="mb-0">
                            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                            My Encashment Requests
                        </CardTitle>
                    </CardHeader>
                    <CardBody>
                        {loading ? (
                            <div className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2 text-muted">Loading your requests...</p>
                            </div>
                        ) : filteredRequests.length === 0 ? (
                            <div className="text-center py-5">
                                <div className="avatar-lg bg-light rounded-circle mx-auto mb-3 d-flex align-items-center justify-content-center">
                                    <IconifyIcon icon="solar:document-text-broken" className="fs-48 text-muted" />
                                </div>
                                <h5>No Encashment Requests Found</h5>
                                <p className="text-muted">
                                    {searchTerm || statusFilter
                                        ? 'Try adjusting your filters'
                                        : 'Create your first encashment request to get started'}
                                </p>
                                {uiPermissions.canCreate && !searchTerm && !statusFilter && earnedLeaveBalance > 0 && (
                                    <AppButton variant="primary" onClick={() => handleShowModal('create')} className="mt-2">
                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                        Create First Request
                                    </AppButton>
                                )}
                            </div>
                        ) : (
                            <>
                                <div className="table-responsive">
                                    <Table hover className="mb-0">
                                        <thead className="table-light">
                                            <tr>
                                                <th>Request ID</th>
                                                <th>Days Requested</th>
                                                <th>Status</th>
                                                <th>Created On</th>
                                                <th>Last Updated</th>
                                                <th>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {paginatedRequests.map((request) => (
                                                <tr key={request.id}>
                                                    <td>
                                                        <div className="d-flex align-items-center">
                                                            <div className="avatar-xs bg-primary bg-opacity-10 rounded-circle me-2 d-flex align-items-center justify-content-center">
                                                                <IconifyIcon icon="solar:document-text-broken" className="text-primary" />
                                                            </div>
                                                            <span className="fw-medium">#{request.id}</span>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <Badge bg="info" className="fs-14">
                                                            {request.number_of_days_requested} Day{request.number_of_days_requested !== 1 ? 's' : ''}
                                                        </Badge>
                                                    </td>
                                                    <td>
                                                        <StatusBadge status={request.status} />
                                                    </td>
                                                    <td>
                                                        <small className="text-muted">
                                                            {formatDate(request.created_at)}
                                                        </small>
                                                    </td>
                                                    <td>
                                                        <small className="text-muted">
                                                            {formatDate(request.updated_at)}
                                                        </small>
                                                    </td>
                                                    <td>
                                                        <div className="d-flex gap-1 ">
                                                            <AppButton
                                                                variant="soft-info"
                                                                onClick={() => viewRequest(request)}
                                                                title="View Details"
                                                            >
                                                                <IconifyIcon icon="solar:eye-broken" />
                                                            </AppButton>
                                                            {uiPermissions.canUpdate && request.status === 'Pending' && (
                                                                <AppButton
                                                                    variant="soft-primary"
                                                                    onClick={() => handleShowModal('edit', request)}
                                                                    title="Edit Request"
                                                                >
                                                                    <IconifyIcon icon="solar:pen-2-broken" />
                                                                </AppButton>
                                                            )}
                                                            {uiPermissions.canDelete && request.status === 'Pending' && (
                                                                <AppButton
                                                                    variant="soft-warning"
                                                                    onClick={() => {
                                                                        setSelectedRequest(request);
                                                                        setShowCancelModal(true);
                                                                    }}
                                                                    title="Cancel Request"
                                                                >
                                                                    <IconifyIcon icon="solar:close-circle-broken" />
                                                                </AppButton>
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
                                    <CardFooter>
                                        <div className="d-flex justify-content-between align-items-center">
                                            <div className="text-muted">
                                                Showing {((currentPage - 1) * itemsPerPage) + 1} to{' '}
                                                {Math.min(currentPage * itemsPerPage, filteredRequests.length)} of{' '}
                                                {filteredRequests.length} entries
                                            </div>
                                            <div className="d-flex gap-1">
                                                <AppButton
                                                    variant="light"
                                                    size="sm"
                                                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                                    disabled={currentPage === 1}
                                                >
                                                    <IconifyIcon icon="solar:alt-arrow-left-broken" />
                                                </AppButton>
                                                {[...Array(totalPages)].map((_, idx) => (
                                                    <AppButton
                                                        key={idx}
                                                        variant={currentPage === idx + 1 ? 'primary' : 'light'}
                                                        size="sm"
                                                        onClick={() => setCurrentPage(idx + 1)}
                                                    >
                                                        {idx + 1}
                                                    </AppButton>
                                                ))}
                                                <AppButton
                                                    variant="light"
                                                    size="sm"
                                                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                                    disabled={currentPage === totalPages}
                                                >
                                                    <IconifyIcon icon="solar:alt-arrow-right-broken" />
                                                </AppButton>
                                            </div>
                                        </div>
                                    </CardFooter>
                                )}
                            </>
                        )}
                    </CardBody>
                </Card>

                {/* ✅ Create/Edit Modal */}
                <Modal show={showModal} onHide={handleCloseModal} centered backdrop="static">
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon
                                icon={modalMode === 'create' ? 'solar:add-circle-broken' : 'solar:pen-2-broken'}
                                className="me-2"
                            />
                            {modalMode === 'create' ? 'Create Encashment Request' : 'Edit Encashment Request'}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {modalError && (
                            <Alert variant="danger" onClose={() => setModalError('')} dismissible className="mb-3">
                                <div className="d-flex align-items-center">
                                    <IconifyIcon icon="solar:danger-circle-broken" className="me-2 fs-20" />
                                    <span>{modalError}</span>
                                </div>
                            </Alert>
                        )}
                        <Form>
                            {/* Balance Information */}
                            <Alert variant="info" className="mb-3">
                                <div className="d-flex align-items-center">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2 fs-20" />
                                    <div>
                                        <strong>Your Earned Leave Balance: {earnedLeaveBalance} days</strong>
                                    </div>
                                </div>
                            </Alert>

                            {/* Number of Days */}
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Number of Days to Encash <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="number"
                                    name="number_of_days_requested"
                                    value={formData.number_of_days_requested}
                                    onChange={handleFormChange}
                                    isInvalid={!!formErrors.number_of_days_requested}
                                    placeholder="Enter number of days"
                                    min="1"
                                />
                                <Form.Control.Feedback type="invalid">
                                    {formErrors.number_of_days_requested}
                                </Form.Control.Feedback>
                            </Form.Group>

                            {/* Note */}
                            <Alert variant="warning" className="mb-0">
                                <div className="d-flex">
                                    <IconifyIcon icon="solar:shield-warning-broken" className="me-2 fs-20" />
                                    <small>
                                        <strong>Note:</strong> Once submitted, your request will go through the approval process.
                                        You can only edit or cancel pending requests.
                                    </small>
                                </div>
                            </Alert>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={handleCloseModal}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={modalMode === 'create' ? createRequest : updateRequest}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    {modalMode === 'create' ? 'Creating...' : 'Updating...'}
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    {modalMode === 'create' ? 'Submit Request' : 'Update Request'}
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* ✅ View Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Request Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedRequest && (
                            <div>
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Request ID</label>
                                            <p className="mb-0">
                                                <Badge bg="primary">#{selectedRequest.id}</Badge>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Status</label>
                                            <p className="mb-0">
                                                <StatusBadge status={selectedRequest.status} />
                                            </p>
                                        </div>
                                    </Col>
                                </Row>
                                <Row>
                                    <Col md={12}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Days Requested</label>
                                            <p className="mb-0">
                                                <Badge bg="info" className="fs-16">
                                                    {selectedRequest.number_of_days_requested} Day{selectedRequest.number_of_days_requested !== 1 ? 's' : ''}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                </Row>
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Created On</label>
                                            <p className="text-muted mb-0">
                                                {formatDateTime(selectedRequest.created_at)}
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Last Updated</label>
                                            <p className="text-muted mb-0">
                                                {formatDateTime(selectedRequest.updated_at)}
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                {/* Approval History */}
                                {selectedRequest.approvals && selectedRequest.approvals.length > 0 && (
                                    <Row>
                                        <Col md={12}>
                                            <ApprovalHistoryList approvals={selectedRequest.approvals} />
                                        </Col>
                                    </Row>
                                )}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowViewModal(false)}>
                            Close
                        </AppButton>
                        {uiPermissions.canUpdate && selectedRequest?.status === 'Pending' && (
                            <AppButton
                                variant="primary"
                                onClick={() => {
                                    setShowViewModal(false);
                                    handleShowModal('edit', selectedRequest);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Request
                            </AppButton>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* ✅ Cancel Confirmation Modal */}
                <Modal show={showCancelModal} onHide={() => {
                    setShowCancelModal(false);
                    setModalError(''); // Clear error
                }} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                            Confirm Cancellation
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {modalError && (
                            <Alert variant="danger" onClose={() => setModalError('')} dismissible className="mb-3">
                                <div className="d-flex align-items-center">
                                    <IconifyIcon icon="solar:danger-circle-broken" className="me-2 fs-20" />
                                    <span>{modalError}</span>
                                </div>
                            </Alert>
                        )}
                        {selectedRequest && (
                            <div>
                                <p className="mb-3">
                                    Are you sure you want to cancel this encashment request? This action cannot be undone.
                                </p>
                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="avatar-md bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:document-text-broken" className="text-danger fs-24" />
                                        </div>
                                        <div>
                                            <h6 className="mb-1">Request #{selectedRequest.id}</h6>
                                            <p className="text-muted mb-0">
                                                {selectedRequest.number_of_days_requested} day{selectedRequest.number_of_days_requested !== 1 ? 's' : ''} requested
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowCancelModal(false)}>
                            Keep Request
                        </AppButton>
                        <AppButton
                            variant="danger"
                            onClick={cancelRequest}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Cancelling...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                                    Cancel Request
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default EmployeeEncashmentPage;