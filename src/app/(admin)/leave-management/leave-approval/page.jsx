'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form,
    InputGroup, Alert, Badge, Table, Spinner, Modal
} from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import BaseURL from '@/components/BaseURL';

const LeaveApprovalsPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // ✅ PERMISSIONS: Hook for leave-approval permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('leave-approval', ['view', 'approve', 'reject']);

    // ✅ PERMISSIONS: UI permissions object
    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canApprove: hasPermission('approve'),
        canReject: hasPermission('reject'),
        canManage: hasAnyPermission(['approve', 'reject']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['approve', 'reject']),
        isSuperUser: isSuperUser
    }), [permissions, isSuperUser]);

    // State Management
    const [allApprovals, setAllApprovals] = useState([]);
    const [pendingApprovals, setPendingApprovals] = useState([]);

    // Loading states
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Filter States
    const [selectedStatus, setSelectedStatus] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [showPendingOnly, setShowPendingOnly] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal States
    const [showApprovalModal, setShowApprovalModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [selectedApproval, setSelectedApproval] = useState(null);
    const [approvalAction, setApprovalAction] = useState(''); // 'approve' or 'reject'
    const [comments, setComments] = useState('');

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Status options
    const statusOptions = [
        { value: '', label: 'All Status' },
        { value: 'pending', label: 'Pending' },
        { value: 'approved', label: 'Approved' },
        { value: 'rejected', label: 'Rejected' }
    ];

    // ✅ FIXED: API Functions - Remove filtering from API calls
    const fetchAllApprovals = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/approvals/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                // ✅ Ensure data is always an array
                setAllApprovals(Array.isArray(data) ? data : []);
            } else {
                throw new Error('Failed to fetch all approvals');
            }
        } catch (error) {
            console.error('Error fetching all approvals:', error);
            showAlert('Failed to load all approvals', 'danger');
            setAllApprovals([]); // ✅ Ensure it's always an array
        }
    };

    const fetchPendingApprovals = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/approvals/pending-approvals/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                // ✅ Ensure data is always an array
                setPendingApprovals(Array.isArray(data) ? data : []);
            } else {
                throw new Error('Failed to fetch pending approvals');
            }
        } catch (error) {
            console.error('Error fetching pending approvals:', error);
            showAlert('Failed to load pending approvals', 'danger');
            setPendingApprovals([]); // ✅ Ensure it's always an array
        }
    };

    const approveRequest = async (approvalId, approvalComments) => {
        if (!uiPermissions.canApprove) {
            showAlert('You do not have permission to approve leave requests', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/approvals/${approvalId}/approve/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ comments: approvalComments || 'Approved' })
            });

            if (response.ok) {
                showAlert('Leave request approved successfully', 'success');
                await Promise.all([fetchAllApprovals(), fetchPendingApprovals()]);
                setShowApprovalModal(false);
                setComments('');
                setSelectedApproval(null);
            } else {
                const error = await response.json();
                showAlert(`Failed to approve request: ${error.detail || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            console.error('Error approving request:', error);
            showAlert('Failed to approve leave request', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const rejectRequest = async (approvalId, approvalComments) => {
        if (!uiPermissions.canReject) {
            showAlert('You do not have permission to reject leave requests', 'warning');
            return;
        }

        if (!approvalComments?.trim()) {
            showAlert('Rejection reason is required', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/approvals/${approvalId}/reject/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ comments: approvalComments })
            });

            if (response.ok) {
                showAlert('Leave request rejected successfully', 'success');
                await Promise.all([fetchAllApprovals(), fetchPendingApprovals()]);
                setShowApprovalModal(false);
                setComments('');
                setSelectedApproval(null);
            } else {
                const error = await response.json();
                showAlert(`Failed to reject request: ${error.detail || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            console.error('Error rejecting request:', error);
            showAlert('Failed to reject leave request', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Modal Handlers
    const handleShowApprovalModal = (action, approval) => {
        if (action === 'approve' && !uiPermissions.canApprove) {
            showAlert('You do not have permission to approve leave requests', 'warning');
            return;
        }
        if (action === 'reject' && !uiPermissions.canReject) {
            showAlert('You do not have permission to reject leave requests', 'warning');
            return;
        }

        setApprovalAction(action);
        setSelectedApproval(approval);
        setComments('');
        setShowApprovalModal(true);
    };

    const handleShowDetails = async (approval) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/approvals/${approval.id}/fetch-approval/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setSelectedApproval(data);
                setShowDetailsModal(true);
            } else {
                throw new Error('Failed to fetch approval details');
            }
        } catch (error) {
            console.error('Error fetching approval details:', error);
            showAlert('Failed to load approval details', 'danger');
        }
    };

    const handleCloseApprovalModal = () => {
        setShowApprovalModal(false);
        setSelectedApproval(null);
        setApprovalAction('');
        setComments('');
    };

    const handleSubmitApproval = () => {
        if (approvalAction === 'approve') {
            approveRequest(selectedApproval.id, comments);
        } else if (approvalAction === 'reject') {
            rejectRequest(selectedApproval.id, comments);
        }
    };

    // Helper Functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    // ✅ NEW: Clear filters function
    const clearFilters = () => {
        setSearchTerm('');
        setSelectedStatus('');
        setCurrentPage(1);
    };

    const getStatusBadge = (status) => {
        const statusMap = {
            'pending': 'warning',
            'approved': 'success',
            'rejected': 'danger'
        };
        return statusMap[status?.toLowerCase()] || 'secondary';
    };

    const canUserActOnApproval = (approval) => {
        // Check if the approval has can_override flag for highest layer
        if (approval.can_override) {
            return true;
        }

        // For sequential approvals, check if it's user's turn
        return approval.status === 'pending';
    };

    // ✅ FIXED: Client-side filtering using useMemo
    const filteredApprovals = useMemo(() => {
        // Choose data source based on toggle
        const dataToFilter = showPendingOnly ? pendingApprovals : allApprovals;

        // Ensure we're working with an array
        if (!Array.isArray(dataToFilter)) {
            return [];
        }

        return dataToFilter.filter(approval => {
            const matchesSearch = searchTerm === '' ||
                approval.leave_request_details?.employee_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                approval.leave_request_details?.employee_id?.toString().includes(searchTerm) ||
                approval.leave_request_details?.leave_type?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesStatus = selectedStatus === '' || approval.status === selectedStatus;

            return matchesSearch && matchesStatus;
        });
    }, [allApprovals, pendingApprovals, searchTerm, selectedStatus, showPendingOnly]);

    // ✅ NEW: Pagination logic
    const totalPages = Math.ceil(filteredApprovals.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentApprovals = filteredApprovals.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, selectedStatus, showPendingOnly]);

    // ✅ PERMISSIONS: Modified initial data loading
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            console.log('✅ User has view permission, loading data...');
            const loadData = async () => {
                setLoading(true);
                await Promise.all([fetchAllApprovals(), fetchPendingApprovals()]);
                setLoading(false);
            };
            loadData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            console.log('❌ User does not have view permission');
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView]);

    // ✅ PERMISSIONS: Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Leave Management" title="Leave Approvals" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Checking permissions...</p>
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
                <PageTitle subName="Leave Management" title="Leave Approvals" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading leave approvals...</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="leave-approval" requiredAction="view">
            <>
                <PageTitle subName="Leave Management" title="Leave Approvals" />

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
                {/* <Row className="mb-4">
                    <Col md={3}>
                        <Card className="border-0 bg-primary text-white">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:clock-circle-broken" className="fs-24 mb-2" />
                                <h4 className="mb-1">{pendingApprovals.length}</h4>
                                <small>Pending Approvals</small>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-success text-white">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:check-circle-broken" className="fs-24 mb-2" />
                                <h4 className="mb-1">{allApprovals.filter(a => a.status === 'approved').length}</h4>
                                <small>Approved</small>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-danger text-white">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:close-circle-broken" className="fs-24 mb-2" />
                                <h4 className="mb-1">{allApprovals.filter(a => a.status === 'rejected').length}</h4>
                                <small>Rejected</small>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-info text-white">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:document-broken" className="fs-24 mb-2" />
                                <h4 className="mb-1">{allApprovals.length}</h4>
                                <small>Total Approvals</small>
                            </CardBody>
                        </Card>
                    </Col>
                </Row> */}

                {/* Main Content */}
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader className="border-bottom">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <CardTitle as={'h4'} className="mb-0">
                                        Leave Approvals Management
                                        {uiPermissions.isReadOnly && (
                                            <Badge bg="secondary" className="ms-2">Read Only</Badge>
                                        )}
                                    </CardTitle>
                                    <div className="d-flex gap-2">
                                        <Form.Check
                                            type="switch"
                                            id="show-pending-only"
                                            label="Show Pending Only"
                                            checked={showPendingOnly}
                                            onChange={(e) => setShowPendingOnly(e.target.checked)}
                                        />
                                    </div>
                                </div>

                                {/* Filters */}
                                <Row className="g-3">
                                    <Col md={6}>
                                        <Form.Group>
                                            <Form.Label className="small">Search</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search by employee name or ID..."
                                                    value={searchTerm}
                                                    onChange={(e) => setSearchTerm(e.target.value)}
                                                />
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label className="small">&nbsp;</Form.Label>
                                            <Button
                                                variant="outline-secondary"
                                                className="w-100"
                                                onClick={clearFilters}
                                                disabled={!searchTerm && !selectedStatus}
                                            >
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear
                                            </Button>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {/* Filter Summary */}
                                {(searchTerm || selectedStatus) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredApprovals.length} of {showPendingOnly ? pendingApprovals.length : allApprovals.length} approvals
                                            {searchTerm && <span className="ms-1">• Search: "{searchTerm}"</span>}
                                            {selectedStatus && <span className="ms-1">• Status: {statusOptions.find(s => s.value === selectedStatus)?.label}</span>}
                                        </small>
                                    </div>
                                )}

                                {showPendingOnly && (
                                    <div className="mt-3">
                                        <div className="bg-light rounded p-3">
                                            <h6 className="mb-2">
                                                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                                Your Pending Approvals
                                            </h6>
                                            <small className="text-muted">
                                                These are leave requests waiting for your approval. Higher layer approvers can override lower layer decisions.
                                            </small>
                                        </div>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentApprovals.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:clipboard-check-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">
                                            {showPendingOnly ? 'No Pending Approvals' : 'No Approvals Found'}
                                        </h5>
                                        <p className="text-muted mb-3">
                                            {filteredApprovals.length === 0 && (showPendingOnly ? pendingApprovals.length : allApprovals.length) > 0
                                                ? 'Try adjusting your search or filter criteria'
                                                : showPendingOnly
                                                    ? 'You have no pending leave requests to approve at this time.'
                                                    : 'No approvals found in the system.'
                                            }
                                        </p>
                                        {filteredApprovals.length === 0 && (showPendingOnly ? pendingApprovals.length : allApprovals.length) > 0 && (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        )}
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <Table className="align-middle text-nowrap table-hover mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th>#</th>
                                                    <th>Employee</th>
                                                    <th>Leave Details</th>
                                                    <th>Duration</th>
                                                    <th>Layer</th>
                                                    <th>Status</th>
                                                    <th>Request Status</th>
                                                    <th style={{ width: '180px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentApprovals.map((approval, idx) => (
                                                    <tr key={approval.id}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center">
                                                                <div className="avatar-sm bg-light rounded-circle d-flex align-items-center justify-content-center me-2">
                                                                    <IconifyIcon icon="solar:user-broken" className="text-muted" />
                                                                </div>
                                                                <div>
                                                                    <div className="fw-medium">
                                                                        {approval.leave_request_details?.employee_name}
                                                                    </div>
                                                                    <small className="text-muted">
                                                                        ID: {approval.leave_request_details?.employee_id}
                                                                    </small>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div>
                                                                <Badge bg="info" className="mb-1">
                                                                    {approval.leave_request_details?.leave_type}
                                                                </Badge>
                                                                <div className="small text-muted">
                                                                    Request #{approval.leave_request_details?.id}
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="small">
                                                                <div>
                                                                    {new Date(approval.leave_request_details?.start_date).toLocaleDateString()}
                                                                </div>
                                                                <div className="text-muted">
                                                                    to {new Date(approval.leave_request_details?.end_date).toLocaleDateString()}
                                                                </div>
                                                                <Badge bg="secondary" className="mt-1">
                                                                    {approval.leave_request_details?.days} days
                                                                </Badge>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="text-center">
                                                                <Badge bg="primary">
                                                                    Layer {approval.signatory_layer}
                                                                </Badge>
                                                                {approval.can_override && (
                                                                    <div className="mt-1">
                                                                        <Badge bg="warning" className="small">
                                                                            Can Override
                                                                        </Badge>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <Badge bg={getStatusBadge(approval.status)}>
                                                                {approval.status}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <Badge bg={getStatusBadge(approval.leave_request_details?.status)}>
                                                                {approval.leave_request_details?.status}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <Button
                                                                    variant="outline-info"
                                                                    size="sm"
                                                                    onClick={() => handleShowDetails(approval)}
                                                                    title="View Details"
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" />
                                                                </Button>
                                                                {uiPermissions.canApprove &&
                                                                    approval.status === 'pending' &&
                                                                    canUserActOnApproval(approval) && (
                                                                        <Button
                                                                            variant="outline-success"
                                                                            size="sm"
                                                                            onClick={() => handleShowApprovalModal('approve', approval)}
                                                                            disabled={submitting}
                                                                            title="Approve Request"
                                                                        >
                                                                            <IconifyIcon icon="solar:check-circle-broken" />
                                                                        </Button>
                                                                    )}
                                                                {uiPermissions.canReject &&
                                                                    approval.status === 'pending' &&
                                                                    canUserActOnApproval(approval) && (
                                                                        <Button
                                                                            variant="outline-danger"
                                                                            size="sm"
                                                                            onClick={() => handleShowApprovalModal('reject', approval)}
                                                                            disabled={submitting}
                                                                            title="Reject Request"
                                                                        >
                                                                            <IconifyIcon icon="solar:close-circle-broken" />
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

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <CardFooter>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <div className="text-muted">
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredApprovals.length)} of {filteredApprovals.length} approvals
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

                {/* Approval Action Modal */}
                <Modal show={showApprovalModal} onHide={handleCloseApprovalModal} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon
                                icon={approvalAction === 'approve' ? 'solar:check-circle-broken' : 'solar:close-circle-broken'}
                                className="me-2"
                            />
                            {approvalAction === 'approve' ? 'Approve Leave Request' : 'Reject Leave Request'}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedApproval && (
                            <div>
                                <div className="mb-3">
                                    <h6>Leave Request Details</h6>
                                    <div className="bg-light p-3 rounded">
                                        <div><strong>Employee:</strong> {selectedApproval.leave_request_details?.employee_name}</div>
                                        <div><strong>Leave Type:</strong> {selectedApproval.leave_request_details?.leave_type}</div>
                                        <div><strong>Duration:</strong> {selectedApproval.leave_request_details?.days} days</div>
                                        <div><strong>Period:</strong> {new Date(selectedApproval.leave_request_details?.start_date).toLocaleDateString()} to {new Date(selectedApproval.leave_request_details?.end_date).toLocaleDateString()}</div>
                                    </div>
                                </div>

                                <Form.Group className="mb-3">
                                    <Form.Label>
                                        {approvalAction === 'approve' ? 'Comments (Optional)' : 'Rejection Reason'}
                                        {approvalAction === 'reject' && <span className="text-danger">*</span>}
                                    </Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={4}
                                        value={comments}
                                        onChange={(e) => setComments(e.target.value)}
                                        placeholder={approvalAction === 'approve' ?
                                            'Enter any comments for approval...' :
                                            'Please provide a reason for rejection...'
                                        }
                                        disabled={submitting}
                                    />
                                </Form.Group>

                                {selectedApproval.can_override && (
                                    <Alert variant="warning" className="mb-3">
                                        <IconifyIcon icon="solar:shield-warning-broken" className="me-2" />
                                        <strong>Override Authority:</strong> As a higher layer approver, your decision will override any pending lower layer approvals.
                                    </Alert>
                                )}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleCloseApprovalModal} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button
                            variant={approvalAction === 'approve' ? 'success' : 'danger'}
                            onClick={handleSubmitApproval}
                            disabled={submitting || (approvalAction === 'reject' && !comments.trim())}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    {approvalAction === 'approve' ? 'Approving...' : 'Rejecting...'}
                                </>
                            ) : (
                                <>
                                    <IconifyIcon
                                        icon={approvalAction === 'approve' ? 'solar:check-circle-broken' : 'solar:close-circle-broken'}
                                        className="me-1"
                                    />
                                    {approvalAction === 'approve' ? 'Approve Request' : 'Reject Request'}
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Approval Details Modal */}
                <Modal show={showDetailsModal} onHide={() => setShowDetailsModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                            Approval Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedApproval && (
                            <div>
                                <Row>
                                    <Col md={6}>
                                        <h6>Employee Information</h6>
                                        <div className="mb-3">
                                            <strong>Name:</strong> {selectedApproval.leave_request_details?.employee_name}<br />
                                            <strong>ID:</strong> {selectedApproval.leave_request_details?.employee_id}<br />
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <h6>Approval Information</h6>
                                        <div className="mb-3">
                                            <strong>Layer:</strong> {selectedApproval.signatory_layer}<br />
                                            <strong>Status:</strong> <Badge bg={getStatusBadge(selectedApproval.status)}>{selectedApproval.status}</Badge><br />
                                            {selectedApproval.can_override && (
                                                <div className="mt-2">
                                                    <Badge bg="warning">Override Authority</Badge>
                                                </div>
                                            )}
                                        </div>
                                    </Col>
                                </Row>

                                <div className="mb-3">
                                    <h6>Leave Request Details</h6>
                                    <div className="bg-light p-3 rounded">
                                        <div><strong>Leave Type:</strong> {selectedApproval.leave_request_details?.leave_type}</div>
                                        <div><strong>Duration:</strong> {selectedApproval.leave_request_details?.days} days</div>
                                        <div><strong>Start Date:</strong> {new Date(selectedApproval.leave_request_details?.start_date).toLocaleDateString()}</div>
                                        <div><strong>End Date:</strong> {new Date(selectedApproval.leave_request_details?.end_date).toLocaleDateString()}</div>
                                        <div><strong>Status:</strong> <Badge bg={getStatusBadge(selectedApproval.leave_request_details?.status)}>{selectedApproval.leave_request_details?.status}</Badge></div>
                                    </div>
                                </div>

                                {selectedApproval.comments && (
                                    <div className="mb-3">
                                        <h6>Comments</h6>
                                        <p className="bg-light p-3 rounded">{selectedApproval.comments}</p>
                                    </div>
                                )}

                                {selectedApproval.all_layer_statuses && selectedApproval.all_layer_statuses.length > 0 && (
                                    <div>
                                        <h6>All Layer Status</h6>
                                        <div className="table-responsive">
                                            <Table size="sm">
                                                <thead>
                                                    <tr>
                                                        <th>Layer</th>
                                                        <th>Approver</th>
                                                        <th>Department</th>
                                                        <th>Status</th>
                                                        <th>Comments</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {selectedApproval.all_layer_statuses.map((layer, idx) => (
                                                        <tr key={idx}>
                                                            <td>Layer {layer.layer}</td>
                                                            <td>{layer.signatory_name || 'Not Assigned'}</td>
                                                            <td>{layer.department || 'Not Assigned'}</td>
                                                            <td>
                                                                <Badge bg={getStatusBadge(layer.status)}>
                                                                    {layer.status}
                                                                </Badge>
                                                            </td>
                                                            <td>
                                                                <small>{layer.comments || '-'}</small>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </Table>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowDetailsModal(false)}>
                            Close
                        </Button>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default LeaveApprovalsPage;