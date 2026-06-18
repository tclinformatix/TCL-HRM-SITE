'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, InputGroup, Alert, Badge, Table, Spinner, Modal } from 'react-bootstrap'
import AppButton from '@/components/AppButton';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import { useRouter, useSearchParams } from 'next/navigation';
import PageAccessGuard from '@/components/PageAccessGuard';
import BaseURL from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const InvestmentApprovalPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');
    // Permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('investment-approval', ['view', 'approve', 'reject']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canApprove: hasPermission('approve'),
        canReject: hasPermission('reject'),
        canManage: hasAnyPermission(['approve', 'reject']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['approve', 'reject']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // State Management
    const [allApprovals, setAllApprovals] = useState([]);
    const [selectedApprovalData, setSelectedApprovalData] = useState([]);

    // Loading states
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Filter States
    const [selectedStatus, setSelectedStatus] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal States
    const [showApprovalModal, setShowApprovalModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [selectedApproval, setSelectedApproval] = useState(null);
    const [approvalAction, setApprovalAction] = useState('');
    const [comments, setComments] = useState('');

    const router = useRouter();
    const searchParams = useSearchParams();
    const [singleApprovalMode, setSingleApprovalMode] = useState(false);
    const [approvalId, setApprovalId] = useState(null);

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Status options
    const statusOptions = [
        { value: '', label: 'All Status' },
        { value: 'Pending', label: 'Pending' },
        { value: 'Approved', label: 'Approved' },
        { value: 'Rejected', label: 'Rejected' }
    ];

    // Helper Functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    const getStatusBadge = (status) => {
        const statusMap = {
            'pending': 'warning',
            'approved': 'success',
            'rejected': 'danger',
        };
        return statusMap[status?.toLowerCase()] || 'secondary';
    };

    // API Functions
    const fetchSingleApproval = useCallback(async (id) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/investments/${id}/fetch-approval/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setAllApprovals([data]); // Set as single item array
                setSingleApprovalMode(true);
            } else {
                throw new Error('Failed to fetch approval');
            }
        } catch (error) {
            showAlert('Failed to load investment approval', 'danger');
            setAllApprovals([]);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchAllApprovals = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/investments/fetch-all-approval-layer/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setAllApprovals(Array.isArray(data) ? data : []);
            } else {
                throw new Error('Failed to fetch all approvals');
            }
        } catch (error) {
            showAlert('Failed to load investment approvals', 'danger');
            setAllApprovals([]);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchApprovalStatusData = async (investmentId) => {
        if (!investmentId) return null;

        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/investments/fetch-all-approval-layer-status/?employee_investment_id=${investmentId}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                setSelectedApprovalData(data);
                return data;
            } else {
                throw new Error('Failed to fetch approval status');
            }
        } catch (error) {
            console.error('Error fetching approval status:', error);
            showAlert('Failed to load approval status information', 'warning');
            return null;
        }
    };

    const approveRequest = async (approvalId, approvalComments) => {
        if (!uiPermissions.canApprove) {
            showAlert('You do not have permission to approve investment requests', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/employee/investments/${approvalId}/approve/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ comments: approvalComments || 'Approved' })
            });

            if (response.ok) {
                showAlert('Investment request approved successfully', 'success');
                await fetchAllApprovals();
                setShowApprovalModal(false);
                setComments('');
                setSelectedApproval(null);
            } else {
                const error = await response.json();
                showAlert(`Failed to approve request: ${error.error || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            showAlert('Failed to approve investment request', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const rejectRequest = async (approvalId, approvalComments) => {
        if (!uiPermissions.canReject) {
            showAlert('You do not have permission to reject investment requests', 'warning');
            return;
        }

        if (!approvalComments?.trim()) {
            showAlert('Rejection reason is required', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/employee/investments/${approvalId}/reject/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ comments: approvalComments })
            });

            if (response.ok) {
                showAlert('Investment request rejected successfully', 'success');
                await fetchAllApprovals();
                setShowApprovalModal(false);
                setComments('');
                setSelectedApproval(null);
            } else {
                const error = await response.json();
                showAlert(`Failed to reject request: ${error.error || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            showAlert('Failed to reject investment request', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Modal Handlers
    const handleShowApprovalModal = async (action, approval) => {
        if (action === 'approve' && !uiPermissions.canApprove) {
            showAlert('You do not have permission to approve investment requests', 'warning');
            return;
        }
        if (action === 'reject' && !uiPermissions.canReject) {
            showAlert('You do not have permission to reject investment requests', 'warning');
            return;
        }

        // Fetch approval status data
        await fetchApprovalStatusData(approval.investment_details?.id);

        setApprovalAction(action);
        setSelectedApproval(approval);
        setComments('');
        setShowApprovalModal(true);
    };

    const handleShowDetails = async (approval) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/investments/${approval.id}/fetch-approval/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setSelectedApproval(data);

                // Fetch additional data
                await fetchApprovalStatusData(data.investment_details?.id);

                setShowDetailsModal(true);
            } else {
                throw new Error('Failed to fetch approval details');
            }
        } catch (error) {
            showAlert('Failed to load approval details', 'danger');
        }
    };

    const handleCloseApprovalModal = () => {
        setShowApprovalModal(false);
        setSelectedApproval(null);
        setApprovalAction('');
        setComments('');
        setSelectedApprovalData([]);
    };

    const handleCloseDetailsModal = () => {
        setShowDetailsModal(false);
        setSelectedApproval(null);
        setSelectedApprovalData([]);
    };

    const handleSubmitApproval = () => {
        if (approvalAction === 'approve') {
            approveRequest(selectedApproval.id, comments);
        } else if (approvalAction === 'reject') {
            rejectRequest(selectedApproval.id, comments);
        }
    };

    const clearFilters = () => {
        setSearchTerm('');
        setSelectedStatus('');
        setCurrentPage(1);
    };

    const formatComments = useCallback((comments) => {
        if (!comments) return '-';
        if (typeof comments === 'string') return comments;
        if (typeof comments === 'object' && Object.keys(comments).length === 0) return '-';

        // Handle object format comments
        const timestamps = Object.keys(comments).sort().reverse();
        const latestTimestamp = timestamps[0];
        const latestComment = comments[latestTimestamp];

        if (timestamps.length === 1) {
            return `${latestComment} (${latestTimestamp})`;
        } else {
            return `${latestComment} (${latestTimestamp}) +${timestamps.length - 1} more`;
        }
    }, []);

    const filteredApprovals = useMemo(() => {
        const dataToFilter = allApprovals;

        if (!Array.isArray(dataToFilter)) {
            return [];
        }

        let filtered = dataToFilter.filter(approval => {
            const matchesSearch = searchTerm === '' ||
                approval.investment_details?.employee_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                approval.investment_details?.investment_type?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                approval.investment_details?.employee_id?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesStatus = selectedStatus === '' || approval.approval_status === selectedStatus;

            return matchesSearch && matchesStatus;
        });

        filtered.sort((a, b) => {
            const statusOrder = { 'Pending': 0, 'Approved': 1, 'Rejected': 2 };
            const aOrder = statusOrder[a.approval_status] ?? 2;
            const bOrder = statusOrder[b.approval_status] ?? 2;
            return aOrder - bOrder;
        });

        return filtered;
    }, [allApprovals, searchTerm, selectedStatus]);

    // Pagination
    const totalPages = Math.ceil(filteredApprovals.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentApprovals = filteredApprovals.slice(startIndex, endIndex);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, selectedStatus]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            const loadData = async () => {
                setLoading(true);

                // Check for id parameter
                const id = searchParams.get('id');

                if (id) {
                    setApprovalId(id);
                    await fetchSingleApproval(id);
                } else {
                    setSingleApprovalMode(false);
                    setApprovalId(null);
                    await fetchAllApprovals();
                }

                setLoading(false);
            };
            loadData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchAllApprovals, fetchSingleApproval, searchParams]);

    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Investment Management" title="Investment Approvals" />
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
                <PageTitle subName="Investment Management" title="Investment Approvals" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading investment approvals...</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="investment-approval" requiredAction="view">
            <>
                <PageTitle subName="Investment Management" title="Investment Approvals" />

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
                            <CardHeader className="border-bottom">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <CardTitle as={'h4'} className="mb-0">
                                        Investment Approvals Management
                                        {singleApprovalMode && (
                                            <Badge bg="info" className="ms-2">
                                                Viewing Single Request
                                            </Badge>
                                        )}
                                    </CardTitle>
                                    {singleApprovalMode && (
                                        <AppButton
                                            variant="outline-primary"
                                            onClick={() => router.push('/investment/investment-approval')}
                                        >
                                            <IconifyIcon icon="solar:list-broken" className="me-1" />
                                            See All Requests
                                        </AppButton>
                                    )}
                                </div>

                                {/* Filters */}
                                {!singleApprovalMode && (
                                    <Row className="g-3">
                                        <Col md={4}>
                                            <Form.Group>
                                                <Form.Label className="small">Search</Form.Label>
                                                <InputGroup>
                                                    <InputGroup.Text>
                                                        <IconifyIcon icon="solar:magnifer-broken" />
                                                    </InputGroup.Text>
                                                    <Form.Control
                                                        type="text"
                                                        placeholder="Search by employee, investment type..."
                                                        value={searchTerm}
                                                        onChange={(e) => setSearchTerm(e.target.value)}
                                                    />
                                                </InputGroup>
                                            </Form.Group>
                                        </Col>
                                        <Col md={3}>
                                            <Form.Group>
                                                <Form.Label className="small">Status</Form.Label>
                                                <Form.Select
                                                    value={selectedStatus}
                                                    onChange={(e) => setSelectedStatus(e.target.value)}
                                                >
                                                    {statusOptions.map(option => (
                                                        <option key={option.value} value={option.value}>
                                                            {option.label}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                            </Form.Group>
                                        </Col>
                                        <Col md={2}>
                                            <Form.Group>
                                                <Form.Label className="small">&nbsp;</Form.Label>
                                                <AppButton
                                                    variant="outline-secondary"
                                                    className="w-100"
                                                    onClick={clearFilters}
                                                    disabled={!searchTerm && !selectedStatus}
                                                >
                                                    <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                    Clear
                                                </AppButton>
                                            </Form.Group>
                                        </Col>
                                    </Row>
                                )}

                                {/* Filter Summary */}
                                {!singleApprovalMode && (searchTerm || selectedStatus) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredApprovals.length} of {allApprovals.length} approvals
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {selectedStatus && <span className="ms-1">• Status: {statusOptions.find(s => s.value === selectedStatus)?.label}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentApprovals.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:document-text-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Approvals Found</h5>
                                        <p className="text-muted mb-3">
                                            {singleApprovalMode
                                                ? 'The requested approval was not found or you do not have permission to view it.'
                                                : filteredApprovals.length === 0 && allApprovals.length > 0
                                                    ? 'Try adjusting your search or filter criteria'
                                                    : 'No investment approvals found in the system.'
                                            }
                                        </p>
                                        {filteredApprovals.length === 0 && allApprovals.length > 0 && (
                                            <AppButton variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </AppButton>
                                        )}
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <Table className="align-middle text-nowrap table-hover mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th>#</th>
                                                    <th>Employee</th>
                                                    <th>Investment Type</th>
                                                    <th>Amount</th>
                                                    <th>Layer</th>
                                                    <th>Status</th>
                                                    <th style={{ width: '200px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentApprovals.map((approval, idx) => (
                                                    <tr key={approval.id}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="fw-medium">
                                                                {approval.investment_details?.employee_name}
                                                            </div>
                                                            <small className="text-muted">
                                                                ID: {approval.investment_details?.employee_id}
                                                            </small>
                                                        </td>
                                                        <td>
                                                            <Badge bg="info">
                                                                {approval.investment_details?.investment_type}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <div className="fw-medium">
                                                                {new Intl.NumberFormat().format(approval.investment_details?.investment_amount || 0)}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <Badge bg="primary">
                                                                Layer {approval.signatory_layer_number}
                                                            </Badge>
                                                            {approval.signatory_layer_number === approval.highest_layer_number && (
                                                                <div className="mt-1">
                                                                    <Badge bg="warning" className="small">
                                                                        Highest Layer
                                                                    </Badge>
                                                                </div>
                                                            )}
                                                        </td>
                                                        <td>
                                                            <Badge bg={getStatusBadge(approval.approval_status)}>
                                                                {approval.approval_status}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <AppButton
                                                                    variant="soft-info"
                                                                    onClick={() => handleShowDetails(approval)}
                                                                    title="View Details"
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" />
                                                                </AppButton>

                                                                {/* Approve Button */}
                                                                {uiPermissions.canApprove && approval.approval_status === 'Pending' && (
                                                                    <AppButton
                                                                        variant="soft-success"
                                                                        onClick={() => handleShowApprovalModal('approve', approval)}
                                                                        disabled={submitting}
                                                                        title="Approve"
                                                                    >
                                                                        <IconifyIcon icon="solar:check-circle-broken" />
                                                                    </AppButton>
                                                                )}

                                                                {/* Reject Button */}
                                                                {uiPermissions.canReject && approval.approval_status === 'Pending' && (
                                                                    <AppButton
                                                                        variant="soft-danger"
                                                                        onClick={() => handleShowApprovalModal('reject', approval)}
                                                                        disabled={submitting}
                                                                        title="Reject"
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
                                )}
                            </CardBody>

                            {/* Pagination */}
                            {!singleApprovalMode && totalPages > 1 && (
                                <CardFooter>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <div className="text-muted">
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredApprovals.length)} of {filteredApprovals.length} approvals
                                        </div>
                                        <nav aria-label="Page navigation">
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

                {/* Approval Action Modal */}
                <Modal show={showApprovalModal} onHide={handleCloseApprovalModal} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon
                                icon={approvalAction === 'approve' ? 'solar:check-circle-broken' : 'solar:close-circle-broken'}
                                className="me-2"
                            />
                            {approvalAction === 'approve' ? 'Approve Investment Request' : 'Reject Investment Request'}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedApproval && (
                            <div>
                                <div className="mb-3">
                                    <h6>Investment Details</h6>
                                    <div className="bg-light p-3 rounded">
                                        <div><strong>Employee:</strong> {selectedApproval.investment_details?.employee_name}</div>
                                        <div><strong>Investment Type:</strong> {selectedApproval.investment_details?.investment_type}</div>
                                        <div><strong>Amount:</strong> {new Intl.NumberFormat().format(selectedApproval.investment_details?.investment_amount || 0)}</div>
                                        <div><strong>Fiscal Year:</strong> {selectedApproval.investment_details?.fiscal_year}</div>
                                        <div><strong>Investment Date:</strong> {new Date(selectedApproval.investment_details?.investment_date).toLocaleDateString()}</div>
                                        <div><strong>Current Status:</strong>
                                            <Badge bg={getStatusBadge(selectedApproval.approval_status)} className="ms-2">
                                                {selectedApproval.approval_status}
                                            </Badge>
                                        </div>
                                    </div>
                                </div>

                                {selectedApprovalData && selectedApprovalData.length > 0 && (
                                    <div className="mb-3">
                                        <h6>Current Approval Status</h6>
                                        <div className="table-responsive">
                                            <Table size="sm" className="mb-0">
                                                <thead className="bg-light">
                                                    <tr>
                                                        <th>Layer</th>
                                                        <th>Signatories</th>
                                                        <th>Status</th>
                                                        <th>Comments</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {selectedApprovalData
                                                        .sort((a, b) => (b.signatory_layer_number || 0) - (a.signatory_layer_number || 0))
                                                        .map((approvalItem, idx) => (
                                                            <tr key={idx}>
                                                                <td>Layer {approvalItem.signatory_layer_number}</td>
                                                                <td>
                                                                    <small>{approvalItem.signatory_name}</small>
                                                                </td>
                                                                <td>
                                                                    <Badge bg={getStatusBadge(approvalItem.approval_status)}>
                                                                        {approvalItem.approval_status}
                                                                    </Badge>
                                                                </td>
                                                                <td>
                                                                    <small>{formatComments(approvalItem.comments)}</small>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                </tbody>
                                            </Table>
                                        </div>
                                    </div>
                                )}

                                <Form.Group className="mb-3">
                                    <Form.Label>
                                        {approvalAction === 'approve' ? 'Comments' : 'Rejection Reason'}
                                        {approvalAction === 'reject' && <span className="text-danger">*</span>}
                                    </Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={4}
                                        value={comments}
                                        onChange={(e) => setComments(e.target.value)}
                                        placeholder={
                                            approvalAction === 'approve'
                                                ? 'Enter any comments for approval...'
                                                : 'Please provide a reason for rejection...'
                                        }
                                        disabled={submitting}
                                    />
                                </Form.Group>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={handleCloseApprovalModal} disabled={submitting}>
                            Cancel
                        </AppButton>
                        <AppButton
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
                                    {approvalAction === 'approve' ? 'Approve' : 'Reject'}
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Details Modal */}
                <Modal show={showDetailsModal} onHide={handleCloseDetailsModal} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                            Approval Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedApproval && (
                            <div>
                                <Row className="mb-3">
                                    <Col md={6}>
                                        <h6>Investment Information</h6>
                                        <div className="mb-3">
                                            <strong>Employee:</strong> {selectedApproval.investment_details?.employee_name}<br />
                                            <strong>Type:</strong> {selectedApproval.investment_details?.investment_type}<br />
                                            <strong>Amount:</strong> {new Intl.NumberFormat().format(selectedApproval.investment_details?.investment_amount || 0)}<br />
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <h6>Approval Information</h6>
                                        <div className="mb-3">
                                            <strong>Layer:</strong> {selectedApproval.signatory_layer_number}<br />
                                            <strong>Status:</strong> <Badge bg={getStatusBadge(selectedApproval.approval_status)}>{selectedApproval.approval_status}</Badge><br />
                                            {selectedApproval.signatory_layer_number === selectedApproval.highest_layer_number && (
                                                <div className="mt-2">
                                                    <Badge bg="warning">Highest Layer</Badge>
                                                </div>
                                            )}
                                        </div>
                                    </Col>
                                </Row>

                                <div className="mb-3">
                                    <h6>Investment Summary</h6>
                                    <div className="bg-light p-3 rounded">
                                        <div><strong>Fiscal Year:</strong> {selectedApproval.investment_details?.fiscal_year}</div>
                                        <div><strong>Investment Date:</strong> {new Date(selectedApproval.investment_details?.investment_date).toLocaleDateString()}</div>
                                        {selectedApproval.investment_details?.maturity_date && (
                                            <div><strong>Maturity Date:</strong> {new Date(selectedApproval.investment_details?.maturity_date).toLocaleDateString()}</div>
                                        )}
                                        <div><strong>Status:</strong> <Badge bg={getStatusBadge(selectedApproval.investment_details?.declaration_status)}>{selectedApproval.investment_details?.declaration_status}</Badge></div>
                                    </div>
                                </div>

                                {selectedApproval.investment_details?.description && (
                                    <div className="mb-3">
                                        <h6>Description</h6>
                                        <div className="bg-light p-3 rounded">
                                            {selectedApproval.investment_details.description}
                                        </div>
                                    </div>
                                )}

                                {selectedApprovalData && selectedApprovalData.length > 0 && (
                                    <div>
                                        <h6>All Layer Status</h6>
                                        <div className="table-responsive">
                                            <Table size="sm">
                                                <thead>
                                                    <tr>
                                                        <th>Layer</th>
                                                        <th>Signatories</th>
                                                        <th>Status</th>
                                                        <th>Comments</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {selectedApprovalData
                                                        .sort((a, b) => (b.signatory_layer_number || 0) - (a.signatory_layer_number || 0))
                                                        .map((approvalItem, idx) => (
                                                            <tr key={idx}>
                                                                <td>Layer {approvalItem.signatory_layer_number}</td>
                                                                <td>
                                                                    <small>{approvalItem.signatory_name}</small>
                                                                </td>
                                                                <td>
                                                                    <Badge bg={getStatusBadge(approvalItem.approval_status)}>
                                                                        {approvalItem.approval_status}
                                                                    </Badge>
                                                                </td>
                                                                <td>
                                                                    <small>{formatComments(approvalItem.comments)}</small>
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
                        <AppButton variant="secondary" onClick={handleCloseDetailsModal}>
                            Close
                        </AppButton>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};
export default InvestmentApprovalPage;