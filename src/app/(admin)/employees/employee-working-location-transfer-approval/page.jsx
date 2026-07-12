'use client';

import PageTitle from '@/components/ui/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, InputGroup, Alert, Badge, Table, Spinner, Modal } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import formatDate from '@/utils/formatDate';

// Approval Details Section Component
const ApprovalDetailsSection = ({ approvals, showApprovalDetails, toggleApprovalDetails }) => {
    if (!approvals || approvals.length === 0) return null;

    return (
        <div className="mb-4">
            <AppButton
                variant="outline-primary"
                size="sm"
                onClick={toggleApprovalDetails}
                className="d-flex align-items-center w-100 justify-content-between"
            >
                <span>
                    <IconifyIcon
                        icon={showApprovalDetails ? "solar:alt-arrow-up-broken" : "solar:alt-arrow-down-broken"}
                        className="me-2"
                    />
                    {showApprovalDetails ? 'Hide' : 'Show'} Complete Approval Workflow
                </span>
                <Badge bg="info">{approvals.length} {approvals.length === 1 ? 'Layer' : 'Layers'}</Badge>
            </AppButton>

            {showApprovalDetails && (
                <Card className="mt-3 border">
                    <CardBody className="p-0">
                        <div className="table-responsive">
                            <Table className="mb-0" hover>
                                <thead className="table-light">
                                    <tr>
                                        <th className="px-3 py-3">Layer</th>
                                        <th className="px-3 py-3">Signatories</th>
                                        <th className="px-3 py-3">Status</th>
                                        <th className="px-3 py-3">Action By</th>
                                        <th className="px-3 py-3">Action Date</th>
                                        <th className="px-3 py-3">Comments</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {approvals.map((approval, index) => (
                                        <tr key={index}>
                                            <td className="px-3 py-3">
                                                <div className="d-flex align-items-center">
                                                    <div
                                                        className="bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-2"
                                                        style={{
 width: '32px',
height: '32px',
minWidth: '32px' 
}}
                                                    >
                                                        <span className="text-primary fw-semibold small">
                                                            {approval.layer_number}
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <div className="fw-medium">{approval.layer_name}</div>
                                                        <small className="text-muted">{approval.layer_type}</small>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-3 py-3">
                                                <div className="d-flex flex-column gap-1">
                                                    {approval.all_signatories && approval.all_signatories.map((signatory, idx) => (
                                                        <div key={idx} className="small">
                                                            <div className="fw-medium text-dark">{signatory.employee_name}</div>
                                                            <div className="text-muted">
                                                                {signatory.employee_id} • {signatory.designation}
                                                            </div>
                                                        </div>
                                                    ))}
                                                    <Badge bg="secondary" className="align-self-start">
                                                        {approval.total_signatories} {approval.total_signatories === 1 ? 'Signatory' : 'Signatories'}
                                                    </Badge>
                                                </div>
                                            </td>
                                            <td className="px-3 py-3">
                                                <Badge
                                                    bg={
                                                        approval.layer_status === 'Approved' ? 'success' :
                                                            approval.layer_status === 'Rejected' ? 'danger' :
                                                                approval.layer_status === 'Pending' ? 'warning' :
                                                                    'secondary'
                                                    }
                                                    className="px-2 py-1"
                                                >
                                                    {approval.layer_status}
                                                </Badge>
                                            </td>
                                            <td className="px-3 py-3">
                                                <div className="text-muted small">
                                                    {approval.action_by
                                                        ? (typeof approval.action_by === 'object'
                                                            ? `${approval.action_by.employee_id} - ${approval.action_by.employee_name}`
                                                            : approval.action_by)
                                                        : '—'}
                                                </div>
                                            </td>
                                            <td className="px-3 py-3">
                                                <div className="text-muted small">
                                                    {approval.action_date ? new Date(approval.action_date).toLocaleString('en-US', {
                                                        year: 'numeric',
                                                        month: 'short',
                                                        day: 'numeric',
                                                        hour: '2-digit',
                                                        minute: '2-digit'
                                                    }) : '—'}
                                                </div>
                                            </td>
                                            <td className="px-3 py-3">
                                                <div className="text-muted small">
                                                    {approval.comments
                                                        ? (typeof approval.comments === 'object' && Object.keys(approval.comments).length === 0
                                                            ? '—'
                                                            : (typeof approval.comments === 'string' ? approval.comments : JSON.stringify(approval.comments)))
                                                        : '—'}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        </div>
                    </CardBody>
                </Card>
            )}
        </div>
    );
};

const EmployeeWorkingLocationTransferApprovalsPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // ✅ PERMISSIONS: Hook for employee-working-location-transfer-approval permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('employee-working-location-transfer-approval', ['view', 'approve', 'reject', 'override']);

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

    // Single Approval View States
    const router = useRouter();
    const searchParams = useSearchParams();
    const [singleViewMode, setSingleViewMode] = useState(false);
    const [singleApprovalId, setSingleApprovalId] = useState(null);
    const [singleApprovalData, setSingleApprovalData] = useState(null);
    const [notFound, setNotFound] = useState(false);

    // State Management
    const [allApprovals, setAllApprovals] = useState([]);
    const [pendingApprovals, setPendingApprovals] = useState([]);
    const [showApprovalDetails, setShowApprovalDetails] = useState(false);
    const [canOverride, setCanOverride] = useState(false);

    const [canApproveOrRejectMap, setCanApproveOrRejectMap] = useState({});
    const [isCheckingPermissions, setIsCheckingPermissions] = useState({});
    const [showOverrideActionModal, setShowOverrideActionModal] = useState(false);
    const [overrideDecision, setOverrideDecision] = useState('');

    const [detailedApprovalData, setDetailedApprovalData] = useState(null);
    const [loadingDetailedData, setLoadingDetailedData] = useState(false);

    // Loading states
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Filter States
    const [selectedStatus, setSelectedStatus] = useState('pending');
    const [searchTerm, setSearchTerm] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal States
    const [showApprovalModal, setShowApprovalModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [selectedApproval, setSelectedApproval] = useState(null);
    const [approvalAction, setApprovalAction] = useState(''); // 'approve' or 'reject'
    const [comments, setComments] = useState('');
    const [modalError, setModalError] = useState('');

    // Override Confirmation Modal States
    const [showOverrideModal, setShowOverrideModal] = useState(false);
    const [pendingOverrideAction, setPendingOverrideAction] = useState(null);

    // Initialize and URL parameter handling
    useEffect(() => {
        const approvalId = searchParams.get('id');
        if (approvalId) {
            setSingleViewMode(true);
            setSingleApprovalId(approvalId);
        }
    }, [searchParams]);

    // Batch check if user can approve or reject multiple approvals
    const checkCanApproveOrRejectBatch = useCallback(async (approvals) => {
        const results = {};

        await Promise.all(
            approvals.map(async (approval) => {
                try {
                    setIsCheckingPermissions(prev => ({
 ...prev,
[approval.id]: true 
}));
                    const response = await fetch(
                        `${API_BASE_URL}/api/employee/employee-working-location-transfer-signatory-approval-layer/${approval.id}/can-approve-or-reject/`,
                        {
                            method: 'GET',
                            headers: {
                                'Content-Type': 'application/json',
                                'Authorization': `Bearer ${API_TOKEN}`,
                            },
                        }
                    );

                    if (response.ok) {
                        const data = await response.json();
                        results[approval.id] = data.success === 'true';
                    } else {
                        results[approval.id] = false;
                    }
                } catch (error) {
                    console.error(`Error checking approval permissions for ${approval.id}:`, error);
                    results[approval.id] = false;
                } finally {
                    setIsCheckingPermissions(prev => ({
 ...prev,
[approval.id]: false 
}));
                }
            })
        );

        setCanApproveOrRejectMap(results);
    }, [API_BASE_URL, API_TOKEN]);

    // Fetch all approvals
    const fetchApprovals = useCallback(async () => {
        try {
            setLoading(true);
            const response = await fetch(
                `${API_BASE_URL}/api/employee/employee-working-location-transfer-signatory-approval-layer/fetch-signatory-request/`,
                {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${API_TOKEN}`,
                    },
                }
            );

            if (!response.ok) {
                throw new Error('Failed to fetch approvals');
            }

            const data = await response.json();
            setAllApprovals(data || []);
            setPendingApprovals(data?.filter(item => item.status === 'Pending') || []);

            // Check permissions for all approvals if user has manage permission
            if (data && data.length > 0 && uiPermissions.canManage && (uiPermissions.canApprove || uiPermissions.canReject)) {
                await checkCanApproveOrRejectBatch(data);
            }
        } catch (error) {
            console.error('Error fetching approvals:', error);
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, checkCanApproveOrRejectBatch, uiPermissions.canApprove, uiPermissions.canManage, uiPermissions.canReject]);

    // Fetch can override status
    const fetchCanOverride = useCallback(async () => {
        try {
            const response = await fetch(
                `${API_BASE_URL}/api/employee/employee-working-location-transfer-signatory-approval-layer/can-override/`,
                {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${API_TOKEN}`,
                    },
                }
            );

            if (!response.ok) {
                throw new Error('Failed to fetch override status');
            }

            const data = await response.json();
            setCanOverride(data.can_override === 'true');
        } catch (error) {
            console.error('Error fetching override status:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);



    // Fetch single approval for direct link access
    const fetchSingleApproval = useCallback(async (approvalId) => {
        try {
            setLoading(true);
            const response = await fetch(
                `${API_BASE_URL}/api/employee/employee-working-location-transfer-signatory-approval-layer/${approvalId}/fetch-request/`,
                {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${API_TOKEN}`,
                    },
                }
            );

            if (!response.ok) {
                throw new Error('Failed to fetch approval');
            }

            const data = await response.json();
            const approval = data?.[0] || null;

            if (approval) {
                setSingleApprovalData(approval);
                setNotFound(false);

                // Check permissions after fetching
                if (uiPermissions.canManage && (uiPermissions.canApprove || uiPermissions.canReject)) {
                    await checkCanApproveOrRejectBatch([approval]);
                }
                if (uiPermissions.canOverride) {
                    await fetchCanOverride();
                }
            } else {
                setNotFound(true);
            }
        } catch (error) {
            console.error('Error fetching single approval:', error);
            setNotFound(true);
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, checkCanApproveOrRejectBatch, fetchCanOverride, uiPermissions.canApprove, uiPermissions.canManage, uiPermissions.canOverride, uiPermissions.canReject]);

    // Fetch data on mount and when singleViewMode changes
    useEffect(() => {
        if (!permissionsLoading) {
            if (singleViewMode && singleApprovalId) {
                fetchSingleApproval(singleApprovalId);
            } else {
                fetchApprovals();
                if (uiPermissions.canOverride) {
                    fetchCanOverride();
                }
            }
        }
    }, [permissionsLoading, singleViewMode, singleApprovalId, uiPermissions.canOverride, fetchApprovals, fetchSingleApproval, fetchCanOverride]);

    // Check if user can approve or reject
    const checkCanApproveOrReject = async (approvalId) => {
        try {
            const response = await fetch(
                `${API_BASE_URL}/api/employee/employee-working-location-transfer-signatory-approval-layer/${approvalId}/can-approve-or-reject/`,
                {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${API_TOKEN}`,
                    },
                }
            );

            if (!response.ok) {
                return false;
            }

            const data = await response.json();
            return data.success === 'true';
        } catch (error) {
            console.error('Error checking approval permissions:', error);
            return false;
        }
    };

    // Handle approval actions
    const handleApprove = async (approval) => {
        const canAct = canApproveOrRejectMap[approval.id];

        // If can act directly (has permission and not override)
        if (canAct) {
            setSelectedApproval(approval);
            setApprovalAction('approve');
            setComments('');
            setModalError('');
            setShowApprovalModal(true);
        } else {
            setModalError('You do not have permission to approve this request at this time.');
        }
    };

    const handleReject = async (approval) => {
        const canAct = canApproveOrRejectMap[approval.id];

        // If can act directly (has permission and not override)
        if (canAct) {
            setSelectedApproval(approval);
            setApprovalAction('reject');
            setComments('');
            setModalError('');
            setShowApprovalModal(true);
        } else {
            setModalError('You do not have permission to reject this request at this time.');
        }
    };


    // Handle override action
    const handleOverride = (approval) => {
        setSelectedApproval(approval);
        if (approval.status === 'Approved') {
            setOverrideDecision('Rejected');
        } else if (approval.status === 'Rejected') {
            setOverrideDecision('Approved');
        } else {
            setOverrideDecision('');
        }
        setComments('');
        setModalError('');
        setShowOverrideActionModal(true);
    };

    // Handle override decision change
    const handleOverrideDecisionChange = (decision) => {
        setOverrideDecision(decision);
    };

    // Handle override submit
    const handleOverrideSubmit = async () => {
        if (!comments.trim()) {
            setModalError('Comments are required when overriding a request.');
            return;
        }

        try {
            setSubmitting(true);
            setModalError('');

            const endpoint = `${API_BASE_URL}/api/employee/employee-working-location-transfer-signatory-approval-layer/${selectedApproval.id}/override/`;

            const payload = {
                status: overrideDecision,
                comments: comments
            };

            const response = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(payload),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || `Failed to override request`);
            }

            setShowOverrideActionModal(false);
            setSelectedApproval(null);
            setComments('');

            if (singleViewMode) {
                fetchSingleApproval(singleApprovalId);
            } else {
                fetchApprovals();
            }

        } catch (error) {
            console.error(`Error overriding request:`, error);
            setModalError(error.message || `Failed to override request. Please try again.`);
        } finally {
            setSubmitting(false);
        }
    };

    // Handle override confirmation
    const handleOverrideConfirmed = () => {
        setShowOverrideModal(false);
        setSelectedApproval(pendingOverrideAction.approval);
        setApprovalAction(pendingOverrideAction.action);
        setComments('');
        setModalError('');
        setShowApprovalModal(true);
        setPendingOverrideAction(null);
    };

    const handleOverrideCancelled = () => {
        setShowOverrideModal(false);
        setPendingOverrideAction(null);
    };

    // Submit approval/rejection
    const handleSubmitApproval = async () => {
        if (approvalAction === 'reject' && !comments.trim()) {
            setModalError('Comments are required when rejecting a request.');
            return;
        }

        try {
            setSubmitting(true);
            setModalError('');

            // Use normal approve/reject endpoint (not override)
            const endpoint = `${API_BASE_URL}/api/employee/employee-working-location-transfer-signatory-approval-layer/${selectedApproval.id}/${approvalAction}/`;
            const payload = { comments: comments };

            const response = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(payload),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || `Failed to ${approvalAction} request`);
            }

            // Success - refresh data and close modal
            setShowApprovalModal(false);
            setSelectedApproval(null);
            setComments('');

            if (singleViewMode) {
                fetchSingleApproval(singleApprovalId);
            } else {
                fetchApprovals();
            }

        } catch (error) {
            console.error(`Error ${approvalAction}ing request:`, error);
            setModalError(error.message || `Failed to ${approvalAction} request. Please try again.`);
        } finally {
            setSubmitting(false);
        }
    };

    // Handle view details
    const handleViewDetails = (approval) => {
        setSelectedApproval(approval);
        setShowDetailsModal(true);
        setShowApprovalDetails(false);
    };

    // Toggle approval details
    const toggleApprovalDetails = () => {
        setShowApprovalDetails(!showApprovalDetails);
    };

    // Get status badge variant
    const getStatusBadgeVariant = (status) => {
        switch (status?.toLowerCase()) {
            case 'approved':
                return 'success';
            case 'rejected':
                return 'danger';
            case 'pending':
                return 'warning';
            case 'cancelled':
                return 'secondary';
            default:
                return 'secondary';
        }
    };

    const handleSeeAll = () => {
        router.push('/employees/employee-working-location-transfer-approval');
        setSingleViewMode(false);
        setSingleApprovalId(null);
        setSingleApprovalData(null);
        setNotFound(false);
    };

    // Filter approvals based on selected status and search term
    const filteredApprovals = useMemo(() => {
        let approvals = selectedStatus === 'pending' ? pendingApprovals : allApprovals;

        // Filter by search term
        if (searchTerm) {
            const searchLower = searchTerm.toLowerCase();
            approvals = approvals.filter(approval =>
                approval.transfer_request_details?.employee_full_name?.toLowerCase().includes(searchLower) ||
                approval.transfer_request_details?.employee_id?.toLowerCase().includes(searchLower) ||
                approval.transfer_request_details?.current_working_location?.toLowerCase().includes(searchLower) ||
                approval.transfer_request_details?.tranferred_location?.toLowerCase().includes(searchLower) ||
                approval.company_name?.toLowerCase().includes(searchLower)
            );
        }

        // Filter by status if not in pending mode
        if (selectedStatus !== 'pending') {
            approvals = approvals.filter(approval => {
                if (selectedStatus === 'all') return true;
                return approval.status?.toLowerCase() === selectedStatus.toLowerCase();
            });
        }

        return approvals;
    }, [allApprovals, pendingApprovals, selectedStatus, searchTerm]);

    // Pagination
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = filteredApprovals.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(filteredApprovals.length / itemsPerPage);

    const paginate = (pageNumber) => setCurrentPage(pageNumber);

    // If permissions are still loading
    if (permissionsLoading) {
        return (
            <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
                <Spinner animation="border" variant="primary" />
            </div>
        );
    }

    // Single View Mode
    if (singleViewMode) {
        if (loading) {
            return (
                <PageAccessGuard featureName="employee-working-location-transfer-approval" requiredAction="view">
                    <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
                        <Spinner animation="border" variant="primary" />
                    </div>
                </PageAccessGuard>
            );
        }

        if (notFound) {
            return (
                <PageAccessGuard featureName="employee-working-location-transfer-approval" requiredAction="view">
                    <div className="container py-5">
                        <Alert variant="warning">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                            Transfer approval request not found.
                        </Alert>
                        <AppButton variant="primary" onClick={handleSeeAll}>
                            <IconifyIcon icon="solar:arrow-left-broken" className="me-2" />
                            Back to Approvals
                        </AppButton>
                    </div>
                </PageAccessGuard>
            );
        }

        return (
            <PageAccessGuard featureName="employee-working-location-transfer-approval" requiredAction="view">
                <Row>
                    <Col>
                        <Card className="shadow">
                            <CardHeader>
                                <Row className="align-items-center">
                                    <Col>
                                        <CardTitle className="mb-0 d-flex align-items-center flex-col justify-content-between">
                                            <div>
                                                <IconifyIcon icon="solar:map-point-wave-bold-duotone" className="me-2 text-primary" />
                                                Transfer Approval Details
                                            </div>
                                            <div className="d-flex align-items-center gap-2">
                                                {canOverride && (
                                                    <Badge bg="danger" className="px-3 py-2">
                                                        <IconifyIcon icon="solar:shield-check-broken" className="me-1" />
                                                        Override Available
                                                    </Badge>
                                                )}
                                                <AppButton
                                                    variant="outline-secondary"
                                                    className="shadow-sm"
                                                    onClick={handleSeeAll}
                                                >
                                                    <IconifyIcon icon="solar:arrow-left-broken" className="me-2" />
                                                    Back to All Approvals
                                                </AppButton>
                                            </div>
                                        </CardTitle>
                                    </Col>
                                </Row>

                            </CardHeader>
                            <CardBody>
                                {singleApprovalData && (
                                    <>
                                        {/* Main Transfer Information Card */}
                                        <Table responsive hover className="mb-0">
                                            <thead className="table-light">
                                                <tr>
                                                    <th className="px-3 py-3">Employee</th>
                                                    <th className="px-3 py-3">Company</th>
                                                    <th className="px-3 py-3">Current Location</th>
                                                    <th className="px-3 py-3">Transfer To</th>
                                                    <th className="px-3 py-3">Transfer Date</th>
                                                    <th className="px-3 py-3">Status</th>
                                                    <th className="px-3 py-3">Current Layer</th>
                                                    <th className="px-3 py-3 text-center">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                <tr key={singleApprovalData.id}>
                                                    <td className="px-3 py-3">
                                                        <div>
                                                            <strong>{singleApprovalData.transfer_request_details?.employee_full_name}</strong>
                                                        </div>
                                                        <div className="small text-muted">
                                                            ID: {singleApprovalData.transfer_request_details?.employee_id}
                                                        </div>
                                                    </td>
                                                    <td className="px-3 py-3">
                                                        <div className="small">
                                                            {singleApprovalData.company_name}
                                                        </div>
                                                    </td>
                                                    <td className="px-3 py-3">
                                                        <Badge bg="secondary" className="text-wrap">
                                                            {singleApprovalData.transfer_request_details?.current_working_location}
                                                        </Badge>
                                                    </td>
                                                    <td className="px-3 py-3">
                                                        <Badge bg="primary" className="text-wrap">
                                                            {singleApprovalData.transfer_request_details?.tranferred_location}
                                                        </Badge>
                                                    </td>
                                                    <td className="px-3 py-3">
                                                        {formatDate(singleApprovalData.transfer_request_details?.transfer_date)}
                                                    </td>
                                                    <td className="px-3 py-3">
                                                        <Badge bg={getStatusBadgeVariant(singleApprovalData.status)}>
                                                            {singleApprovalData.status}
                                                        </Badge>
                                                    </td>
                                                    <td className="px-3 py-3">
                                                        <Badge bg="info">
                                                            Layer {singleApprovalData.signatory_layer_number}
                                                        </Badge>
                                                    </td>
                                                    <td className="px-3 py-3 text-center">
                                                        <AppButton
                                                            variant="outline-primary"
                                                            className="me-1"
                                                            onClick={() => handleViewDetails(singleApprovalData)}
                                                        >
                                                            <IconifyIcon icon="solar:eye-broken" />
                                                        </AppButton>

                                                        {uiPermissions.canManage && (
                                                            <>
                                                                {/* Show Approve/Reject buttons only if user has permission and can act */}
                                                                {(uiPermissions.canApprove || uiPermissions.canReject) && singleApprovalData.status === "Pending" && canApproveOrRejectMap[singleApprovalData.id] && (
                                                                    <>
                                                                        {uiPermissions.canApprove && (
                                                                            <AppButton
                                                                                variant="outline-success"
                                                                                className="me-1"
                                                                                onClick={() => handleApprove(singleApprovalData)}
                                                                                disabled={isCheckingPermissions[singleApprovalData.id]}
                                                                            >
                                                                                <IconifyIcon icon="solar:check-circle-broken" />
                                                                            </AppButton>
                                                                        )}
                                                                        {uiPermissions.canReject && (
                                                                            <AppButton
                                                                                variant="outline-danger"
                                                                                className="me-1"
                                                                                onClick={() => handleReject(singleApprovalData)}
                                                                                disabled={isCheckingPermissions[singleApprovalData.id]}
                                                                            >
                                                                                <IconifyIcon icon="solar:close-circle-broken" />
                                                                            </AppButton>
                                                                        )}
                                                                    </>
                                                                )}

                                                                {/* Show Override button if user has override permission */}
                                                                {uiPermissions.canOverride && canOverride && (
                                                                    <AppButton
                                                                        variant="outline-warning"
                                                                        onClick={() => handleOverride(singleApprovalData)}
                                                                    >
                                                                        <IconifyIcon icon="solar:shield-check-broken" />
                                                                    </AppButton>
                                                                )}
                                                            </>
                                                        )}
                                                    </td>
                                                </tr>
                                            </tbody>
                                        </Table>
                                    </>
                                )}

                                {/* MODALS - Moved outside conditional rendering */}
                                {singleApprovalData && (
                                    <>
                                        {/* Details Modal */}
                                        <Modal show={showDetailsModal} onHide={() => setShowDetailsModal(false)} size="xl" centered scrollable>
                                            <Modal.Header closeButton className="border-bottom">
                                                <Modal.Title>
                                                    <IconifyIcon icon="solar:map-point-wave-bold-duotone" className="me-2 text-primary" />
                                                    Transfer Request Details
                                                </Modal.Title>
                                            </Modal.Header>
                                            <Modal.Body className="p-0">
                                                {selectedApproval && (
                                                    <div className="p-4">
                                                        {/* Main Transfer Information Card */}
                                                        <Card className="border mb-4 shadow-sm">
                                                            <CardHeader className="bg-light">
                                                                <h6 className="mb-0">
                                                                    <IconifyIcon icon="solar:user-bold-duotone" className="me-2 text-primary" />
                                                                    Transfer Information
                                                                </h6>
                                                            </CardHeader>
                                                            <CardBody>
                                                                <Row className="mb-3">
                                                                    <Col md={6}>
                                                                        <div className="mb-3">
                                                                            <label className="small text-muted d-block mb-1">Employee Name</label>
                                                                            <div className="fw-semibold">{selectedApproval.transfer_request_details?.employee_full_name}</div>
                                                                        </div>
                                                                        <div className="mb-3">
                                                                            <label className="small text-muted d-block mb-1">Employee ID</label>
                                                                            <div className="fw-semibold">{selectedApproval.transfer_request_details?.employee_id}</div>
                                                                        </div>
                                                                        <div className="mb-3">
                                                                            <label className="small text-muted d-block mb-1">Company</label>
                                                                            <div className="fw-semibold">{selectedApproval.company_name}</div>
                                                                        </div>
                                                                        <div className="mb-3">
                                                                            <label className="small text-muted d-block mb-1">Status</label>
                                                                            <Badge bg={getStatusBadgeVariant(selectedApproval.status)} className="px-3 py-2">
                                                                                {selectedApproval.status}
                                                                            </Badge>
                                                                        </div>
                                                                    </Col>
                                                                    <Col md={6}>
                                                                        <div className="mb-3">
                                                                            <label className="small text-muted d-block mb-1">Current Location</label>
                                                                            <Badge bg="secondary" className="fs-6 fw-normal px-3 py-2">
                                                                                <IconifyIcon icon="solar:map-point-bold" className="me-1" />
                                                                                {selectedApproval.transfer_request_details?.current_working_location}
                                                                            </Badge>
                                                                        </div>
                                                                        <div className="mb-3">
                                                                            <label className="small text-muted d-block mb-1">Transfer To</label>
                                                                            <Badge bg="primary" className="fs-6 fw-normal px-3 py-2">
                                                                                <IconifyIcon icon="solar:map-point-bold" className="me-1" />
                                                                                {selectedApproval.transfer_request_details?.tranferred_location}
                                                                            </Badge>
                                                                        </div>
                                                                        <div className="mb-3">
                                                                            <label className="small text-muted d-block mb-1">Transfer Date</label>
                                                                            <div className="fw-semibold">
                                                                                {formatDate(selectedApproval.transfer_request_details?.transfer_date)}
                                                                            </div>
                                                                        </div>
                                                                    </Col>
                                                                    <Col md={12}>
                                                                        <div className="mb-0">
                                                                            <label className="small text-muted d-block mb-1">Reason for Transfer</label>
                                                                            <div className="fw-normal">
                                                                                {selectedApproval.transfer_request_details?.reason || 'N/A'}
                                                                            </div>
                                                                        </div>
                                                                    </Col>
                                                                </Row>

                                                                {/* Current Layer Signatories */}
                                                                {selectedApproval.signatory_details && selectedApproval.signatory_details.length > 0 && (
                                                                    <div className="mt-4 pt-3 border-top">
                                                                        <label className="small text-muted d-block mb-2">
                                                                            <IconifyIcon icon="solar:users-group-rounded-bold-duotone" className="me-1" />
                                                                            Current Layer Signatories
                                                                        </label>
                                                                        <div className="d-flex flex-wrap gap-2">
                                                                            {selectedApproval.signatory_details.map((signatory, idx) => (
                                                                                <div key={idx} className="bg-light border rounded p-2">
                                                                                    <div className="fw-medium small">{signatory.name}</div>
                                                                                    <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                                                                                        {signatory.employee_id} • {signatory.designation}
                                                                                    </div>
                                                                                </div>
                                                                            ))}
                                                                        </div>
                                                                    </div>
                                                                )}
                                                            </CardBody>
                                                        </Card>

                                                        {/* Approval Workflow Details */}
                                                        {selectedApproval.approvals && selectedApproval.approvals.length > 0 && (
                                                            <ApprovalDetailsSection
                                                                approvals={selectedApproval.approvals}
                                                                showApprovalDetails={showApprovalDetails}
                                                                toggleApprovalDetails={toggleApprovalDetails}
                                                            />
                                                        )}

                                                        {/* Metadata */}
                                                        <Card className="border shadow-sm">
                                                            <CardBody className="bg-light">
                                                                <Row className="small">
                                                                    <Col md={6}>
                                                                        <div className="text-muted">Created: {formatDate(selectedApproval.created_at)}</div>
                                                                    </Col>
                                                                    <Col md={6} className="text-md-end">
                                                                        <div className="text-muted">Last Updated: {formatDate(selectedApproval.updated_at)}</div>
                                                                    </Col>
                                                                </Row>
                                                            </CardBody>
                                                        </Card>
                                                    </div>
                                                )}
                                            </Modal.Body>
                                            <Modal.Footer className="border-top">
                                                {selectedApproval && uiPermissions.canManage && selectedApproval.status_display === 'Pending' && (
                                                    <>
                                                        <AppButton
                                                            variant="success"
                                                            onClick={() => {
                                                                setShowDetailsModal(false);
                                                                handleApprove(selectedApproval);
                                                            }}
                                                            disabled={!uiPermissions.canApprove}
                                                            className="px-4"
                                                        >
                                                            <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                                                            Approve
                                                        </AppButton>
                                                        <AppButton
                                                            variant="danger"
                                                            onClick={() => {
                                                                setShowDetailsModal(false);
                                                                handleReject(selectedApproval);
                                                            }}
                                                            disabled={!uiPermissions.canReject}
                                                            className="px-4"
                                                        >
                                                            <IconifyIcon icon="solar:close-circle-broken" className="me-2" />
                                                            Reject
                                                        </AppButton>
                                                    </>
                                                )}
                                                <AppButton variant="secondary" onClick={() => setShowDetailsModal(false)} className="px-4">
                                                    Close
                                                </AppButton>
                                            </Modal.Footer>
                                        </Modal>

                                        {/* Approval/Rejection Modal */}
                                        <Modal show={showApprovalModal} onHide={() => !submitting && setShowApprovalModal(false)} size="lg" centered scrollable>
                                            <Modal.Header closeButton={!submitting} className="border-bottom">
                                                <Modal.Title>
                                                    <IconifyIcon
                                                        icon={approvalAction === 'approve' ? "solar:check-circle-broken" : "solar:close-circle-broken"}
                                                        className={`me-2 ${approvalAction === 'approve' ? 'text-success' : 'text-danger'}`}
                                                    />
                                                    {approvalAction === 'approve' ? 'Approve' : 'Reject'} Transfer Request
                                                </Modal.Title>
                                            </Modal.Header>
                                            <Modal.Body>
                                                {/* Copy the full body content from main view approval modal */}
                                                {modalError && (
                                                    <Alert variant="danger" onClose={() => setModalError('')} dismissible className="mb-3">
                                                        <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                                        {modalError}
                                                    </Alert>
                                                )}

                                                {selectedApproval && (
                                                    <>
                                                        <Alert variant={approvalAction === 'approve' ? "success" : "warning"} className="mb-4">
                                                            <div className="d-flex align-items-start">
                                                                <IconifyIcon
                                                                    icon={approvalAction === 'approve' ? "solar:info-circle-broken" : "solar:warning-broken"}
                                                                    className="me-2 mt-1 fs-5"
                                                                />
                                                                <div>
                                                                    <strong className="d-block mb-1">
                                                                        {approvalAction === 'approve'
                                                                            ? 'You are about to approve this transfer request.'
                                                                            : 'You are about to reject this transfer request.'}
                                                                    </strong>
                                                                    <small className="text-muted">
                                                                        {approvalAction === 'approve'
                                                                            ? 'This will move the request to the next approval layer or mark it as approved if this is the final layer.'
                                                                            : 'This action will immediately reject the transfer request and notify all relevant parties.'}
                                                                    </small>
                                                                </div>
                                                            </div>
                                                        </Alert>

                                                        {/* Transfer Request Summary */}
                                                        <Card className="border mb-4 shadow-sm">
                                                            <CardHeader className="bg-light">
                                                                <h6 className="mb-0">
                                                                    <IconifyIcon icon="solar:document-text-bold-duotone" className="me-2 text-primary" />
                                                                    Transfer Request Summary
                                                                </h6>
                                                            </CardHeader>
                                                            <CardBody>
                                                                <Row>
                                                                    <Col md={6}>
                                                                        <div className="mb-2">
                                                                            <small className="text-muted d-block">Employee</small>
                                                                            <div className="fw-semibold">
                                                                                {selectedApproval.transfer_request_details?.employee_full_name}
                                                                            </div>
                                                                            <small className="text-muted">
                                                                                {selectedApproval.transfer_request_details?.employee_id}
                                                                            </small>
                                                                        </div>
                                                                        <div className="mb-2">
                                                                            <small className="text-muted d-block">Company</small>
                                                                            <div>{selectedApproval.company_name}</div>
                                                                        </div>
                                                                    </Col>
                                                                    <Col md={6}>
                                                                        <div className="mb-2">
                                                                            <small className="text-muted d-block">From Location</small>
                                                                            <Badge bg="secondary" className="fs-6 fw-normal">
                                                                                {selectedApproval.transfer_request_details?.current_working_location}
                                                                            </Badge>
                                                                        </div>
                                                                        <div className="mb-2">
                                                                            <small className="text-muted d-block">To Location</small>
                                                                            <Badge bg="primary" className="fs-6 fw-normal">
                                                                                {selectedApproval.transfer_request_details?.tranferred_location}
                                                                            </Badge>
                                                                        </div>
                                                                    </Col>
                                                                </Row>

                                                                {/* Current Layer Info */}
                                                                <div className="mt-3 pt-3 border-top">
                                                                    <small className="text-muted d-block mb-2">Current Approval Layer</small>
                                                                    <Badge bg="info" className="px-3 py-2">
                                                                        Layer {selectedApproval.signatory_layer_number}
                                                                    </Badge>
                                                                </div>
                                                            </CardBody>
                                                        </Card>

                                                        {/* Approval Workflow Details */}
                                                        {selectedApproval.approvals && selectedApproval.approvals.length > 0 && (
                                                            <ApprovalDetailsSection
                                                                approvals={selectedApproval.approvals}
                                                                showApprovalDetails={showApprovalDetails}
                                                                toggleApprovalDetails={toggleApprovalDetails}
                                                            />
                                                        )}

                                                        {/* Comments Section */}
                                                        <Form.Group className="mb-3">
                                                            <Form.Label className="fw-semibold">
                                                                <IconifyIcon icon="solar:chat-round-line-bold-duotone" className="me-2 text-primary" />
                                                                Comments {approvalAction === 'reject' && <span className="text-danger">*</span>}
                                                            </Form.Label>
                                                            <Form.Control
                                                                as="textarea"
                                                                rows={4}
                                                                value={comments}
                                                                onChange={(e) => setComments(e.target.value)}
                                                                placeholder={
                                                                    approvalAction === 'approve'
                                                                        ? 'Add any comments or notes (optional)...'
                                                                        : 'Please provide a detailed reason for rejection...'
                                                                }
                                                                disabled={submitting}
                                                                className="shadow-sm"
                                                            />
                                                            {approvalAction === 'reject' && (
                                                                <Form.Text className="text-muted">
                                                                    <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                                                    Comments are required when rejecting a request. The employee will be notified with your comments.
                                                                </Form.Text>
                                                            )}
                                                        </Form.Group>
                                                    </>
                                                )}
                                            </Modal.Body>
                                            <Modal.Footer className="border-top">
                                                <AppButton
                                                    variant="secondary"
                                                    onClick={() => setShowApprovalModal(false)}
                                                    disabled={submitting}
                                                    className="px-4"
                                                >
                                                    <IconifyIcon icon="solar:close-circle-broken" className="me-2" />
                                                    Cancel
                                                </AppButton>
                                                <AppButton
                                                    variant={approvalAction === 'approve' ? "success" : "danger"}
                                                    onClick={handleSubmitApproval}
                                                    disabled={submitting || (approvalAction === 'reject' && !comments.trim())}
                                                    className="px-4"
                                                >
                                                    {submitting ? (
                                                        <>
                                                            <Spinner animation="border" size="sm" className="me-2" />
                                                            {approvalAction === 'approve' ? 'Approving...' : 'Rejecting...'}
                                                        </>
                                                    ) : (
                                                        <>
                                                            <IconifyIcon
                                                                icon={approvalAction === 'approve' ? "solar:check-circle-broken" : "solar:close-circle-broken"}
                                                                className="me-2"
                                                            />
                                                            {approvalAction === 'approve' ? 'Confirm Approval' : 'Confirm Rejection'}
                                                        </>
                                                    )}
                                                </AppButton>
                                            </Modal.Footer>
                                        </Modal>

                                        {/* Override Action Selection Modal */}
                                        <Modal show={showOverrideActionModal} onHide={() => !submitting && setShowOverrideActionModal(false)} size="lg" centered>
                                            <Modal.Header closeButton={!submitting} className="border-bottom">
                                                <Modal.Title>
                                                    <IconifyIcon icon="solar:shield-warning-broken" className="me-2 text-warning" />
                                                    Override Transfer Request
                                                </Modal.Title>
                                            </Modal.Header>
                                            <Modal.Body>
                                                {modalError && (
                                                    <Alert variant="danger" onClose={() => setModalError('')} dismissible className="mb-3">
                                                        <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                                        {modalError}
                                                    </Alert>
                                                )}

                                                {selectedApproval && (
                                                    <>
                                                        <Alert variant="warning" className="mb-4">
                                                            <div className="d-flex align-items-start">
                                                                <IconifyIcon icon="solar:danger-triangle-broken" className="me-2 mt-1 fs-4" />
                                                                <div>
                                                                    <strong className="d-block mb-2">Important: Override Action</strong>
                                                                    <p className="mb-0 small">
                                                                        You are about to override the normal approval workflow. This action will bypass
                                                                        all pending layers and apply your decision immediately. This override will be
                                                                        recorded in the audit log.
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        </Alert>

                                                        {/* Transfer Request Details */}
                                                        <Card className="border mb-4 shadow-sm">
                                                            <CardHeader className="bg-light">
                                                                <h6 className="mb-0">
                                                                    <IconifyIcon icon="solar:document-text-bold-duotone" className="me-2 text-primary" />
                                                                    Transfer Request Details
                                                                </h6>
                                                            </CardHeader>
                                                            <CardBody>
                                                                <Row>
                                                                    <Col md={6}>
                                                                        <div className="mb-2">
                                                                            <small className="text-muted d-block">Employee</small>
                                                                            <div className="fw-semibold">
                                                                                {selectedApproval.transfer_request_details?.employee_full_name}
                                                                            </div>
                                                                            <small className="text-muted">
                                                                                {selectedApproval.transfer_request_details?.employee_id}
                                                                            </small>
                                                                        </div>
                                                                    </Col>
                                                                    <Col md={6}>
                                                                        <div className="mb-2">
                                                                            <small className="text-muted d-block">From Location</small>
                                                                            <Badge bg="secondary" className="fs-6 fw-normal">
                                                                                {selectedApproval.transfer_request_details?.current_working_location}
                                                                            </Badge>
                                                                        </div>
                                                                        <div className="mb-2">
                                                                            <small className="text-muted d-block">To Location</small>
                                                                            <Badge bg="primary" className="fs-6 fw-normal">
                                                                                {selectedApproval.transfer_request_details?.tranferred_location}
                                                                            </Badge>
                                                                        </div>
                                                                    </Col>
                                                                </Row>

                                                                <div className="mt-3 pt-3 border-top">
                                                                    <small className="text-muted d-block mb-2">Current Status</small>
                                                                    <Badge bg={getStatusBadgeVariant(selectedApproval.status)} className="px-3 py-2">
                                                                        {selectedApproval.status}
                                                                    </Badge>
                                                                </div>
                                                            </CardBody>
                                                        </Card>

                                                        {/* Override Decision Selection */}
                                                        <Form.Group className="mb-3">
                                                            <Form.Label className="fw-semibold">
                                                                <IconifyIcon icon="solar:shield-check-broken" className="me-2 text-warning" />
                                                                Override Decision <span className="text-danger">*</span>
                                                            </Form.Label>
                                                            <div className="d-flex gap-3">
                                                                <Form.Check
                                                                    type="radio"
                                                                    id="override-approve"
                                                                    name="overrideDecision"
                                                                    label={
                                                                        <span className="d-flex align-items-center">
                                                                            <IconifyIcon icon="solar:check-circle-broken" className="me-2 text-success" />
                                                                            <strong>Approve</strong>
                                                                        </span>
                                                                    }
                                                                    checked={overrideDecision === 'Approved' && selectedApproval.status !== 'Approved'}
                                                                    onChange={() => handleOverrideDecisionChange('Approved')}
                                                                    disabled={submitting || selectedApproval.status === 'Approved'}
                                                                    className="p-3"
                                                                    style={{ flex: 1 }}
                                                                />
                                                                <Form.Check
                                                                    type="radio"
                                                                    id="override-reject"
                                                                    name="overrideDecision"
                                                                    label={
                                                                        <span className="d-flex align-items-center">
                                                                            <IconifyIcon icon="solar:close-circle-broken" className="me-2 text-danger" />
                                                                            <strong>Reject</strong>
                                                                        </span>
                                                                    }
                                                                    checked={overrideDecision === 'Rejected' && selectedApproval.status !== 'Rejected'}
                                                                    onChange={() => handleOverrideDecisionChange('Rejected')}
                                                                    disabled={submitting || selectedApproval.status === 'Rejected'}
                                                                    className="p-3"
                                                                    style={{ flex: 1 }}
                                                                />
                                                            </div>
                                                        </Form.Group>

                                                        {/* Comments Section */}
                                                        <Form.Group className="mb-3">
                                                            <Form.Label className="fw-semibold">
                                                                <IconifyIcon icon="solar:chat-round-line-bold-duotone" className="me-2 text-primary" />
                                                                Override Comments <span className="text-danger">*</span>
                                                            </Form.Label>
                                                            <Form.Control
                                                                as="textarea"
                                                                rows={4}
                                                                value={comments}
                                                                onChange={(e) => setComments(e.target.value)}
                                                                placeholder="Please provide a detailed reason for this override action..."
                                                                disabled={submitting}
                                                                className="shadow-sm"
                                                            />
                                                            <Form.Text className="text-muted">
                                                                <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                                                Comments are required when overriding. All relevant parties will be notified with your comments.
                                                            </Form.Text>
                                                        </Form.Group>

                                                        {/* Impact Information */}
                                                        <Card className="border mb-0">
                                                            <CardHeader className="bg-info bg-opacity-10">
                                                                <h6 className="mb-0 text-info">
                                                                    <IconifyIcon icon="solar:info-circle-bold-duotone" className="me-2" />
                                                                    What will happen
                                                                </h6>
                                                            </CardHeader>
                                                            <CardBody>
                                                                <ul className="mb-0 ps-3">
                                                                    <li className="mb-2">Bypass all pending approval layers</li>
                                                                    <li className="mb-2">
                                                                        {overrideDecision === 'Approved'
                                                                            ? 'Immediately approve the entire transfer request'
                                                                            : 'Immediately reject the transfer request'}
                                                                    </li>
                                                                    <li className="mb-2">Record this action in the audit trail with your user ID</li>
                                                                    <li className="mb-0">Notify all relevant parties of this override decision</li>
                                                                </ul>
                                                            </CardBody>
                                                        </Card>
                                                    </>
                                                )}
                                            </Modal.Body>
                                            <Modal.Footer className="border-top">
                                                <AppButton
                                                    variant="secondary"
                                                    onClick={() => setShowOverrideActionModal(false)}
                                                    disabled={submitting}
                                                    className="px-4"
                                                >
                                                    <IconifyIcon icon="solar:close-circle-broken" className="me-2" />
                                                    Cancel
                                                </AppButton>
                                                <AppButton
                                                    variant={overrideDecision === 'Approved' ? "success" : "danger"}
                                                    onClick={handleOverrideSubmit}
                                                    disabled={submitting || !comments.trim()}
                                                    className="px-4"
                                                >
                                                    {submitting ? (
                                                        <>
                                                            <Spinner animation="border" size="sm" className="me-2" />
                                                            Processing Override...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <IconifyIcon
                                                                icon={overrideDecision === 'Approved' ? "solar:check-circle-broken" : "solar:close-circle-broken"}
                                                                className="me-2"
                                                            />
                                                            Confirm Override & {overrideDecision === 'Approved' ? 'Approve' : 'Reject'}
                                                        </>
                                                    )}
                                                </AppButton>
                                            </Modal.Footer>
                                        </Modal>
                                    </>
                                )}
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </PageAccessGuard>
        );
    }

    // Main List View
    return (
        <PageAccessGuard featureName="employee-working-location-transfer-approval" requiredAction="view">
            <>
                <PageTitle
                    title="Employee Working Location Transfer Approvals"
                    subName="Employee"
                />

                <Row>
                    <Col>
                        <Card className="shadow">
                            <CardHeader className="border-bottom py-3">
                                <Row className="align-items-center">
                                    <Col>
                                        <CardTitle className="mb-0 d-flex align-items-center">
                                            <div
                                                className="bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-3"
                                                style={{
 width: '48px',
height: '48px' 
}}
                                            >
                                                <IconifyIcon icon="solar:map-point-wave-bold-duotone" className="text-primary fs-4" />
                                            </div>
                                            <div>
                                                <h5 className="mb-0">Transfer Approval Requests</h5>
                                                <small className="text-muted">Manage employee location transfer approvals</small>
                                            </div>
                                        </CardTitle>
                                    </Col>
                                </Row>
                            </CardHeader>

                            <CardBody className="p-4">
                                {/* Filters */}
                                <Row className="mb-4">
                                    <Col md={4}>
                                        <Form.Group>
                                            <Form.Label className="fw-semibold">
                                                Status Filter
                                            </Form.Label>
                                            <Form.Select
                                                value={selectedStatus}
                                                onChange={(e) => {
                                                    setSelectedStatus(e.target.value);
                                                    setCurrentPage(1);
                                                }}
                                                className="shadow"
                                            >
                                                <option value="pending">Pending Only</option>
                                                <option value="all">All Requests</option>
                                                <option value="approved">Approved</option>
                                                <option value="rejected">Rejected</option>
                                                <option value="cancelled">Cancelled</option>
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>

                                    <Col md={8}>
                                        <Form.Group>
                                            <Form.Label className="fw-semibold">
                                                Search
                                            </Form.Label>
                                            <InputGroup className="shadow">
                                                <InputGroup.Text className="">
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search by employee name, ID, location, or company..."
                                                    value={searchTerm}
                                                    onChange={(e) => {
                                                        setSearchTerm(e.target.value);
                                                        setCurrentPage(1);
                                                    }}
                                                />
                                                {searchTerm && (
                                                    <AppButton
                                                        variant="outline-secondary"
                                                        onClick={() => {
                                                            setSearchTerm('');
                                                            setCurrentPage(1);
                                                        }}
                                                    >
                                                        <IconifyIcon icon="solar:close-circle-broken" />
                                                    </AppButton>
                                                )}
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {/* Results Summary */}
                                <div className="d-flex justify-content-between align-items-center mb-3 p-3 bg-light rounded-3 border">
                                    <div className="d-flex align-items-center gap-2">
                                        <IconifyIcon icon="solar:clipboard-list-bold-duotone" className="text-primary fs-4" />
                                        <div>
                                            <Badge bg="primary" className="me-2 px-3 py-2">
                                                {filteredApprovals.length} {filteredApprovals.length === 1 ? 'Request' : 'Requests'}
                                            </Badge>
                                            {selectedStatus === 'pending' && (
                                                <Badge bg="warning" className="px-3 py-2">
                                                    <IconifyIcon icon="solar:clock-circle-bold" className="me-1" />
                                                    Pending Approvals
                                                </Badge>
                                            )}
                                        </div>
                                    </div>
                                    {canOverride && (
                                        <Badge bg="danger" className="px-3 py-2">
                                            <IconifyIcon icon="solar:shield-check-broken" className="me-1" />
                                            Override Available
                                        </Badge>
                                    )}
                                </div>

                                {/* Approvals Table */}
                                {loading ? (
                                    <div className="text-center py-5">
                                        <div className="mb-3">
                                            <Spinner animation="border" variant="primary" style={{
 width: '3rem',
height: '3rem' 
}} />
                                        </div>
                                        <h5 className="text-muted">Loading approvals...</h5>
                                        <p className="text-muted small">Please wait while we fetch the transfer approval requests</p>
                                    </div>
                                ) : filteredApprovals.length === 0 ? (
                                    <div className="text-center py-5">
                                        <div className="mb-4">
                                            <div
                                                className="bg-primary bg-opacity-10 rounded-circle d-inline-flex align-items-center justify-content-center mb-3"
                                                style={{
 width: '80px',
height: '80px' 
}}
                                            >
                                                <IconifyIcon icon="solar:inbox-line-broken" className="text-primary" style={{ fontSize: '3rem' }} />
                                            </div>
                                        </div>
                                        <h5 className="mb-2">No transfer approval requests found</h5>
                                        <p className="text-muted">
                                            {searchTerm
                                                ? 'Try adjusting your search criteria or filters'
                                                : selectedStatus === 'pending'
                                                    ? 'There are no pending transfer approval requests at the moment'
                                                    : 'No transfer requests match the selected filters'}
                                        </p>
                                        {searchTerm && (
                                            <AppButton
                                                variant="outline-primary"
                                                size="sm"
                                                onClick={() => {
                                                    setSearchTerm('');
                                                    setCurrentPage(1);
                                                }}
                                                className="mt-2"
                                            >
                                                <IconifyIcon icon="solar:refresh-broken" className="me-2" />
                                                Clear Search
                                            </AppButton>
                                        )}
                                    </div>
                                ) : (
                                    <>
                                        <Table responsive hover className="mb-0">
                                            <thead className="table-light">
                                                <tr>
                                                    <th className="px-3 py-3">Employee</th>
                                                    <th className="px-3 py-3">Company</th>
                                                    <th className="px-3 py-3">Current Location</th>
                                                    <th className="px-3 py-3">Transfer To</th>
                                                    <th className="px-3 py-3">Transfer Date</th>
                                                    <th className="px-3 py-3">Status</th>
                                                    <th className="px-3 py-3">Current Layer</th>
                                                    <th className="px-3 py-3 text-center">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentItems.map((approval) => (
                                                    <tr key={approval.id}>
                                                        <td className="px-3 py-3">
                                                            <div>
                                                                <strong>{approval.transfer_request_details?.employee_full_name}</strong>
                                                            </div>
                                                            <div className="small text-muted">
                                                                ID: {approval.transfer_request_details?.employee_id}
                                                            </div>
                                                        </td>
                                                        <td className="px-3 py-3">
                                                            <div className="small">
                                                                {approval.company_name}
                                                            </div>
                                                        </td>
                                                        <td className="px-3 py-3">
                                                            <Badge bg="secondary" className="text-wrap">
                                                                {approval.transfer_request_details?.current_working_location}
                                                            </Badge>
                                                        </td>
                                                        <td className="px-3 py-3">
                                                            <Badge bg="primary" className="text-wrap">
                                                                {approval.transfer_request_details?.tranferred_location}
                                                            </Badge>
                                                        </td>
                                                        <td className="px-3 py-3">
                                                            {formatDate(approval.transfer_request_details?.transfer_date)}
                                                        </td>
                                                        <td className="px-3 py-3">
                                                            <Badge bg={getStatusBadgeVariant(approval.status)}>
                                                                {approval.status}
                                                            </Badge>
                                                        </td>
                                                        <td className="px-3 py-3">
                                                            <Badge bg="info">
                                                                Layer {approval.signatory_layer_number}
                                                            </Badge>
                                                        </td>
                                                        <td className="px-3 py-3 text-center">
                                                            <AppButton
                                                                variant="outline-primary"
                                                                className="me-1"
                                                                onClick={() => handleViewDetails(approval)}
                                                            >
                                                                <IconifyIcon icon="solar:eye-broken" />
                                                            </AppButton>

                                                            {uiPermissions.canManage && (
                                                                <>
                                                                    {/* Show Approve/Reject buttons only if user has permission and can act */}
                                                                    {(uiPermissions.canApprove || uiPermissions.canReject) && approval.status === "Pending" && canApproveOrRejectMap[approval.id] && (
                                                                        <>
                                                                            {uiPermissions.canApprove && (
                                                                                <AppButton
                                                                                    variant="outline-success"
                                                                                    className="me-1"
                                                                                    onClick={() => handleApprove(approval)}
                                                                                    disabled={isCheckingPermissions[approval.id]}
                                                                                >
                                                                                    <IconifyIcon icon="solar:check-circle-broken" />
                                                                                </AppButton>
                                                                            )}
                                                                            {uiPermissions.canReject && (
                                                                                <AppButton
                                                                                    variant="outline-danger"
                                                                                    className="me-1"
                                                                                    onClick={() => handleReject(approval)}
                                                                                    disabled={isCheckingPermissions[approval.id]}
                                                                                >
                                                                                    <IconifyIcon icon="solar:close-circle-broken" />
                                                                                </AppButton>
                                                                            )}
                                                                        </>
                                                                    )}

                                                                    {/* Show Override button if user has override permission */}
                                                                    {uiPermissions.canOverride && canOverride && (
                                                                        <AppButton
                                                                            variant="outline-warning"
                                                                            onClick={() => handleOverride(approval)}
                                                                        >
                                                                            <IconifyIcon icon="solar:shield-check-broken" />
                                                                        </AppButton>
                                                                    )}
                                                                </>
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </Table>

                                        {/* Pagination */}
                                        {totalPages > 1 && (
                                            <Card className="border-top mt-0">
                                                <CardBody className="py-3">
                                                    <div className="d-flex justify-content-between align-items-center">
                                                        <div className="text-muted small">
                                                            Showing <strong>{indexOfFirstItem + 1}</strong> to <strong>{Math.min(indexOfLastItem, filteredApprovals.length)}</strong> of <strong>{filteredApprovals.length}</strong> entries
                                                        </div>
                                                        <div className="d-flex gap-1">
                                                            <AppButton
                                                                variant="outline-primary"
                                                                size="sm"
                                                                onClick={() => paginate(currentPage - 1)}
                                                                disabled={currentPage === 1}
                                                                className="d-flex align-items-center"
                                                            >
                                                                <IconifyIcon icon="solar:alt-arrow-left-broken" />
                                                            </AppButton>
                                                            {[...Array(totalPages)].map((_, index) => {
                                                                // Show first page, last page, current page, and pages around current
                                                                const pageNumber = index + 1;
                                                                if (
                                                                    pageNumber === 1 ||
                                                                    pageNumber === totalPages ||
                                                                    (pageNumber >= currentPage - 1 && pageNumber <= currentPage + 1)
                                                                ) {
                                                                    return (
                                                                        <AppButton
                                                                            key={pageNumber}
                                                                            variant={currentPage === pageNumber ? "primary" : "outline-primary"}
                                                                            size="sm"
                                                                            onClick={() => paginate(pageNumber)}
                                                                            style={{ minWidth: '36px' }}
                                                                        >
                                                                            {pageNumber}
                                                                        </AppButton>
                                                                    );
                                                                } else if (
                                                                    pageNumber === currentPage - 2 ||
                                                                    pageNumber === currentPage + 2
                                                                ) {
                                                                    return <span key={pageNumber} className="px-1">...</span>;
                                                                }
                                                                return null;
                                                            })}
                                                            <AppButton
                                                                variant="outline-primary"
                                                                size="sm"
                                                                onClick={() => paginate(currentPage + 1)}
                                                                disabled={currentPage === totalPages}
                                                                className="d-flex align-items-center"
                                                            >
                                                                <IconifyIcon icon="solar:alt-arrow-right-broken" />
                                                            </AppButton>
                                                        </div>
                                                    </div>
                                                </CardBody>
                                            </Card>
                                        )}
                                    </>
                                )}
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* Details Modal */}
                <Modal show={showDetailsModal} onHide={() => setShowDetailsModal(false)} size="xl" centered scrollable>
                    <Modal.Header closeButton className="border-bottom">
                        <Modal.Title>
                            <IconifyIcon icon="solar:map-point-wave-bold-duotone" className="me-2 text-primary" />
                            Transfer Request Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body className="p-0">
                        {selectedApproval && (
                            <div className="p-4">
                                {/* Main Transfer Information Card */}
                                <Card className="border mb-4 shadow-sm">
                                    <CardHeader className="bg-light">
                                        <h6 className="mb-0">
                                            <IconifyIcon icon="solar:user-bold-duotone" className="me-2 text-primary" />
                                            Transfer Information
                                        </h6>
                                    </CardHeader>
                                    <CardBody>
                                        <Row className="mb-3">
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="small text-muted d-block mb-1">Employee Name</label>
                                                    <div className="fw-semibold">{selectedApproval.transfer_request_details?.employee_full_name}</div>
                                                </div>
                                                <div className="mb-3">
                                                    <label className="small text-muted d-block mb-1">Employee ID</label>
                                                    <div className="fw-semibold">{selectedApproval.transfer_request_details?.employee_id}</div>
                                                </div>
                                                <div className="mb-3">
                                                    <label className="small text-muted d-block mb-1">Company</label>
                                                    <div className="fw-semibold">{selectedApproval.company_name}</div>
                                                </div>
                                                <div className="mb-3">
                                                    <label className="small text-muted d-block mb-1">Status</label>
                                                    <Badge bg={getStatusBadgeVariant(selectedApproval.status)} className="px-3 py-2">
                                                        {selectedApproval.status}
                                                    </Badge>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="small text-muted d-block mb-1">Current Location</label>
                                                    <Badge bg="secondary" className="fs-6 fw-normal px-3 py-2">
                                                        <IconifyIcon icon="solar:map-point-bold" className="me-1" />
                                                        {selectedApproval.transfer_request_details?.current_working_location}
                                                    </Badge>
                                                </div>
                                                <div className="mb-3">
                                                    <label className="small text-muted d-block mb-1">Transfer To</label>
                                                    <Badge bg="primary" className="fs-6 fw-normal px-3 py-2">
                                                        <IconifyIcon icon="solar:map-point-bold" className="me-1" />
                                                        {selectedApproval.transfer_request_details?.tranferred_location}
                                                    </Badge>
                                                </div>
                                                <div className="mb-3">
                                                    <label className="small text-muted d-block mb-1">Transfer Date</label>
                                                    <div className="fw-semibold">
                                                        {formatDate(selectedApproval.transfer_request_details?.transfer_date)}
                                                    </div>
                                                </div>
                                            </Col>
                                            <Col md={12}>
                                                <div className="mb-0">
                                                    <label className="small text-muted d-block mb-1">Reason for Transfer</label>
                                                    <div className="fw-normal">
                                                        {selectedApproval.transfer_request_details?.reason || 'N/A'}
                                                    </div>
                                                </div>
                                            </Col>
                                        </Row>

                                        {/* Current Layer Signatories */}
                                        {selectedApproval.signatory_details && selectedApproval.signatory_details.length > 0 && (
                                            <div className="mt-4 pt-3 border-top">
                                                <label className="small text-muted d-block mb-2">
                                                    <IconifyIcon icon="solar:users-group-rounded-bold-duotone" className="me-1" />
                                                    Current Layer Signatories
                                                </label>
                                                <div className="d-flex flex-wrap gap-2">
                                                    {selectedApproval.signatory_details.map((signatory, idx) => (
                                                        <div key={idx} className="bg-light border rounded p-2">
                                                            <div className="fw-medium small">{signatory.name}</div>
                                                            <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                                                                {signatory.employee_id} • {signatory.designation}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </CardBody>
                                </Card>

                                {/* Approval Workflow Details */}
                                {selectedApproval.approvals && selectedApproval.approvals.length > 0 && (
                                    <ApprovalDetailsSection
                                        approvals={selectedApproval.approvals}
                                        showApprovalDetails={showApprovalDetails}
                                        toggleApprovalDetails={toggleApprovalDetails}
                                    />
                                )}

                                {/* Metadata */}
                                <Card className="border shadow-sm">
                                    <CardBody className="bg-light">
                                        <Row className="small">
                                            <Col md={6}>
                                                <div className="text-muted">Created: {formatDate(selectedApproval.created_at)}</div>
                                            </Col>
                                            <Col md={6} className="text-md-end">
                                                <div className="text-muted">Last Updated: {formatDate(selectedApproval.updated_at)}</div>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer className="border-top">
                        {selectedApproval && uiPermissions.canManage && (
                            <>
                                {/* Show Approve/Reject buttons only if user has permission and can act */}
                                {(uiPermissions.canApprove || uiPermissions.canReject) && selectedApproval.status === "Pending" && canApproveOrRejectMap[selectedApproval.id] && (
                                    <>
                                        {uiPermissions.canApprove && (
                                            <AppButton
                                                variant="success"
                                                onClick={() => {
                                                    setShowDetailsModal(false);
                                                    handleApprove(selectedApproval);
                                                }}
                                                disabled={isCheckingPermissions[selectedApproval.id]}
                                                className="px-4"
                                            >
                                                <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                                                Approve
                                            </AppButton>
                                        )}
                                        {uiPermissions.canReject && (
                                            <AppButton
                                                variant="danger"
                                                onClick={() => {
                                                    setShowDetailsModal(false);
                                                    handleReject(selectedApproval);
                                                }}
                                                disabled={isCheckingPermissions[selectedApproval.id]}
                                                className="px-4"
                                            >
                                                <IconifyIcon icon="solar:close-circle-broken" className="me-2" />
                                                Reject
                                            </AppButton>
                                        )}
                                    </>
                                )}

                                {/* Show Override button if user has override permission */}
                                {uiPermissions.canOverride && canOverride && (
                                    <AppButton
                                        variant="warning"
                                        onClick={() => {
                                            setShowDetailsModal(false);
                                            handleOverride(selectedApproval);
                                        }}
                                        className="px-4"
                                    >
                                        <IconifyIcon icon="solar:shield-check-broken" className="me-2" />
                                        Override
                                    </AppButton>
                                )}
                            </>
                        )}
                        <AppButton variant="secondary" onClick={() => setShowDetailsModal(false)} className="px-4">
                            Close
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Approval/Rejection Modal */}
                <Modal show={showApprovalModal} onHide={() => !submitting && setShowApprovalModal(false)} size="lg" centered scrollable>
                    <Modal.Header closeButton={!submitting} className="border-bottom">
                        <Modal.Title>
                            <IconifyIcon
                                icon={approvalAction === 'approve' ? "solar:check-circle-broken" : "solar:close-circle-broken"}
                                className={`me-2 ${approvalAction === 'approve' ? 'text-success' : 'text-danger'}`}
                            />
                            {approvalAction === 'approve' ? 'Approve' : 'Reject'} Transfer Request
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {modalError && (
                            <Alert variant="danger" onClose={() => setModalError('')} dismissible className="mb-3">
                                <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                {modalError}
                            </Alert>
                        )}

                        {selectedApproval && (
                            <>
                                <Alert variant={approvalAction === 'approve' ? "success" : "warning"} className="mb-4">
                                    <div className="d-flex align-items-start">
                                        <IconifyIcon
                                            icon={approvalAction === 'approve' ? "solar:info-circle-broken" : "solar:warning-broken"}
                                            className="me-2 mt-1 fs-5"
                                        />
                                        <div>
                                            <strong className="d-block mb-1">
                                                {approvalAction === 'approve'
                                                    ? 'You are about to approve this transfer request.'
                                                    : 'You are about to reject this transfer request.'}
                                            </strong>
                                            <small className="text-muted">
                                                {approvalAction === 'approve'
                                                    ? 'This will move the request to the next approval layer or mark it as approved if this is the final layer.'
                                                    : 'This action will immediately reject the transfer request and notify all relevant parties.'}
                                            </small>
                                        </div>
                                    </div>
                                </Alert>

                                {/* Transfer Request Summary */}
                                <Card className="border mb-4 shadow-sm">
                                    <CardHeader className="bg-light">
                                        <h6 className="mb-0">
                                            <IconifyIcon icon="solar:document-text-bold-duotone" className="me-2 text-primary" />
                                            Transfer Request Summary
                                        </h6>
                                    </CardHeader>
                                    <CardBody>
                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Employee</small>
                                                    <div className="fw-semibold">
                                                        {selectedApproval.transfer_request_details?.employee_full_name}
                                                    </div>
                                                    <small className="text-muted">
                                                        {selectedApproval.transfer_request_details?.employee_id}
                                                    </small>
                                                </div>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Company</small>
                                                    <div>{selectedApproval.company_name}</div>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">From Location</small>
                                                    <Badge bg="secondary" className="fs-6 fw-normal">
                                                        {selectedApproval.transfer_request_details?.current_working_location}
                                                    </Badge>
                                                </div>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">To Location</small>
                                                    <Badge bg="primary" className="fs-6 fw-normal">
                                                        {selectedApproval.transfer_request_details?.tranferred_location}
                                                    </Badge>
                                                </div>
                                            </Col>
                                        </Row>

                                        {/* Current Layer Info */}
                                        <div className="mt-3 pt-3 border-top">
                                            <small className="text-muted d-block mb-2">Current Approval Layer</small>
                                            <Badge bg="info" className="px-3 py-2">
                                                Layer {selectedApproval.signatory_layer_number}
                                            </Badge>
                                        </div>
                                    </CardBody>
                                </Card>

                                {/* Approval Workflow Details */}
                                {selectedApproval.approvals && selectedApproval.approvals.length > 0 && (
                                    <ApprovalDetailsSection
                                        approvals={selectedApproval.approvals}
                                        showApprovalDetails={showApprovalDetails}
                                        toggleApprovalDetails={toggleApprovalDetails}
                                    />
                                )}

                                {/* Comments Section */}
                                <Form.Group className="mb-3">
                                    <Form.Label className="fw-semibold">
                                        <IconifyIcon icon="solar:chat-round-line-bold-duotone" className="me-2 text-primary" />
                                        Comments {approvalAction === 'reject' && <span className="text-danger">*</span>}
                                    </Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={4}
                                        value={comments}
                                        onChange={(e) => setComments(e.target.value)}
                                        placeholder={
                                            approvalAction === 'approve'
                                                ? 'Add any comments or notes (optional)...'
                                                : 'Please provide a detailed reason for rejection...'
                                        }
                                        disabled={submitting}
                                        className="shadow-sm"
                                    />
                                    {approvalAction === 'reject' && (
                                        <Form.Text className="text-muted">
                                            <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                            Comments are required when rejecting a request. The employee will be notified with your comments.
                                        </Form.Text>
                                    )}
                                </Form.Group>
                            </>
                        )}
                    </Modal.Body>
                    <Modal.Footer className="border-top">
                        <AppButton
                            variant="secondary"
                            onClick={() => setShowApprovalModal(false)}
                            disabled={submitting}
                            className="px-4"
                        >
                            <IconifyIcon icon="solar:close-circle-broken" className="me-2" />
                            Cancel
                        </AppButton>
                        <AppButton
                            variant={approvalAction === 'approve' ? "success" : "danger"}
                            onClick={handleSubmitApproval}
                            disabled={submitting || (approvalAction === 'reject' && !comments.trim())}
                            className="px-4"
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    {approvalAction === 'approve' ? 'Approving...' : 'Rejecting...'}
                                </>
                            ) : (
                                <>
                                    <IconifyIcon
                                        icon={approvalAction === 'approve' ? "solar:check-circle-broken" : "solar:close-circle-broken"}
                                        className="me-2"
                                    />
                                    {approvalAction === 'approve' ? 'Confirm Approval' : 'Confirm Rejection'}
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Override Action Selection Modal */}
                <Modal show={showOverrideActionModal} onHide={() => !submitting && setShowOverrideActionModal(false)} size="lg" centered>
                    <Modal.Header closeButton={!submitting} className="border-bottom">
                        <Modal.Title>
                            <IconifyIcon icon="solar:shield-warning-broken" className="me-2 text-warning" />
                            Override Transfer Request
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {modalError && (
                            <Alert variant="danger" onClose={() => setModalError('')} dismissible className="mb-3">
                                <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                {modalError}
                            </Alert>
                        )}

                        {selectedApproval && (
                            <>
                                <Alert variant="warning" className="mb-4">
                                    <div className="d-flex align-items-start">
                                        <IconifyIcon icon="solar:danger-triangle-broken" className="me-2 mt-1 fs-4" />
                                        <div>
                                            <strong className="d-block mb-2">Important: Override Action</strong>
                                            <p className="mb-0 small">
                                                You are about to override the normal approval workflow. This action will bypass
                                                all pending layers and apply your decision immediately. This override will be
                                                recorded in the audit log.
                                            </p>
                                        </div>
                                    </div>
                                </Alert>

                                {/* Transfer Request Details */}
                                <Card className="border mb-4 shadow-sm">
                                    <CardHeader className="bg-light">
                                        <h6 className="mb-0">
                                            <IconifyIcon icon="solar:document-text-bold-duotone" className="me-2 text-primary" />
                                            Transfer Request Details
                                        </h6>
                                    </CardHeader>
                                    <CardBody>
                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Employee</small>
                                                    <div className="fw-semibold">
                                                        {selectedApproval.transfer_request_details?.employee_full_name}
                                                    </div>
                                                    <small className="text-muted">
                                                        {selectedApproval.transfer_request_details?.employee_id}
                                                    </small>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">From Location</small>
                                                    <Badge bg="secondary" className="fs-6 fw-normal">
                                                        {selectedApproval.transfer_request_details?.current_working_location}
                                                    </Badge>
                                                </div>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">To Location</small>
                                                    <Badge bg="primary" className="fs-6 fw-normal">
                                                        {selectedApproval.transfer_request_details?.tranferred_location}
                                                    </Badge>
                                                </div>
                                            </Col>
                                        </Row>

                                        <div className="mt-3 pt-3 border-top">
                                            <small className="text-muted d-block mb-2">Current Status</small>
                                            <Badge bg={getStatusBadgeVariant(selectedApproval.status)} className="px-3 py-2">
                                                {selectedApproval.status}
                                            </Badge>
                                        </div>
                                    </CardBody>
                                </Card>

                                {/* Override Decision Selection */}
                                <Form.Group className="mb-3">
                                    <Form.Label className="fw-semibold">
                                        <IconifyIcon icon="solar:shield-check-broken" className="me-2 text-warning" />
                                        Override Decision <span className="text-danger">*</span>
                                    </Form.Label>
                                    <div className="d-flex gap-3">
                                        <Form.Check
                                            type="radio"
                                            id="override-approve"
                                            name="overrideDecision"
                                            label={
                                                <span className="d-flex align-items-center">
                                                    <IconifyIcon icon="solar:check-circle-broken" className="me-2 text-success" />
                                                    <strong>Approve</strong>
                                                </span>
                                            }
                                            checked={overrideDecision === 'Approved' && selectedApproval.status !== 'Approved'}
                                            onChange={() => handleOverrideDecisionChange('Approved')}
                                            disabled={submitting || selectedApproval.status === 'Approved'}
                                            className="p-3"
                                            style={{ flex: 1 }}
                                        />
                                        <Form.Check
                                            type="radio"
                                            id="override-reject"
                                            name="overrideDecision"
                                            label={
                                                <span className="d-flex align-items-center">
                                                    <IconifyIcon icon="solar:close-circle-broken" className="me-2 text-danger" />
                                                    <strong>Reject</strong>
                                                </span>
                                            }
                                            checked={overrideDecision === 'Rejected' && selectedApproval.status !== 'Rejected'}
                                            onChange={() => handleOverrideDecisionChange('Rejected')}
                                            disabled={submitting || selectedApproval.status === 'Rejected'}
                                            className="p-3"
                                            style={{ flex: 1 }}
                                        />
                                    </div>
                                </Form.Group>

                                {/* Comments Section */}
                                <Form.Group className="mb-3">
                                    <Form.Label className="fw-semibold">
                                        <IconifyIcon icon="solar:chat-round-line-bold-duotone" className="me-2 text-primary" />
                                        Override Comments <span className="text-danger">*</span>
                                    </Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={4}
                                        value={comments}
                                        onChange={(e) => setComments(e.target.value)}
                                        placeholder="Please provide a detailed reason for this override action..."
                                        disabled={submitting}
                                        className="shadow-sm"
                                    />
                                    <Form.Text className="text-muted">
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                        Comments are required when overriding. All relevant parties will be notified with your comments.
                                    </Form.Text>
                                </Form.Group>

                                {/* Impact Information */}
                                <Card className="border mb-0">
                                    <CardHeader className="bg-info bg-opacity-10">
                                        <h6 className="mb-0 text-info">
                                            <IconifyIcon icon="solar:info-circle-bold-duotone" className="me-2" />
                                            What will happen
                                        </h6>
                                    </CardHeader>
                                    <CardBody>
                                        <ul className="mb-0 ps-3">
                                            <li className="mb-2">Bypass all pending approval layers</li>
                                            <li className="mb-2">
                                                {overrideDecision === 'Approved'
                                                    ? 'Immediately approve the entire transfer request'
                                                    : 'Immediately reject the transfer request'}
                                            </li>
                                            <li className="mb-2">Record this action in the audit trail with your user ID</li>
                                            <li className="mb-0">Notify all relevant parties of this override decision</li>
                                        </ul>
                                    </CardBody>
                                </Card>
                            </>
                        )}
                    </Modal.Body>
                    <Modal.Footer className="border-top">
                        <AppButton
                            variant="secondary"
                            onClick={() => setShowOverrideActionModal(false)}
                            disabled={submitting}
                            className="px-4"
                        >
                            <IconifyIcon icon="solar:close-circle-broken" className="me-2" />
                            Cancel
                        </AppButton>
                        <AppButton
                            variant={overrideDecision === 'Approved' ? "success" : "danger"}
                            onClick={handleOverrideSubmit}
                            disabled={submitting || !comments.trim()}
                            className="px-4"
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Processing Override...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon
                                        icon={overrideDecision === 'Approved' ? "solar:check-circle-broken" : "solar:close-circle-broken"}
                                        className="me-2"
                                    />
                                    Confirm Override & {overrideDecision === 'Approved' ? 'Approve' : 'Reject'}
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default EmployeeWorkingLocationTransferApprovalsPage;