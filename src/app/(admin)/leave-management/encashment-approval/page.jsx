'use client';

import PageTitle from '@/components/ui/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, InputGroup, Alert, Badge, Table, Spinner, Modal } from 'react-bootstrap'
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
        'Rejected': { bg: 'danger', icon: 'solar:close-circle-broken' }
    };

    const config = statusConfig[status] || { bg: 'secondary', icon: 'solar:question-circle-broken' };

    return (
        <Badge bg={config.bg} className="align-items-center">
            <IconifyIcon icon={config.icon} className="me-1" />
            {status}
        </Badge>
    );
};

// ✅ Request Status Badge Component
const RequestStatusBadge = ({ status }) => {
    const statusConfig = {
        'Pending': { bg: 'warning', icon: 'solar:clock-circle-broken' },
        'Approved': { bg: 'success', icon: 'solar:check-circle-broken' },
        'Rejected': { bg: 'danger', icon: 'solar:close-circle-broken' },
        'Cancelled': { bg: 'secondary', icon: 'solar:forbidden-circle-broken' }
    };

    const config = statusConfig[status] || { bg: 'secondary', icon: 'solar:question-circle-broken' };

    return (
        <Badge bg={config.bg} className="align-items-center">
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

                    {approval.comments && Object.keys(approval.comments).length > 0 && (
                        <div className="bg-light p-2 rounded">
                            <small className="text-muted">Comments:</small>
                            <div className="mt-1">
                                {approval.comments}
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

const EncashmentApprovalPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // ✅ PERMISSIONS: Hook for encashment-approval permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('encashment-approval', ['view', 'approve', 'reject', 'override']);

    // ✅ PERMISSIONS: UI permissions object
    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canApprove: hasPermission('approve'),
        canReject: hasPermission('reject'),
        canOverride: hasPermission('override'),
        canManage: hasAnyPermission(['approve', 'reject']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['approve', 'reject', 'override']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    const searchParams = useSearchParams();
    const router = useRouter();
    const requestId = searchParams.get('id');

    // State Management
    const [signatoryRequests, setSignatoryRequests] = useState([]);
    const [canOverride, setCanOverride] = useState(false);

    // Loading states
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [checkingPermission, setCheckingPermission] = useState(false);

    // Filter States
    const [statusFilter, setStatusFilter] = useState(''); // Default to Pending
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    // Modal States
    const [showViewModal, setShowViewModal] = useState(false);
    const [showApproveModal, setShowApproveModal] = useState(false);
    const [showRejectModal, setShowRejectModal] = useState(false);
    const [showOverrideModal, setShowOverrideModal] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState(null);

    // Form Data
    const [comments, setComments] = useState('');

    // Alert States
    const [alert, setAlert] = useState({ show: false, message: '', variant: '' });

    // ✅ FETCH: Signatory Requests
    const fetchSignatoryRequests = useCallback(async () => {
        setLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/encashment-approve/fetch-signatory-requests/`, {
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

                setSignatoryRequests(requests);
            } else {
                showAlert('Failed to fetch approval requests', 'danger');
                setSignatoryRequests([]);
            }
        } catch (error) {
            console.error('Error fetching signatory requests:', error);
            showAlert('Error fetching approval requests', 'danger');
            setSignatoryRequests([]);
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, requestId]);

    // ✅ FETCH: Can Override
    const fetchCanOverride = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/encashment-approve/fetch-can-override/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const data = await response.json();
                setCanOverride(data.can_override === 'true');
            }
        } catch (error) {
            console.error('Error checking override permission:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    // ✅ CHECK: Can Approve or Reject
    const checkCanApproveOrReject = async (requestId) => {
        setCheckingPermission(true);
        try {
            const response = await fetch(
                `${API_BASE_URL}/api/service_leave_management/encashment-approve/${requestId}/can-approve-or-reject/`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json'
                    }
                }
            );

            if (response.ok) {
                const data = await response.json();
                return data.success === 'true';
            }
            return false;
        } catch (error) {
            console.error('Error checking approval permission:', error);
            return false;
        } finally {
            setCheckingPermission(false);
        }
    };

    // ✅ Initial Data Fetch
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchSignatoryRequests();
            if (uiPermissions.canOverride) {
                fetchCanOverride();
            }
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, uiPermissions.canOverride, fetchSignatoryRequests, fetchCanOverride]);

    // ✅ Alert Handler
    const showAlert = (message, variant = 'success') => {
        setAlert({ show: true, message, variant });
        setTimeout(() => setAlert({ show: false, message: '', variant: '' }), 5000);
    };

    // ✅ APPROVE: Request
    const approveRequest = async () => {
        if (!selectedRequest) return;

        // Check permission first
        const canApprove = await checkCanApproveOrReject(selectedRequest.id);
        if (!canApprove) {
            showAlert('You do not have permission to approve this request', 'danger');
            setShowApproveModal(false);
            return;
        }

        setSubmitting(true);
        try {
            const payload = comments ? { comments } : {};

            const response = await fetch(
                `${API_BASE_URL}/api/service_leave_management/encashment-approve/${selectedRequest.id}/approve/`,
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
                showAlert('Request approved successfully!', 'success');
                setShowApproveModal(false);
                setSelectedRequest(null);
                setComments('');
                fetchSignatoryRequests();
            } else {
                const errorMessage = data.error || 'Failed to approve request';
                showAlert(errorMessage, 'danger');
            }
        } catch (error) {
            console.error('Error approving request:', error);
            showAlert('Error approving request', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // ✅ REJECT: Request
    const rejectRequest = async () => {
        if (!selectedRequest) return;

        if (!comments.trim()) {
            showAlert('Please provide a reason for rejection', 'warning');
            return;
        }

        // Check permission first
        const canReject = await checkCanApproveOrReject(selectedRequest.id);
        if (!canReject) {
            showAlert('You do not have permission to reject this request', 'danger');
            setShowRejectModal(false);
            return;
        }

        setSubmitting(true);
        try {
            const payload = { comments };

            const response = await fetch(
                `${API_BASE_URL}/api/service_leave_management/encashment-approve/${selectedRequest.id}/reject/`,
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
                showAlert('Request rejected successfully!', 'success');
                setShowRejectModal(false);
                setSelectedRequest(null);
                setComments('');
                fetchSignatoryRequests();
            } else {
                const errorMessage = data.error || 'Failed to reject request';
                showAlert(errorMessage, 'danger');
            }
        } catch (error) {
            console.error('Error rejecting request:', error);
            showAlert('Error rejecting request', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // ✅ OVERRIDE: Request
    const overrideRequest = async (overrideStatus) => {
        if (!selectedRequest) return;

        // Validate comments for rejection
        if (overrideStatus === 'Rejected' && !comments.trim()) {
            showAlert('Please provide a reason for rejection', 'warning');
            return;
        }

        setSubmitting(true);
        try {
            const payload = {
                status: overrideStatus
            };

            // Add comments if provided
            if (comments.trim()) {
                payload.comments = comments;
            }

            const response = await fetch(
                `${API_BASE_URL}/api/service_leave_management/encashment-approve/${selectedRequest.id}/override/`,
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
                const action = overrideStatus === 'Approved' ? 'approved' : 'rejected';
                showAlert(`Request overridden and ${action} successfully!`, 'success');
                setShowOverrideModal(false);
                setSelectedRequest(null);
                setComments('');
                fetchSignatoryRequests();
            } else {
                const errorMessage = data.error || 'Failed to override request';
                showAlert(errorMessage, 'danger');
            }
        } catch (error) {
            console.error('Error overriding request:', error);
            showAlert('Error overriding request', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // ✅ VIEW: Request Details
    const viewRequest = (request) => {
        setSelectedRequest(request);
        setShowViewModal(true);
    };

    // ✅ Handle Show Approve Modal
    const handleShowApproveModal = (request) => {
        setSelectedRequest(request);
        setComments('');
        setShowApproveModal(true);
    };

    // ✅ Handle Show Reject Modal
    const handleShowRejectModal = (request) => {
        setSelectedRequest(request);
        setComments('');
        setShowRejectModal(true);
    };

    // ✅ Handle Show Override Modal
    const handleShowOverrideModal = (request) => {
        setSelectedRequest(request);
        setComments('');
        setShowOverrideModal(true);
    };

    // ✅ Filter and Pagination Logic
    const filteredRequests = useMemo(() => {
        if (!Array.isArray(signatoryRequests)) return [];
        let filtered = [...signatoryRequests];

        // Filter by status
        if (statusFilter) {
            filtered = filtered.filter(req => req.status === statusFilter);
        }

        // Filter by search term
        if (searchTerm) {
            filtered = filtered.filter(req => {
                const employeeName = req.encashment_request_details.employee_full_name?.toLowerCase() || '';
                const employeeId = req.encashment_request_details.employee_id?.toLowerCase() || '';
                const requestId = req.id?.toString() || '';
                const days = req.encashment_request_details?.number_of_days_requested?.toString() || '';

                return employeeName.includes(searchTerm.toLowerCase()) ||
                    employeeId.includes(searchTerm.toLowerCase()) ||
                    requestId.includes(searchTerm) ||
                    days.includes(searchTerm);
            });
        }

        // Sort by created_at (newest first)
        filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

        return filtered;
    }, [signatoryRequests, statusFilter, searchTerm]);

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
        if (!Array.isArray(signatoryRequests)) {
            return { total: 0, pending: 0, approved: 0, rejected: 0 };
        }
        return {
            total: signatoryRequests.length,
            pending: signatoryRequests.filter(req => req.status === 'Pending').length,
            approved: signatoryRequests.filter(req => req.status === 'Approved').length,
            rejected: signatoryRequests.filter(req => req.status === 'Rejected').length
        };
    }, [signatoryRequests]);

    // ✅ RENDER: Loading State
    if (permissionsLoading) {
        return (
            <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
                <Spinner animation="border" variant="primary" />
            </div>
        );
    }

    return (
        <PageAccessGuard featureName="encashment-approval" requiredAction="view">
            <>
                <PageTitle
                    title="Encashment Approvals"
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

                {/* ✅ Statistics Cards */}
                <Row className="mb-3">
                    {/* Total Requests Card */}
                    <Col lg={3}>
                        <Card className="card-animate">
                            <CardBody>
                                <div className="d-flex align-items-center">
                                    <div className="flex-grow-1">
                                        <p className="text-uppercase fw-medium text-muted mb-0">
                                            Total Requests
                                        </p>
                                    </div>
                                    <div className="flex-shrink-0">
                                        <div className="avatar-sm">
                                            <div className="avatar-title bg-primary bg-opacity-10 text-primary rounded fs-20">
                                                <IconifyIcon icon="solar:document-text-broken" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="d-flex align-items-end justify-content-between mt-3">
                                    <div>
                                        <h4 className="fs-22 fw-semibold mb-0">
                                            <span className="counter-value">{statistics.total}</span>
                                        </h4>
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>

                    {/* Pending Approvals Card */}
                    <Col lg={3}>
                        <Card className="card-animate">
                            <CardBody>
                                <div className="d-flex align-items-center">
                                    <div className="flex-grow-1">
                                        <p className="text-uppercase fw-medium text-muted mb-0">
                                            Pending Approvals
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
                                            <span className="counter-value">{statistics.pending}</span>
                                        </h4>
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>

                    {/* Approved Card */}
                    <Col lg={3}>
                        <Card className="card-animate">
                            <CardBody>
                                <div className="d-flex align-items-center">
                                    <div className="flex-grow-1">
                                        <p className="text-uppercase fw-medium text-muted mb-0">
                                            Approved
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
                                            <span className="counter-value">{statistics.approved}</span>
                                        </h4>
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>

                    {/* Rejected Card */}
                    <Col lg={3}>
                        <Card className="card-animate">
                            <CardBody>
                                <div className="d-flex align-items-center">
                                    <div className="flex-grow-1">
                                        <p className="text-uppercase fw-medium text-muted mb-0">
                                            Rejected
                                        </p>
                                    </div>
                                    <div className="flex-shrink-0">
                                        <div className="avatar-sm">
                                            <div className="avatar-title bg-danger bg-opacity-10 text-danger rounded fs-20">
                                                <IconifyIcon icon="solar:close-circle-broken" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="d-flex align-items-end justify-content-between mt-3">
                                    <div>
                                        <h4 className="fs-22 fw-semibold mb-0">
                                            <span className="counter-value">{statistics.rejected}</span>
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
                                        placeholder="Search by employee, ID, or days..."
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
                                </Form.Select>
                            </Col>

                            {/* Stats */}
                            <Col lg={3}>
                                <div className="d-flex align-items-center gap-2">
                                    <Badge bg="primary" className="px-3 py-2">
                                        <IconifyIcon icon="solar:document-text-broken" className="me-1" />
                                        {filteredRequests.length} Request{filteredRequests.length !== 1 ? 's' : ''}
                                    </Badge>
                                    {canOverride && (
                                        <Badge bg="danger" className="px-3 py-2">
                                            <IconifyIcon icon="solar:shield-warning-broken" className="me-1" />
                                            Override Access
                                        </Badge>
                                    )}
                                </div>
                            </Col>

                            {/* See All Requests Button - Show only when ID is in URL */}
                            {requestId && (
                                <Col lg={3}>
                                    <AppButton
                                        variant="outline-primary"
                                        onClick={() => router.push('/leave-management/encashment-approval')}
                                    >
                                        <IconifyIcon icon="solar:list-bold" className="me-2" />
                                        See All Requests
                                    </AppButton>
                                </Col>
                            )}
                        </Row>
                    </CardBody>
                </Card>

                {/* ✅ Approval Requests Table */}
                <Card>
                    <CardHeader>
                        <CardTitle className="mb-0">
                            <IconifyIcon icon="solar:clipboard-check-broken" className="me-2" />
                            Approval Queue
                        </CardTitle>
                    </CardHeader>
                    <CardBody>
                        {loading ? (
                            <div className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2 text-muted">Loading approval requests...</p>
                            </div>
                        ) : filteredRequests.length === 0 ? (
                            <div className="text-center py-5">
                                <div className="avatar-lg bg-light rounded-circle mx-auto mb-3 d-flex align-items-center justify-content-center">
                                    <IconifyIcon icon="solar:clipboard-check-broken" className="fs-48 text-muted" />
                                </div>
                                <h5>No Approval Requests Found</h5>
                                <p className="text-muted">
                                    {searchTerm || statusFilter
                                        ? 'Try adjusting your filters'
                                        : 'You have no pending requests to review at this time'}
                                </p>
                            </div>
                        ) : (
                            <>
                                <div className="table-responsive">
                                    <Table hover className="mb-0">
                                        <thead className="table-light">
                                            <tr>
                                                <th>Request ID</th>
                                                <th>Employee</th>
                                                <th>Days Requested</th>
                                                <th>Layer</th>
                                                <th>Status</th>
                                                <th>Request Status</th>
                                                <th>Created On</th>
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
                                                        <div className="d-flex align-items-center">
                                                            <div className="avatar-xs bg-info bg-opacity-10 rounded-circle me-2 d-flex align-items-center justify-content-center">
                                                                <IconifyIcon icon="solar:user-broken" className="text-info" />
                                                            </div>
                                                            <div>
                                                                <div className="fw-medium">{request.encashment_request_details?.employee_full_name}</div>
                                                                <small className="text-muted">ID: {request.encashment_request_details?.employee_id}</small>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <Badge bg="info" className="fs-14">
                                                            {request.encashment_request_details?.number_of_days_requested} Day{request.encashment_request_details?.number_of_days_requested !== 1 ? 's' : ''}
                                                        </Badge>
                                                    </td>
                                                    <td>
                                                        <Badge bg="secondary">
                                                            Layer {request.signatory_layer_number}
                                                        </Badge>
                                                    </td>
                                                    <td>
                                                        <StatusBadge status={request.status} />
                                                    </td>
                                                    <td>
                                                        <RequestStatusBadge status={request.status_display} />
                                                    </td>
                                                    <td>
                                                        <small className="text-muted">
                                                            {formatDate(request.created_at)}
                                                        </small>
                                                    </td>
                                                    <td>
                                                        <div className="d-flex gap-1">
                                                            <AppButton
                                                                variant="soft-info"
                                                                onClick={() => viewRequest(request)}
                                                                title="View Details"
                                                            >
                                                                <IconifyIcon icon="solar:eye-broken" />
                                                            </AppButton>
                                                            {uiPermissions.canApprove && request.status === 'Pending' && (
                                                                <AppButton
                                                                    variant="soft-success"
                                                                    onClick={() => handleShowApproveModal(request)}
                                                                    title="Approve Request"
                                                                    disabled={selectedRequest?.status_display === 'Cancelled'}
                                                                >
                                                                    <IconifyIcon icon="solar:check-circle-broken" />
                                                                </AppButton>
                                                            )}
                                                            {uiPermissions.canReject && request.status === 'Pending' && (
                                                                <AppButton
                                                                    variant="soft-danger"
                                                                    onClick={() => handleShowRejectModal(request)}
                                                                    title="Reject Request"
                                                                    disabled={selectedRequest?.status_display === 'Cancelled'}
                                                                >
                                                                    <IconifyIcon icon="solar:close-circle-broken" />
                                                                </AppButton>
                                                            )}
                                                            {uiPermissions.canOverride && canOverride && request.status === 'Pending' && (
                                                                <AppButton
                                                                    variant="soft-warning"
                                                                    onClick={() => handleShowOverrideModal(request)}
                                                                    title="Override & Approve"
                                                                    disabled={selectedRequest?.status_display === 'Cancelled'}
                                                                >
                                                                    <IconifyIcon icon="solar:shield-warning-broken" />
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
                                            <label className="form-label fw-semibold">Overall Status</label>
                                            <p className="mb-0">
                                                <RequestStatusBadge status={selectedRequest.status_display} />
                                            </p>
                                        </div>
                                    </Col>
                                </Row>
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Employee</label>
                                            <p className="text-muted mb-0">
                                                {selectedRequest.encashment_request_details?.employee_full_name}
                                                <br />
                                                <small>ID: {selectedRequest.encashment_request_details?.employee_id}</small>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Days Requested</label>
                                            <p className="mb-0">
                                                <Badge bg="info" className="fs-16">
                                                    {selectedRequest.encashment_request_details?.number_of_days_requested} Day{selectedRequest.encashment_request_details?.number_of_days_requested !== 1 ? 's' : ''}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                </Row>
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Current Layer</label>
                                            <p className="mb-0">
                                                <Badge bg="secondary">Layer {selectedRequest.signatory_layer_number}</Badge>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Layer Status</label>
                                            <p className="mb-0">
                                                <StatusBadge status={selectedRequest.status} />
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

                                <ApprovalHistoryList approvals={selectedRequest?.approvals} />

                                {/* Approval History */}
                                {/* {selectedRequest.approval_layers && selectedRequest.approval_layers.length > 0 && (
                                    <Row>
                                        <Col md={12}>
                                            <div className="mb-3">
                                                <label className="form-label fw-semibold">Approval History</label>
                                                <div className="d-flex flex-column gap-2">
                                                    {selectedRequest.approval_layers.map((layer, index) => (
                                                        <div key={index} className="d-flex align-items-center justify-content-between p-3 border rounded">
                                                            <div className="d-flex align-items-center gap-3">
                                                                <Badge bg="secondary">Layer {layer.signatory_layer_number}</Badge>
                                                                <div>
                                                                    <div className="fw-medium">
                                                                        {layer.signatory_details?.map(s => s.name).join(', ')}
                                                                    </div>
                                                                    {layer.action_by && (
                                                                        <small className="text-muted">
                                                                            Action by: {layer.action_by}
                                                                        </small>
                                                                    )}
                                                                    {layer.comments && (
                                                                        <div className="mt-1">
                                                                            <small className="text-muted">
                                                                                <strong>Comments:</strong> {layer.comments}
                                                                            </small>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                            <StatusBadge status={layer.status} />
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </Col>
                                    </Row>
                                )} */}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowViewModal(false)}>
                            Close
                        </AppButton>
                        {uiPermissions.canApprove && selectedRequest?.status === 'Pending' && (
                            <AppButton
                                variant="success"
                                onClick={() => {
                                    setShowViewModal(false);
                                    handleShowApproveModal(selectedRequest);
                                }}
                                disabled={selectedRequest?.status_display === 'Cancelled'}
                            >
                                <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                Approve
                            </AppButton>
                        )}
                        {uiPermissions.canReject && selectedRequest?.status === 'Pending' && (
                            <AppButton
                                variant="danger"
                                onClick={() => {
                                    setShowViewModal(false);
                                    handleShowRejectModal(selectedRequest);
                                }}
                                disabled={selectedRequest?.status_display === 'Cancelled'}
                            >
                                <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                                Reject
                            </AppButton>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* ✅ Approve Confirmation Modal */}
                <Modal show={showApproveModal} onHide={() => setShowApproveModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-success">
                            <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                            Confirm Approval
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedRequest && (
                            <div>
                                <p className="mb-3">
                                    Are you sure you want to approve this encashment request?
                                </p>
                                <div className="bg-light p-3 rounded mb-3">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="avatar-md bg-success bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:document-text-broken" className="text-success fs-24" />
                                        </div>
                                        <div>
                                            <h6 className="mb-1">Request #{selectedRequest.id}</h6>
                                            <p className="text-muted mb-0">
                                                Employee: {selectedRequest.encashment_request_details?.employee_full_name} ({selectedRequest.encashment_request_details?.employee_id})
                                            </p>
                                            <p className="text-muted mb-0">
                                                Days: {selectedRequest.encashment_request_details?.number_of_days_requested}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <ApprovalHistoryList approvals={selectedRequest?.approvals} />

                                <Form.Group>
                                    <Form.Label>Comments (Optional)</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={3}
                                        value={comments}
                                        onChange={(e) => setComments(e.target.value)}
                                        placeholder="Add any comments about this approval..."
                                    />
                                </Form.Group>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowApproveModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="success"
                            onClick={approveRequest}
                            disabled={submitting || checkingPermission || selectedRequest?.status_display === 'Cancelled'}
                        >
                            {submitting || checkingPermission ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    {checkingPermission ? 'Checking...' : 'Approving...'}
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Approve Request
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* ✅ Reject Confirmation Modal */}
                <Modal show={showRejectModal} onHide={() => setShowRejectModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="solar:close-circle-broken" className="me-2" />
                            Confirm Rejection
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedRequest && (
                            <div>
                                <p className="mb-3">
                                    Are you sure you want to reject this encashment request?
                                </p>
                                <div className="bg-light p-3 rounded mb-3">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="avatar-md bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:document-text-broken" className="text-danger fs-24" />
                                        </div>
                                        <div>
                                            <h6 className="mb-1">Request #{selectedRequest.id}</h6>
                                            <p className="text-muted mb-0">
                                                Employee: {selectedRequest.encashment_request_details?.employee_full_name} ({selectedRequest.encashment_request_details?.employee_id})
                                            </p>
                                            <p className="text-muted mb-0">
                                                Days: {selectedRequest.encashment_request_details?.number_of_days_requested}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <ApprovalHistoryList approvals={selectedRequest?.approvals} />

                                <Form.Group>
                                    <Form.Label>
                                        Reason for Rejection <span className="text-danger">*</span>
                                    </Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={3}
                                        value={comments}
                                        onChange={(e) => setComments(e.target.value)}
                                        placeholder="Please provide a reason for rejection..."
                                        required
                                    />
                                    <Form.Text className="text-muted">
                                        A reason is required for rejecting requests
                                    </Form.Text>
                                </Form.Group>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowRejectModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="danger"
                            onClick={rejectRequest}
                            disabled={submitting || checkingPermission || !comments.trim() || selectedRequest?.status_display === 'Cancelled'}
                        >
                            {submitting || checkingPermission ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    {checkingPermission ? 'Checking...' : 'Rejecting...'}
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                                    Reject Request
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* ✅ Override Confirmation Modal */}
                <Modal show={showOverrideModal} onHide={() => setShowOverrideModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-warning">
                            <IconifyIcon icon="solar:shield-warning-broken" className="me-2" />
                            Override & Approve
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedRequest && (
                            <div>
                                <Alert variant="warning" className="mb-3">
                                    <div className="d-flex">
                                        <IconifyIcon icon="solar:shield-warning-broken" className="me-2 fs-20" />
                                        <div>
                                            <strong>Override Action</strong>
                                            <p className="mb-0 small">
                                                This will either approve or reject the request immediately, bypassing any remaining approval layers.
                                                Use this feature responsibly.
                                            </p>
                                        </div>
                                    </div>
                                </Alert>

                                <div className="bg-light p-3 rounded mb-3">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="avatar-md bg-warning bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:document-text-broken" className="text-warning fs-24" />
                                        </div>
                                        <div>
                                            <h6 className="mb-1">Request #{selectedRequest.id}</h6>
                                            <p className="text-muted mb-0">
                                                Employee: {selectedRequest.encashment_request_details?.employee_full_name} ({selectedRequest.encashment_request_details?.employee_id})
                                            </p>
                                            <p className="text-muted mb-0">
                                                Days: {selectedRequest.encashment_request_details?.number_of_days_requested}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <ApprovalHistoryList approvals={selectedRequest?.approvals} />

                                <Form.Group>
                                    <Form.Label>
                                        Override Reason <span className="text-danger">*</span> (Required for rejection)
                                    </Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={3}
                                        value={comments}
                                        onChange={(e) => setComments(e.target.value)}
                                        placeholder="Provide reason for override action..."
                                    />
                                    <Form.Text className="text-muted">
                                        Comments are optional for approval but required for rejection
                                    </Form.Text>
                                </Form.Group>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowOverrideModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="danger"
                            onClick={() => overrideRequest('Rejected')}
                            disabled={submitting || !comments.trim() || selectedRequest?.status_display === 'Cancelled'}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Processing...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                                    Override & Reject
                                </>
                            )}
                        </AppButton>
                        <AppButton
                            variant="success"
                            onClick={() => overrideRequest('Approved')}
                            disabled={submitting || selectedRequest?.status_display === 'Cancelled'}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Processing...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Override & Approve
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default EncashmentApprovalPage;