'use client';

import PageTitle from '@/components/ui/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, InputGroup, Alert, Badge, Table, Spinner, Modal } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const PayrollApprovalPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // Permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('payroll-approval', ['view', 'approve', 'reject']);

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
    const [selectedApprovalData, setSelectedApprovalData] = useState(null);
    const [payrollRunData, setPayrollRunData] = useState(null);

    // Loading states
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [loadingPayrollData, setLoadingPayrollData] = useState(false);

    // Filter States
    const [selectedStatus, setSelectedStatus] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal States
    const [showApprovalModal, setShowApprovalModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [showViewPayrollModal, setShowViewPayrollModal] = useState(false);
    const [selectedApproval, setSelectedApproval] = useState(null);
    const [approvalAction, setApprovalAction] = useState('');
    const [comments, setComments] = useState('');

    // Single Approval View States
    const router = useRouter();
    const searchParams = useSearchParams();
    const [singleViewMode, setSingleViewMode] = useState(false);
    const [singleApprovalId, setSingleApprovalId] = useState(null);
    const [singleApprovalData, setSingleApprovalData] = useState(null);
    const [notFound, setNotFound] = useState(false);

    // Override Confirmation Modal States
    const [showOverrideModal, setShowOverrideModal] = useState(false);
    const [pendingOverrideAction, setPendingOverrideAction] = useState(null);

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Status options
    const statusOptions = [
        { value: '', label: 'All Status' },
        { value: 'Pending', label: 'Pending' },
        { value: 'Approved', label: 'Approved' },
        { value: 'Rejected', label: 'Rejected' },
        { value: 'Bypassed', label: 'Bypassed' }
    ];

    // Helper Functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    // API Functions
    const fetchAllApprovals = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-approval/fetch-all/`, {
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
            showAlert('Failed to load payroll approvals', 'danger');
            setAllApprovals([]);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchPayrollRunData = useCallback(async (payrollRunId) => {
        if (!payrollRunId) return null;

        setLoadingPayrollData(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-runs/${payrollRunId}/fetch-payroll-run/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                setPayrollRunData(data);
                return data;
            } else {
                throw new Error('Failed to fetch payroll run data');
            }
        } catch (error) {
            console.error('Error fetching payroll run data:', error);
            showAlert('Failed to load payroll run information', 'warning');
            return null;
        } finally {
            setLoadingPayrollData(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const approveRequest = async (approvalId, approvalComments) => {
        if (!uiPermissions.canApprove) {
            showAlert('You do not have permission to approve payroll requests', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-approval/${approvalId}/approve/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ comment: approvalComments || 'Approved' })
            });

            if (response.ok) {
                showAlert('Payroll request approved successfully', 'success');
                await fetchAllApprovals();
                setShowApprovalModal(false);
                setComments('');
                setSelectedApproval(null);
                setTimeout(() => {
                    window.location.reload();
                }, 1000);
            } else {
                const error = await response.json();
                showAlert(`Failed to approve request: ${error.error || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            showAlert('Failed to approve payroll request', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const rejectRequest = async (approvalId, approvalComments) => {
        if (!uiPermissions.canReject) {
            showAlert('You do not have permission to reject payroll requests', 'warning');
            return;
        }

        if (!approvalComments?.trim()) {
            showAlert('Rejection reason is required', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-approval/${approvalId}/reject/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ comment: approvalComments })
            });

            if (response.ok) {
                showAlert('Payroll request rejected successfully', 'success');
                await fetchAllApprovals();
                setShowApprovalModal(false);
                setComments('');
                setSelectedApproval(null);
                setTimeout(() => {
                    window.location.reload();
                }, 1000);
            } else {
                const error = await response.json();
                showAlert(`Failed to reject request: ${error.error || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            showAlert('Failed to reject payroll request', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const fetchApprovalStatusData = useCallback(async (payrollRunId) => {
        if (!payrollRunId) return null;

        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-approval/fetch-all-approval-status/?payroll_run_id=${payrollRunId}`, {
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
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    // Modal Handlers
    const handleShowApprovalModal = async (action, approval) => {
        if (action === 'approve' && !uiPermissions.canApprove) {
            showAlert('You do not have permission to approve payroll requests', 'warning');
            return;
        }
        if (action === 'reject' && !uiPermissions.canReject) {
            showAlert('You do not have permission to reject payroll requests', 'warning');
            return;
        }

        // Check if this is an override action that needs confirmation
        const isOverrideAction = approval.can_override &&
            ((action === 'approve' && approval.status === 'Rejected') ||
                (action === 'reject' && approval.status === 'Approved'));

        if (isOverrideAction) {
            handleOverrideConfirmation(action, approval);
            return;
        }

        // Fetch payroll run data and approval status
        await Promise.all([
            fetchPayrollRunData(approval.payroll_run),
            fetchApprovalStatusData(approval.payroll_run)
        ]);

        setApprovalAction(action);
        setSelectedApproval(approval);
        setComments('');
        setShowApprovalModal(true);
    };

    const handleShowDetails = async (approval) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-approval/${approval.id}/fetch-approval/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                data.can_override = calculateCanOverride(data);
                setSelectedApproval(data);

                // Fetch additional data
                await Promise.all([
                    fetchPayrollRunData(data.payroll_run),
                    fetchApprovalStatusData(data.payroll_run)
                ]);

                setShowDetailsModal(true);
            } else {
                throw new Error('Failed to fetch approval details');
            }
        } catch (error) {
            showAlert('Failed to load approval details', 'danger');
        }
    };

    const handleShowPayrollView = async (approval) => {
        await Promise.all([
            fetchPayrollRunData(approval.payroll_run),
            fetchApprovalStatusData(approval.payroll_run)
        ]);
        setSelectedApproval(approval);
        setShowViewPayrollModal(true);
    };

    const handleOverrideConfirmation = (action, approval) => {
        const overrideInfo = {
            action,
            approval,
            isApproveOverride: action === 'approve' && approval.status === 'Rejected',
            isRejectOverride: action === 'reject' && approval.status === 'Approved'
        };

        setPendingOverrideAction(overrideInfo);
        setShowOverrideModal(true);
    };

    const handleOverrideConfirmed = async () => {
        if (pendingOverrideAction) {
            setShowOverrideModal(false);

            // Fetch data before showing approval modal
            await Promise.all([
                fetchPayrollRunData(pendingOverrideAction.approval.payroll_run),
                fetchApprovalStatusData(pendingOverrideAction.approval.payroll_run)
            ]);

            setApprovalAction(pendingOverrideAction.action);
            setSelectedApproval(pendingOverrideAction.approval);
            setComments('');
            setShowApprovalModal(true);
            setPendingOverrideAction(null);
        }
    };

    const handleOverrideCancelled = () => {
        setShowOverrideModal(false);
        setPendingOverrideAction(null);
    };

    const handleCloseApprovalModal = () => {
        setShowApprovalModal(false);
        setSelectedApproval(null);
        setApprovalAction('');
        setComments('');
        setPayrollRunData(null);
        setSelectedApprovalData(null);
    };

    const handleCloseDetailsModal = () => {
        setShowDetailsModal(false);
        setSelectedApproval(null);
        setPayrollRunData(null);
        setSelectedApprovalData(null);
    };

    const handleClosePayrollModal = () => {
        setShowViewPayrollModal(false);
        setSelectedApproval(null);
        setPayrollRunData(null);
        setSelectedApprovalData(null);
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
        if (!comments || typeof comments !== 'object' || Object.keys(comments).length === 0) {
            return '-';
        }

        // Get the latest comment (most recent timestamp)
        const timestamps = Object.keys(comments).sort().reverse();
        const latestTimestamp = timestamps[0];
        const latestComment = comments[latestTimestamp];

        if (timestamps.length === 1) {
            return `${latestComment} (${latestTimestamp})`;
        } else {
            return `${latestComment} (${latestTimestamp}) +${timestamps.length - 1} more`;
        }
    }, []);

    const getAllCommentsFormatted = useCallback((comments) => {
        if (!comments || typeof comments !== 'object' || Object.keys(comments).length === 0) {
            return [];
        }

        // Sort by timestamp descending (newest first)
        return Object.keys(comments)
            .sort()
            .reverse()
            .map(timestamp => ({
                timestamp,
                comment: comments[timestamp]
            }));
    }, []);

    const getStatusBadge = (status) => {
        const statusMap = {
            'pending': 'warning',
            'approved': 'success',
            'rejected': 'danger',
            'bypassed': 'info'
        };
        return statusMap[status?.toLowerCase()] || 'secondary';
    };

    const calculateCanOverride = useCallback((approval) => {
        if (!approval.signatory_layer_number || !approval.highest_layer_number) {
            return false;
        }
        return approval.signatory_layer_number === approval.highest_layer_number;
    }, []);

    const fetchSingleApproval = useCallback(async (approvalId) => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-approval/${approvalId}/fetch-approval/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                data.can_override = calculateCanOverride(data);
                setSingleApprovalData(data);

                // Fetch additional data
                if (data.payroll_run) {
                    try {
                        await Promise.all([
                            fetchPayrollRunData(data.payroll_run),
                            fetchApprovalStatusData(data.payroll_run)
                        ]);
                    } catch (error) {
                        console.error('Error fetching additional data:', error);
                    }
                }

                setNotFound(false);
            } else if (response.status === 404) {
                setNotFound(true);
                setSingleApprovalData(null);
            } else {
                throw new Error('Failed to fetch approval');
            }
        } catch (error) {
            console.error('Error fetching single approval:', error);
            setNotFound(true);
            setSingleApprovalData(null);
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, calculateCanOverride, fetchPayrollRunData, fetchApprovalStatusData]);

    const filteredApprovals = useMemo(() => {
        // If in single view mode with data, return only that approval
        if (singleViewMode && singleApprovalData) {
            return [singleApprovalData];
        }

        // If in single view mode but loading or no data, return empty
        if (singleViewMode) {
            return [];
        }

        // Normal list view filtering
        const dataToFilter = allApprovals;

        if (!Array.isArray(dataToFilter)) {
            return [];
        }

        let filtered = dataToFilter.filter(approval => {
            const matchesSearch = searchTerm === '' ||
                approval.payroll_run_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                approval.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                approval.pay_period_name?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesStatus = selectedStatus === '' || approval.status === selectedStatus;

            return matchesSearch && matchesStatus;
        });

        filtered = filtered.map(approval => ({
            ...approval,
            can_override: calculateCanOverride(approval)
        }));

        filtered.sort((a, b) => {
            const statusOrder = { 'Pending': 0, 'Approved': 1, 'Rejected': 2, 'Bypassed': 3 };
            const aOrder = statusOrder[a.status] ?? 2;
            const bOrder = statusOrder[b.status] ?? 2;
            return aOrder - bOrder;
        });

        return filtered;
    }, [allApprovals, searchTerm, selectedStatus, calculateCanOverride, singleViewMode, singleApprovalData]);

    // Pagination
    const totalPages = Math.ceil(filteredApprovals.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentApprovals = filteredApprovals.slice(startIndex, endIndex);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, selectedStatus]);

    // Check for single ID parameter
    useEffect(() => {
        const id = searchParams.get('id');

        if (id && !permissionsLoading && uiPermissions.canView) {
            if (!singleViewMode || singleApprovalId !== id) {
                setSingleViewMode(true);
                setSingleApprovalId(id);
                fetchSingleApproval(id);
            }
        } else if (!id && singleViewMode) {
            setSingleViewMode(false);
            setSingleApprovalId(null);
            setSingleApprovalData(null);
            setNotFound(false);
        }
    }, [searchParams, permissionsLoading, uiPermissions.canView, singleViewMode, singleApprovalId, fetchSingleApproval]);

    const handleSeeAll = () => {
        router.push('/payroll/payroll-approval');
        setSingleViewMode(false);
        setSingleApprovalId(null);
        setSingleApprovalData(null);
        setNotFound(false);
    };

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView && !singleViewMode) {
            const loadData = async () => {
                setLoading(true);
                await fetchAllApprovals();
                setLoading(false);
            };
            loadData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchAllApprovals, singleViewMode]);

    if (permissionsLoading) {
        return (
            <>
                <PageTitle title="Payroll Approvals" />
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
                <PageTitle title="Payroll Approvals" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading payroll approvals...</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="payroll-approval" requiredAction="view">
            <>
                <PageTitle title="Payroll Approvals" />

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
                                        {singleViewMode ? `Payroll Approval Details - #${singleApprovalId}` : 'Payroll Approvals Management'}
                                    </CardTitle>
                                    {singleViewMode && (
                                        <AppButton variant="primary" onClick={handleSeeAll}>
                                            <IconifyIcon icon="solar:list-check-broken" className="me-2" />
                                            See All Approvals
                                        </AppButton>
                                    )}
                                </div>

                                {/* Only show filters if NOT in single view mode */}
                                {!singleViewMode && (
                                    <>
                                        {/* Filters */}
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
                                                            placeholder="Search by payroll run, company, or period..."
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

                                        {/* Override Authority Information */}
                                        {filteredApprovals.some(approval => approval.can_override) && (
                                            <div className="mt-3">
                                                <Alert variant="info" className="mb-0">
                                                    <div className="d-flex align-items-start">
                                                        <IconifyIcon icon="solar:shield-star-broken" className="me-2 mt-1" />
                                                        <div>
                                                            <strong>Override Authority Detected</strong>
                                                            <p className="mb-0 small">
                                                                As a highest-layer approver, you have override authority for some requests. This means you can:
                                                            </p>
                                                            <ul className="small mb-0 mt-1">
                                                                <li>Approve already rejected payroll runs</li>
                                                                <li>Reject already approved payroll runs</li>
                                                                <li>Bypass the sequential approval workflow</li>
                                                            </ul>
                                                            <small className="text-muted">
                                                                Look for the &quot;Highest Layer&quot; badge and additional action buttons on relevant requests.
                                                            </small>
                                                        </div>
                                                    </div>
                                                </Alert>
                                            </div>
                                        )}

                                        {/* Filter Summary */}
                                        {(searchTerm || selectedStatus) && (
                                            <div className="mt-3">
                                                <small className="text-muted">
                                                    Showing {filteredApprovals.length} of {allApprovals.length} approvals
                                                    {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                                    {selectedStatus && <span className="ms-1">• Status: {statusOptions.find(s => s.value === selectedStatus)?.label}</span>}
                                                </small>
                                            </div>
                                        )}
                                    </>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {/* Show 404 error if in single view mode and not found */}
                                {singleViewMode && notFound ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:file-remove-broken" className="fs-48 text-danger mb-3" />
                                        <h5 className="text-danger">404 - Approval Not Found</h5>
                                        <p className="text-muted mb-3">
                                            The payroll approval with ID #{singleApprovalId} does not exist or you don&apos;t have permission to view it.
                                        </p>
                                        <AppButton variant="primary" onClick={handleSeeAll}>
                                            <IconifyIcon icon="solar:list-check-broken" className="me-2" />
                                            View All Approvals
                                        </AppButton>
                                    </div>
                                ) : currentApprovals.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:document-text-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Approvals Found</h5>
                                        <p className="text-muted mb-3">
                                            {singleViewMode
                                                ? 'Loading approval details...'
                                                : filteredApprovals.length === 0 && allApprovals.length > 0
                                                    ? 'Try adjusting your search or filter criteria'
                                                    : 'No payroll approvals found in the system.'
                                            }
                                        </p>
                                        {!singleViewMode && filteredApprovals.length === 0 && allApprovals.length > 0 && (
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
                                                    <th>Payroll Run</th>
                                                    <th>Company</th>
                                                    <th>Pay Period</th>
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
                                                                {approval.payroll_run_name}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="fw-medium">
                                                                {approval.company_name}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div>
                                                                <Badge bg="info" className="mb-1">
                                                                    {approval.pay_period_name}
                                                                </Badge>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div>
                                                                <Badge bg="primary">
                                                                    Layer {approval.signatory_layer_number}
                                                                </Badge>
                                                                {approval.can_override && (
                                                                    <div className="mt-1">
                                                                        <Badge bg="warning" className="small d-flex align-items-center justify-content-center">
                                                                            <IconifyIcon icon="solar:shield-star-broken" className="me-1" style={{ fontSize: '10px' }} />
                                                                            Highest Layer
                                                                        </Badge>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex flex-column align-items-start">
                                                                <Badge bg={getStatusBadge(approval.status)}>
                                                                    {approval.status}
                                                                </Badge>
                                                                {approval.can_override && (
                                                                    <div className="mt-1">
                                                                        <Badge bg="warning" className="small d-flex align-items-center">
                                                                            <IconifyIcon icon="solar:shield-star-broken" className="me-1" style={{ fontSize: '10px' }} />
                                                                            Can Override
                                                                        </Badge>
                                                                    </div>
                                                                )}
                                                                {approval.can_override && (approval.status !== 'Pending' || approval.status !== 'Bypassed') && (
                                                                    <small className="text-muted mt-1" style={{ fontSize: '10px' }}>
                                                                        {approval.status === 'Approved'
                                                                            ? 'Can still reject'
                                                                            : 'Can re-approve'
                                                                        }
                                                                    </small>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <AppButton
                                                                    variant="soft-info"
                                                                    size="sm"
                                                                    onClick={() => handleShowDetails(approval)}
                                                                    title="View Details"
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" />
                                                                </AppButton>

                                                                {uiPermissions.canApprove && (
                                                                    (approval.status === 'Pending' ||
                                                                        (approval.can_override && approval.status === 'Rejected')) && (
                                                                        <AppButton
                                                                            variant={approval.status === 'Rejected' ? 'success' : 'soft-success'}
                                                                            size="sm"
                                                                            onClick={() => handleShowApprovalModal('approve', approval)}
                                                                            disabled={submitting}
                                                                            title={approval.can_override && approval.status === 'Rejected'
                                                                                ? "Override and Approve"
                                                                                : "Approve"}
                                                                        >
                                                                            <IconifyIcon icon="solar:check-circle-broken" />
                                                                        </AppButton>
                                                                    )
                                                                )}

                                                                {uiPermissions.canReject && (
                                                                    (approval.status === 'Pending' ||
                                                                        (approval.can_override && approval.status === 'Approved')) && (
                                                                        <AppButton
                                                                            variant={approval.status === 'Approved' ? 'danger' : 'soft-danger'}
                                                                            size="sm"
                                                                            onClick={() => handleShowApprovalModal('reject', approval)}
                                                                            disabled={submitting}
                                                                            title={approval.can_override && approval.status === 'Approved'
                                                                                ? "Override and Reject"
                                                                                : "Reject"}
                                                                        >
                                                                            <IconifyIcon icon="solar:close-circle-broken" />
                                                                        </AppButton>
                                                                    )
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
                            {!singleViewMode && totalPages > 1 && (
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
                            {(() => {
                                const isOverride = selectedApproval?.can_override &&
                                    ((approvalAction === 'approve' && selectedApproval?.status === 'Rejected') ||
                                        (approvalAction === 'reject' && selectedApproval?.status === 'Approved'));

                                if (isOverride) {
                                    return approvalAction === 'approve'
                                        ? 'Override and Approve Payroll Run'
                                        : 'Override and Reject Payroll Run';
                                } else {
                                    return approvalAction === 'approve'
                                        ? 'Approve Payroll Run'
                                        : 'Reject Payroll Run';
                                }
                            })()}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {loadingPayrollData && (
                            <div className="text-center py-3 mb-3">
                                <Spinner animation="border" size="sm" variant="primary" />
                                <span className="ms-2 small text-muted">Loading payroll details...</span>
                            </div>
                        )}
                        {selectedApproval && payrollRunData && (
                            <div>
                                <div className="mb-3">
                                    <h6>Payroll Run Details</h6>
                                    <div className="bg-light p-3 rounded">
                                        <div><strong>Run Name:</strong> {payrollRunData.run_name}</div>
                                        <div><strong>Company:</strong> {selectedApproval.company_name}</div>
                                        <div><strong>Pay Period:</strong> {selectedApproval.pay_period_name}</div>
                                        <div><strong>Total Employees:</strong> {payrollRunData.total_employees}</div>
                                        <div><strong>Total Gross Pay:</strong> {new Intl.NumberFormat().format(payrollRunData.total_gross_pay)}</div>
                                        <div><strong>Total Net Pay:</strong> {new Intl.NumberFormat().format(payrollRunData.total_net_pay)}</div>
                                        <div><strong>Current Status:</strong>
                                            <Badge bg={getStatusBadge(selectedApproval.status)} className="ms-2">
                                                {selectedApproval.status}
                                            </Badge>
                                        </div>
                                    </div>
                                </div>

                                {/* Override Warning */}
                                {selectedApproval.can_override &&
                                    ((approvalAction === 'approve' && selectedApproval.status === 'Rejected') ||
                                        (approvalAction === 'reject' && selectedApproval.status === 'Approved')) && (
                                        <Alert variant="warning" className="mb-3">
                                            <IconifyIcon icon="solar:shield-warning-broken" className="me-2" />
                                            <strong>Override Action:</strong> You are about to override the current {selectedApproval.status.toLowerCase()} status as the highest layer approver. This action will change the payroll run status and override previous decisions.
                                        </Alert>
                                    )}

                                {selectedApprovalData && selectedApprovalData.length > 0 && (
                                    <div className="mb-3">
                                        <h6>Current Approval Status</h6>
                                        <div className="table-responsive">
                                            <Table size="sm" className="mb-0">
                                                <thead className="bg-light">
                                                    <tr>
                                                        <th>Layer</th>
                                                        <th>Potential Approvers</th>
                                                        <th>Approved By</th>
                                                        <th>Status</th>
                                                        <th>Comments</th>
                                                        <th>Date</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {selectedApprovalData
                                                        .sort((a, b) => (b.signatory_layer_number || 0) - (a.signatory_layer_number || 0))
                                                        .map((approvalItem, idx) => (
                                                            <tr key={idx}>
                                                                <td>Layer {approvalItem.signatory_layer_number}</td>
                                                                <td>
                                                                    <div>
                                                                        {approvalItem.signatory_details?.map(emp => emp.name).join(', ') || 'Not Assigned'}
                                                                    </div>
                                                                </td>
                                                                <td>
                                                                    <div>
                                                                        {approvalItem.action_by || '-'}
                                                                    </div>
                                                                </td>
                                                                <td>
                                                                    <Badge bg={getStatusBadge(approvalItem.status)}>
                                                                        {approvalItem.status}
                                                                    </Badge>
                                                                </td>
                                                                <td>
                                                                    <small>{formatComments(approvalItem.comments)}</small>
                                                                </td>
                                                                <td>
                                                                    <small>
                                                                        {approvalItem.updated_at ?
                                                                            new Date(approvalItem.updated_at).toLocaleDateString() :
                                                                            '-'
                                                                        }
                                                                    </small>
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
                                        {(() => {
                                            const isOverride = selectedApproval?.can_override &&
                                                ((approvalAction === 'approve' && selectedApproval?.status === 'Rejected') ||
                                                    (approvalAction === 'reject' && selectedApproval?.status === 'Approved'));

                                            if (approvalAction === 'approve') {
                                                return isOverride ? 'Override Reason' : 'Comments';
                                            } else {
                                                return isOverride ? 'Override Reason' : 'Rejection Reason';
                                            }
                                        })()}
                                        {((selectedApproval?.can_override && selectedApproval?.status === 'Approved' && approvalAction === 'reject') ||
                                            (!selectedApproval?.can_override && approvalAction === 'reject')) &&
                                            <span className="text-danger">*</span>}
                                    </Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={4}
                                        value={comments}
                                        onChange={(e) => setComments(e.target.value)}
                                        placeholder={(() => {
                                            const isOverride = selectedApproval?.can_override &&
                                                ((approvalAction === 'approve' && selectedApproval?.status === 'Rejected') ||
                                                    (approvalAction === 'reject' && selectedApproval?.status === 'Approved'));

                                            if (approvalAction === 'approve') {
                                                return isOverride
                                                    ? 'Enter reason for overriding the rejection...'
                                                    : 'Enter any comments for approval...';
                                            } else {
                                                return isOverride
                                                    ? 'Enter reason for overriding the approval...'
                                                    : 'Please provide a reason for rejection...';
                                            }
                                        })()}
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
                            disabled={submitting || (
                                (approvalAction === 'reject' && !comments.trim()) ||
                                (selectedApproval?.can_override &&
                                    ((approvalAction === 'approve' && selectedApproval?.status === 'Rejected') ||
                                        (approvalAction === 'reject' && selectedApproval?.status === 'Approved')) &&
                                    !comments.trim())
                            )}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    {(() => {
                                        const isOverride = selectedApproval?.can_override &&
                                            ((approvalAction === 'approve' && selectedApproval?.status === 'Rejected') ||
                                                (approvalAction === 'reject' && selectedApproval?.status === 'Approved'));

                                        if (approvalAction === 'approve') {
                                            return isOverride ? 'Overriding...' : 'Approving...';
                                        } else {
                                            return isOverride ? 'Overriding...' : 'Rejecting...';
                                        }
                                    })()}
                                </>
                            ) : (
                                <>
                                    <IconifyIcon
                                        icon={approvalAction === 'approve' ? 'solar:check-circle-broken' : 'solar:close-circle-broken'}
                                        className="me-1"
                                    />
                                    {(() => {
                                        const isOverride = selectedApproval?.can_override &&
                                            ((approvalAction === 'approve' && selectedApproval?.status === 'Rejected') ||
                                                (approvalAction === 'reject' && selectedApproval?.status === 'Approved'));

                                        if (approvalAction === 'approve') {
                                            return isOverride ? 'Override and Approve' : 'Approve';
                                        } else {
                                            return isOverride ? 'Override and Reject' : 'Reject';
                                        }
                                    })()}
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
                        {loadingPayrollData && (
                            <div className="text-center py-3 mb-3">
                                <Spinner animation="border" size="sm" variant="primary" />
                                <span className="ms-2 small text-muted">Loading approval details...</span>
                            </div>
                        )}
                        {selectedApproval && payrollRunData && (
                            <div>
                                <Row>
                                    <Col md={6}>
                                        <h6>Payroll Information</h6>
                                        <div className="mb-3">
                                            <strong>Run Name:</strong> {payrollRunData.run_name}<br />
                                            <strong>Company:</strong> {selectedApproval.company_name}<br />
                                            <strong>Pay Period:</strong> {selectedApproval.pay_period_name}<br />
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <h6>Approval Information</h6>
                                        <div className="mb-3">
                                            <strong>Layer:</strong> {selectedApproval.signatory_layer_number}<br />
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
                                    <h6>Payroll Summary</h6>
                                    <div className="bg-light p-3 rounded">
                                        <div><strong>Total Employees:</strong> {payrollRunData.total_employees}</div>
                                        <div><strong>Total Gross Pay:</strong> {new Intl.NumberFormat().format(payrollRunData.total_gross_pay)}</div>
                                        <div><strong>Total Deductions:</strong> {new Intl.NumberFormat().format(payrollRunData.total_deductions)}</div>
                                        <div><strong>Total Net Pay:</strong> {new Intl.NumberFormat().format(payrollRunData.total_net_pay)}</div>
                                        <div><strong>Status:</strong> <Badge bg={getStatusBadge(payrollRunData.status)}>{payrollRunData.status}</Badge></div>
                                    </div>
                                </div>

                                {selectedApproval.comments && Object.keys(selectedApproval.comments || {}).length > 0 && (
                                    <div className="mb-3">
                                        <h6>Comments</h6>
                                        <div className="bg-light p-3 rounded">
                                            {getAllCommentsFormatted(selectedApproval.comments).map(({ timestamp, comment }, idx) => (
                                                <div key={idx} className="mb-2 pb-2 border-bottom">
                                                    <div className="small text-muted mb-1">{timestamp}</div>
                                                    <div>{comment}</div>
                                                </div>
                                            ))}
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
                                                        <th>Approvers</th>
                                                        <th>Approved By</th>
                                                        <th>Status</th>
                                                        <th>Comments</th>
                                                        <th>Date</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {selectedApprovalData
                                                        .sort((a, b) => (b.signatory_layer_number || 0) - (a.signatory_layer_number || 0))
                                                        .map((approvalItem, idx) => (
                                                            <tr key={idx}>
                                                                <td>Layer {approvalItem.signatory_layer_number}</td>
                                                                <td>
                                                                    <div>
                                                                        {approvalItem.signatory_details?.map(emp => emp.name).join(', ') || 'Not Assigned'}
                                                                    </div>
                                                                </td>
                                                                <td>
                                                                    <div>
                                                                        {approvalItem.action_by || '-'}
                                                                    </div>
                                                                </td>
                                                                <td>
                                                                    <Badge bg={getStatusBadge(approvalItem.status)}>
                                                                        {approvalItem.status}
                                                                    </Badge>
                                                                </td>
                                                                <td>
                                                                    <small>{formatComments(approvalItem.comments)}</small>
                                                                </td>
                                                                <td>
                                                                    <small>
                                                                        {approvalItem.updated_at ?
                                                                            new Date(approvalItem.updated_at).toLocaleDateString() :
                                                                            '-'
                                                                        }
                                                                    </small>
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

                {/* View Payroll Run Modal */}
                <Modal show={showViewPayrollModal} onHide={handleClosePayrollModal} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                            Payroll Run View (Read Only)
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        {loadingPayrollData && (
                            <div className="text-center py-3">
                                <Spinner animation="border" size="sm" variant="primary" />
                                <span className="ms-2">Loading payroll run data...</span>
                            </div>
                        )}
                        {payrollRunData && (
                            <div>
                                <Alert variant="info" className="mb-3">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    This is a read-only view of the payroll run. You cannot make changes to the payroll data from here.
                                </Alert>

                                {/* Payroll Run Summary */}
                                <Card className="mb-3">
                                    <CardHeader>
                                        <h6 className="mb-0">Payroll Run Summary</h6>
                                    </CardHeader>
                                    <CardBody>
                                        <Row>
                                            <Col md={6}>
                                                <div><strong>Run Name:</strong> {payrollRunData.run_name}</div>
                                                <div><strong>Company:</strong> {payrollRunData.company_name}</div>
                                                <div><strong>Pay Period:</strong> {payrollRunData.pay_period_name}</div>
                                                <div><strong>Total Employees:</strong> {payrollRunData.total_employees}</div>
                                            </Col>
                                            <Col md={6}>
                                                <div><strong>Status:</strong>
                                                    <Badge bg={getStatusBadge(payrollRunData.status)} className="ms-2">
                                                        {payrollRunData.status}
                                                    </Badge>
                                                </div>
                                                <div><strong>Total Gross Pay:</strong> {new Intl.NumberFormat().format(payrollRunData.total_gross_pay)}</div>
                                                <div><strong>Total Deductions:</strong> {new Intl.NumberFormat().format(payrollRunData.total_deductions)}</div>
                                                <div><strong>Total Net Pay:</strong> {new Intl.NumberFormat().format(payrollRunData.total_net_pay)}</div>
                                            </Col>
                                        </Row>
                                        {payrollRunData.notes && (
                                            <div className="mt-3">
                                                <strong>Notes:</strong>
                                                <p className="bg-light p-2 rounded mt-1">{payrollRunData.notes}</p>
                                            </div>
                                        )}
                                    </CardBody>
                                </Card>

                                {/* Approval Status */}
                                {selectedApprovalData && selectedApprovalData.length > 0 && (
                                    <Card className="mb-3">
                                        <CardHeader>
                                            <h6 className="mb-0">Approval Status</h6>
                                        </CardHeader>
                                        <CardBody>
                                            <div className="table-responsive">
                                                <Table size="sm" className="mb-0">
                                                    <thead className="bg-light">
                                                        <tr>
                                                            <th>Layer</th>
                                                            <th>Potential Approvers</th>
                                                            <th>Approved By</th>
                                                            <th>Status</th>
                                                            <th>Comments</th>
                                                            <th>Date</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {selectedApprovalData
                                                            .sort((a, b) => (b.signatory_layer_number || 0) - (a.signatory_layer_number || 0))
                                                            .map((approvalItem, idx) => (
                                                                <tr key={idx}>
                                                                    <td>Layer {approvalItem.signatory_layer_number}</td>
                                                                    <td>
                                                                        <div>
                                                                            {approvalItem.signatory_details?.map(emp => emp.name).join(', ') || 'Not Assigned'}
                                                                        </div>
                                                                    </td>
                                                                    <td>
                                                                        <div>
                                                                            {approvalItem.action_by || '-'}
                                                                        </div>
                                                                    </td>
                                                                    <td>
                                                                        <Badge bg={getStatusBadge(approvalItem.status)}>
                                                                            {approvalItem.status}
                                                                        </Badge>
                                                                    </td>
                                                                    <td>
                                                                        <small>{formatComments(approvalItem.comments)}</small>
                                                                    </td>
                                                                    <td>
                                                                        <small>
                                                                            {approvalItem.updated_at ?
                                                                                new Date(approvalItem.updated_at).toLocaleDateString() :
                                                                                '-'
                                                                            }
                                                                        </small>
                                                                    </td>
                                                                </tr>
                                                            ))}
                                                    </tbody>
                                                </Table>
                                            </div>
                                        </CardBody>
                                    </Card>
                                )}

                                {/* Location Information */}
                                {(payrollRunData.location_names || (Array.isArray(payrollRunData.locations) && payrollRunData.locations.length > 0)) && (
                                    <Card className="mb-3">
                                        <CardHeader>
                                            <h6 className="mb-0">Locations Covered</h6>
                                        </CardHeader>
                                        <CardBody>
                                            <p className="mb-0">
                                                {payrollRunData.location_names || payrollRunData.locations?.map(l => l.name || l.location_name).filter(Boolean).join(', ')}
                                            </p>
                                        </CardBody>
                                    </Card>
                                )}

                                {/* Timeline */}
                                <Card>
                                    <CardHeader>
                                        <h6 className="mb-0">Processing Timeline</h6>
                                    </CardHeader>
                                    <CardBody>
                                        <div className="timeline">
                                            <div className="timeline-item">
                                                <strong>Created:</strong> {new Date(payrollRunData.created_at).toLocaleString()}
                                            </div>
                                            {payrollRunData.calculation_started_at && (
                                                <div className="timeline-item">
                                                    <strong>Calculation Started:</strong> {new Date(payrollRunData.calculation_started_at).toLocaleString()}
                                                </div>
                                            )}
                                            {payrollRunData.calculation_completed_at && (
                                                <div className="timeline-item">
                                                    <strong>Calculation Completed:</strong> {new Date(payrollRunData.calculation_completed_at).toLocaleString()}
                                                </div>
                                            )}
                                            {payrollRunData.finalized_at && (
                                                <div className="timeline-item">
                                                    <strong>Finalized:</strong> {new Date(payrollRunData.finalized_at).toLocaleString()}
                                                </div>
                                            )}
                                            {payrollRunData.approved_at && (
                                                <div className="timeline-item">
                                                    <strong>Approved:</strong> {new Date(payrollRunData.approved_at).toLocaleString()}
                                                </div>
                                            )}
                                        </div>
                                    </CardBody>
                                </Card>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={handleClosePayrollModal}>
                            Close
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Override Confirmation Modal */}
                <Modal show={showOverrideModal} onHide={handleOverrideCancelled} centered size="lg">
                    <Modal.Header closeButton className="border-0 pb-0">
                        <Modal.Title className="d-flex align-items-center w-100">
                            <div className="d-flex align-items-center">
                                <div className="rounded-circle bg-warning bg-opacity-10 p-2 me-3">
                                    <IconifyIcon
                                        icon="solar:shield-warning-broken"
                                        className="text-warning"
                                        style={{ fontSize: '24px' }}
                                    />
                                </div>
                                <div>
                                    <h5 className="mb-0">Override Confirmation Required</h5>
                                    <small className="text-muted">Highest-layer approver action</small>
                                </div>
                            </div>
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body className="pt-0">
                        {pendingOverrideAction && (
                            <div>
                                <Alert variant="warning" className="mb-4 border-0" style={{ backgroundColor: '#fff8e1' }}>
                                    <div className="d-flex align-items-start">
                                        <IconifyIcon
                                            icon="solar:danger-triangle-broken"
                                            className="me-3 mt-1 text-warning"
                                            style={{ fontSize: '20px' }}
                                        />
                                        <div className="flex-grow-1">
                                            <h6 className="mb-2 text-warning">
                                                {pendingOverrideAction.isApproveOverride ? 'Override Rejection' : 'Override Approval'}
                                            </h6>
                                            <p className="mb-0">
                                                {pendingOverrideAction.isApproveOverride &&
                                                    "You are about to override a rejected payroll run. This will approve the payroll and trigger the next steps in the payroll process."
                                                }
                                                {pendingOverrideAction.isRejectOverride &&
                                                    "You are about to override an approved payroll run. This will reject the payroll and revert it to calculated status."
                                                }
                                            </p>
                                        </div>
                                    </div>
                                </Alert>

                                <Card className="mb-4 border-0 shadow-sm">
                                    <CardHeader className="bg-light border-0">
                                        <h6 className="mb-0 d-flex align-items-center">
                                            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                                            Payroll Run Details
                                        </h6>
                                    </CardHeader>
                                    <CardBody>
                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Run Name</small>
                                                    <strong>{pendingOverrideAction.approval.payroll_run_name}</strong>
                                                </div>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Company</small>
                                                    <span>{pendingOverrideAction.approval.company_name}</span>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Pay Period</small>
                                                    <span>{pendingOverrideAction.approval.pay_period_name}</span>
                                                </div>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Current Status</small>
                                                    <Badge bg={getStatusBadge(pendingOverrideAction.approval.status)}>
                                                        {pendingOverrideAction.approval.status}
                                                    </Badge>
                                                </div>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>

                                {/* Impact Information */}
                                <Card className="mb-4 border-0" style={{ backgroundColor: '#f8f9fa' }}>
                                    <CardBody>
                                        <h6 className="mb-3 d-flex align-items-center">
                                            <IconifyIcon icon="solar:info-circle-broken" className="me-2 text-primary" />
                                            What happens when you override?
                                        </h6>
                                        <Row>
                                            <Col md={6}>
                                                <div className="d-flex align-items-start mb-3">
                                                    <div className="rounded-circle bg-primary bg-opacity-10 p-1 me-2 mt-1">
                                                        <IconifyIcon icon="solar:shield-check-broken" className="text-primary" style={{ fontSize: '14px' }} />
                                                    </div>
                                                    <div>
                                                        <small className="fw-medium d-block">Override Authority</small>
                                                        <small className="text-muted">Your decision overrides current status</small>
                                                    </div>
                                                </div>
                                                <div className="d-flex align-items-start mb-3">
                                                    <div className="rounded-circle bg-info bg-opacity-10 p-1 me-2 mt-1">
                                                        <IconifyIcon icon="solar:bell-broken" className="text-info" style={{ fontSize: '14px' }} />
                                                    </div>
                                                    <div>
                                                        <small className="fw-medium d-block">Automatic Notification</small>
                                                        <small className="text-muted">HR team gets instant notification</small>
                                                    </div>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                {pendingOverrideAction.isApproveOverride && (
                                                    <div className="d-flex align-items-start mb-3">
                                                        <div className="rounded-circle bg-success bg-opacity-10 p-1 me-2 mt-1">
                                                            <IconifyIcon icon="solar:dollar-minimalistic-broken" className="text-success" style={{ fontSize: '14px' }} />
                                                        </div>
                                                        <div>
                                                            <small className="fw-medium d-block">Financial Processing</small>
                                                            <small className="text-muted">Payroll becomes ready for payment</small>
                                                        </div>
                                                    </div>
                                                )}
                                                <div className="d-flex align-items-start">
                                                    <div className="rounded-circle bg-warning bg-opacity-10 p-1 me-2 mt-1">
                                                        <IconifyIcon icon="solar:history-broken" className="text-warning" style={{ fontSize: '14px' }} />
                                                    </div>
                                                    <div>
                                                        <small className="fw-medium d-block">Audit Trail</small>
                                                        <small className="text-muted">Action logged for compliance</small>
                                                    </div>
                                                </div>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>

                                {/* Status Change Visualization */}
                                <div className="text-center mb-4">
                                    <div className="d-flex align-items-center justify-content-center">
                                        <Badge bg={getStatusBadge(pendingOverrideAction.approval.status)} className="px-3 py-2">
                                            Current: {pendingOverrideAction.approval.status}
                                        </Badge>
                                        <IconifyIcon icon="solar:arrow-right-broken" className="mx-3 text-muted" />
                                        <Badge
                                            bg={pendingOverrideAction.isApproveOverride ? 'success' : 'danger'}
                                            className="px-3 py-2"
                                        >
                                            New: {pendingOverrideAction.isApproveOverride ? 'Approved' : 'Rejected'}
                                        </Badge>
                                    </div>
                                </div>

                                <Alert variant="light" className="border mb-0">
                                    <div className="d-flex align-items-start">
                                        <IconifyIcon icon="solar:lightbulb-broken" className="me-2 mt-1 text-primary" />
                                        <div>
                                            <small className="fw-medium d-block mb-1">Please confirm your decision</small>
                                            <small className="text-muted">
                                                As a highest-layer approver, you have the authority to make this decision.
                                                Please ensure this override is necessary and justified.
                                            </small>
                                        </div>
                                    </div>
                                </Alert>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer className="border-0 pt-0">
                        <AppButton
                            variant="outline-secondary"
                            onClick={handleOverrideCancelled}
                            className="px-4"
                        >
                            <IconifyIcon icon="solar:close-circle-broken" className="me-2" />
                            Cancel
                        </AppButton>
                        <AppButton
                            variant={pendingOverrideAction?.isApproveOverride ? "success" : "danger"}
                            onClick={handleOverrideConfirmed}
                            className="px-4"
                        >
                            <IconifyIcon
                                icon={pendingOverrideAction?.isApproveOverride ? "solar:check-circle-broken" : "solar:close-circle-broken"}
                                className="me-2"
                            />
                            {pendingOverrideAction?.isApproveOverride ? "Proceed to Approve" : "Proceed to Reject"}
                        </AppButton>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default PayrollApprovalPage;