'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { useRouter, useSearchParams } from 'next/navigation';
import {
    Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form,
    InputGroup, Alert, Badge, Table, Spinner, Modal
} from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import BaseURL from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const DocumentViewer = ({ documents }) => {
    if (!documents || documents.length === 0) {
        return null;
    }

    const getFileIcon = (url) => {
        const extension = url.split('.').pop().toLowerCase();
        if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(extension)) {
            return 'solar:gallery-bold';
        } else if (extension === 'pdf') {
            return 'solar:file-text-bold';
        } else if (['doc', 'docx'].includes(extension)) {
            return 'solar:document-bold';
        }
        return 'solar:file-bold';
    };

    const getFileName = (url) => {
        return url.split('/').pop();
    };

    return (
        <div className="mb-4">
            <div className="d-flex align-items-center mb-3">
                <IconifyIcon icon="solar:document-bold-duotone" className="text-primary fs-24 me-2" />
                <h6 className="mb-0">Attached Documents</h6>
                <Badge bg="primary" className="ms-2">{documents.length}</Badge>
            </div>
            <Row className="g-3">
                {documents.map((doc, index) => (
                    <Col md={4} key={index}>
                        <Card className="shadow-sm h-100 border">
                            <CardBody className="p-3">
                                <div className="text-center mb-2">
                                    <div
                                        className="bg-primary bg-opacity-10 rounded d-inline-flex align-items-center justify-content-center"
                                        style={{ width: '50px', height: '50px' }}
                                    >
                                        <IconifyIcon
                                            icon={getFileIcon(doc.document)}
                                            className="text-primary fs-24"
                                        />
                                    </div>
                                </div>
                                <p className="text-center small text-truncate mb-2" title={getFileName(doc.document)}>
                                    {getFileName(doc.document)}
                                </p>
                                <div className="d-grid">
                                    <Button
                                        variant="outline-primary"
                                        size="sm"
                                        onClick={() => window.open(doc.document, '_blank')}
                                    >
                                        <IconifyIcon icon="solar:eye-bold" className="me-1" />
                                        View
                                    </Button>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                ))}
            </Row>
        </div>
    );
};

const LeaveApprovalsPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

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

    const [detailedApprovalData, setDetailedApprovalData] = useState(null);
    const [loadingDetailedData, setLoadingDetailedData] = useState(false);

    // Loading states
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Filter States
    const [selectedStatus, setSelectedStatus] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    // const [showPendingOnly, setShowPendingOnly] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);
    const [downloadingPDF, setDownloadingPDF] = useState(false);
    const [showCancelModal, setShowCancelModal] = useState(false);
    const [cancelReason, setCancelReason] = useState('');

    // Modal States
    const [showApprovalModal, setShowApprovalModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [selectedApproval, setSelectedApproval] = useState(null);
    const [approvalAction, setApprovalAction] = useState(''); // 'approve' or 'reject'
    const [comments, setComments] = useState('');

    // Override Confirmation Modal States
    const [showOverrideModal, setShowOverrideModal] = useState(false);
    const [pendingOverrideAction, setPendingOverrideAction] = useState(null);

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });
    const [modalError, setModalError] = useState('');

    // Status options
    const statusOptions = [
        { value: '', label: 'All Status' },
        { value: 'pending', label: 'Pending' },
        { value: 'approved', label: 'Approved' },
        { value: 'rejected', label: 'Rejected' },
        { value: 'cancelled', label: 'Cancelled' }
    ];

    // Helper Functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    // ✅ FIXED: API Functions - Remove filtering from API calls
    const fetchAllApprovals = useCallback(async () => {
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
            // console.error('Error fetching all approvals:', error);
            showAlert('Failed to load all approvals', 'danger');
            setAllApprovals([]); // ✅ Ensure it's always an array
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchPendingApprovals = useCallback(async () => {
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
            // console.error('Error fetching pending approvals:', error);
            showAlert('Failed to load pending approvals', 'danger');
            setPendingApprovals([]); // ✅ Ensure it's always an array
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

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
                setModalError(''); // ADD THIS LINE
                await Promise.all([fetchAllApprovals(), fetchPendingApprovals()]);
                setShowApprovalModal(false);
                setComments('');
                setSelectedApproval(null);
                setTimeout(() => {
                    window.location.reload();
                }, 1000);
            } else {
                const errorData = await response.json(); // ADD THIS LINE
                setModalError(errorData.error); // ADD THIS LINE
            }
        } catch (error) {
            // console.error('Error approving request:', error);
            setModalError('Failed to approve leave request');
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
            setModalError('Rejection reason is required');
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
                setModalError(''); // ADD THIS LINE
                await Promise.all([fetchAllApprovals(), fetchPendingApprovals()]);
                setShowApprovalModal(false);
                setComments('');
                setSelectedApproval(null);
                setTimeout(() => {
                    window.location.reload();
                }, 2000);
            } else {
                const errorData = await response.json(); // ADD THIS LINE
                setModalError(errorData.error); // ADD THIS LINE
            }
        } catch (error) {
            // console.error('Error rejecting request:', error);
            showAlert('Failed to reject leave request', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const cancelLeaveRequest = async (approvalId, reason) => {
        if (!uiPermissions.canManage) {
            showAlert('You do not have permission to cancel leave requests', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/approvals/${approvalId}/cancel-leave-request/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ reason: reason || 'Cancelled by approver' })
            });

            if (response.ok) {
                const result = await response.json();
                showAlert('Leave request cancelled successfully', 'success');
                await Promise.all([fetchAllApprovals(), fetchPendingApprovals()]);
                setShowCancelModal(false);
                setCancelReason('');
                setSelectedApproval(null);
                setTimeout(() => {
                    window.location.reload();
                }, 2000);
            } else {
                const error = await response.json();
                setModalError(error.error);
            }
        } catch (error) {
            setModalError('Failed to cancel leave request');
        } finally {
            setSubmitting(false);
        }
    };

    const fetchDetailedRequestData = async (leaveRequestId) => {
        if (!leaveRequestId) return null;

        setLoadingDetailedData(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/hr/requests/${leaveRequestId}/fetch-request/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                setDetailedApprovalData(data);
                return data;
            } else {
                throw new Error('Failed to fetch detailed request data');
            }
        } catch (error) {
            console.error('Error fetching detailed request data:', error);
            showAlert('Failed to load detailed approval information', 'warning');
            return null;
        } finally {
            setLoadingDetailedData(false);
        }
    };


    const handleShowCancelModal = async (approval) => {
        // Check if user can cancel this request
        if (!approval.can_override) {
            showAlert('You do not have permission to cancel this request', 'warning');
            return;
        }

        if (approval.leave_request_details?.status !== 'Approved') {
            showAlert('Only approved leave requests can be cancelled', 'warning');
            return;
        }

        // ADDITIONALLY fetch detailed approval data
        await fetchDetailedRequestData(approval.leave_request_details?.id);

        setSelectedApproval(approval);
        setCancelReason('');
        setShowCancelModal(true);
    };

    const handleCloseCancelModal = () => {
        setShowCancelModal(false);
        setSelectedApproval(null);
        setCancelReason('');
        setDetailedApprovalData(null); // ADD this line
        setModalError('');
    };

    const handleCloseDetailsModal = () => {
        setShowDetailsModal(false);
        setSelectedApproval(null);
        setDetailedApprovalData(null); // Clear detailed data
    };

    const handleSubmitCancel = () => {
        if (!cancelReason.trim()) {
            showAlert('Cancellation reason is required', 'warning');
            return;
        }
        cancelLeaveRequest(selectedApproval.id, cancelReason);
    };

    // Modal Handlers
    const handleShowApprovalModal = async (action, approval) => {
        // Check basic permissions first
        if (action === 'approve' && !uiPermissions.canApprove) {
            showAlert('You do not have permission to approve leave requests', 'warning');
            return;
        }
        if (action === 'reject' && !uiPermissions.canReject) {
            showAlert('You do not have permission to reject leave requests', 'warning');
            return;
        }

        // Additional validation for override scenarios
        if (action === 'approve' && approval.status === 'Rejected' && !approval.can_override) {
            showAlert('You cannot approve an already rejected request without override authority', 'warning');
            return;
        }

        if (action === 'reject' && approval.status === 'Approved' && !approval.can_override) {
            showAlert('You cannot reject an already approved request without override authority', 'warning');
            return;
        }

        // Check if this is an override action that needs confirmation
        const isOverrideAction = approval.can_override &&
            ((action === 'approve' && approval.status === 'Rejected') ||
                (action === 'reject' && approval.status === 'Approved'));

        if (isOverrideAction) {
            // Show override confirmation modal instead of browser confirm
            handleOverrideConfirmation(action, approval);
            return;
        }

        // ADDITIONALLY fetch detailed approval data
        await fetchDetailedRequestData(approval.leave_request_details?.id);

        // Normal flow - show approval modal directly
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
                // Add can_override property to the detailed data
                data.can_override = calculateCanOverride(data);
                setSelectedApproval(data);

                // ADDITIONALLY fetch detailed request data for approval status
                await fetchDetailedRequestData(data.leave_request_details?.id);

                setShowDetailsModal(true);
            } else {
                throw new Error('Failed to fetch approval details');
            }
        } catch (error) {
            // console.error('Error fetching approval details:', error);
            showAlert('Failed to load approval details', 'danger');
        }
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

    const handleOverrideConfirmed = () => {
        if (pendingOverrideAction) {
            setShowOverrideModal(false);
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
        setDetailedApprovalData(null); // ADD this line
        setModalError('');
    };

    const handleSubmitApproval = () => {
        if (approvalAction === 'approve') {
            approveRequest(selectedApproval.id, comments);
        } else if (approvalAction === 'reject') {
            rejectRequest(selectedApproval.id, comments);
        }
    };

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
            'rejected': 'danger',
            'cancelled': 'secondary',
        };
        return statusMap[status?.toLowerCase()] || 'secondary';
    };

    // Individual PDF download
    const handleDownloadIndividualPDF = async (request) => {
        try {
            setDownloadingPDF(true);

            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/reports/download-request-pdf/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    leave_request_id: request.id
                })
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `Leave_Request_${request.id}_${request.employee_name}.pdf`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);

                showAlert('PDF downloaded successfully', 'success');
            } else {
                const error = await response.json();
                showAlert(`Failed to download PDF: ${error.error || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            console.error('Error downloading PDF:', error);
            showAlert('Failed to download PDF', 'danger');
        } finally {
            setDownloadingPDF(false);
        }
    };

    const canUserActOnApproval = (approval) => {
        // Check if the approval has can_override flag for highest layer
        if (approval.can_override) {
            return true;
        }

        // For sequential approvals, check if it's user's turn
        return approval.status === 'pending';
    };

    const calculateCanOverride = useCallback((approval) => {
        // Check if this approval is from the highest layer
        if (!approval.signatory_layer_number || !approval.highest_layer_number) {
            return false;
        }

        // If the signatory layer equals the highest layer number, they can override
        return approval.signatory_layer_number === approval.highest_layer_number;
    }, []);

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
                approval.leave_request_details?.employee_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                approval.leave_request_details?.employee_id?.toString().includes(searchTerm) ||
                approval.leave_request_details?.leave_type?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesStatus = selectedStatus === '' || approval.status === selectedStatus;

            return matchesSearch && matchesStatus;
        });

        filtered = filtered.map(approval => ({
            ...approval,
            can_override: calculateCanOverride(approval)
        }));

        filtered.sort((a, b) => {
            const statusOrder = { 'pending': 0, 'approved': 1, 'rejected': 2, 'cancelled': 3 };
            const aOrder = statusOrder[a.status?.toLowerCase()] ?? 3;
            const bOrder = statusOrder[b.status?.toLowerCase()] ?? 3;
            return aOrder - bOrder;
        });

        return filtered;
    }, [allApprovals, searchTerm, selectedStatus, calculateCanOverride, singleViewMode, singleApprovalData]);

    // const filteredApprovals = useMemo(() => {
    //     // Always use allApprovals data
    //     const dataToFilter = allApprovals;

    //     // Ensure we're working with an array
    //     if (!Array.isArray(dataToFilter)) {
    //         return [];
    //     }

    //     let filtered = dataToFilter.filter(approval => {
    //         const matchesSearch = searchTerm === '' ||
    //             approval.leave_request_details?.employee_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    //             approval.leave_request_details?.employee_id?.toString().includes(searchTerm) ||
    //             approval.leave_request_details?.leave_type?.toLowerCase().includes(searchTerm.toLowerCase());

    //         const matchesStatus = selectedStatus === '' || approval.status === selectedStatus;

    //         return matchesSearch && matchesStatus;
    //     });

    //     // Add can_override property to each approval
    //     filtered = filtered.map(approval => ({
    //         ...approval,
    //         can_override: calculateCanOverride(approval)
    //     }));

    //     // Sort by status: pending first, then others
    //     filtered.sort((a, b) => {
    //         const statusOrder = { 'pending': 0, 'approved': 1, 'rejected': 2, 'cancelled': 3 };
    //         const aOrder = statusOrder[a.status?.toLowerCase()] ?? 3;
    //         const bOrder = statusOrder[b.status?.toLowerCase()] ?? 3;
    //         return aOrder - bOrder;
    //     });

    //     return filtered;
    // }, [allApprovals, searchTerm, selectedStatus, calculateCanOverride]);

    const fetchSingleApproval = useCallback(async (approvalId) => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/approvals/${approvalId}/fetch-approval/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                data.can_override = calculateCanOverride(data);
                setSingleApprovalData(data);

                // Fetch detailed request data separately
                if (data.leave_request_details?.id) {
                    try {
                        setLoadingDetailedData(true);
                        const detailResponse = await fetch(
                            `${API_BASE_URL}/api/service_leave_management/hr/requests/${data.leave_request_details.id}/fetch-request/`,
                            {
                                headers: {
                                    'Authorization': `Bearer ${API_TOKEN}`,
                                    'Content-Type': 'application/json',
                                },
                            }
                        );

                        if (detailResponse.ok) {
                            const detailData = await detailResponse.json();
                            setDetailedApprovalData(detailData);
                        }
                    } catch (error) {
                        console.error('Error fetching detailed data:', error);
                    } finally {
                        setLoadingDetailedData(false);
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
    }, [API_BASE_URL, API_TOKEN, calculateCanOverride]);

    const handleSeeAll = () => {
        router.push('/leave-management/leave-approval');
        setSingleViewMode(false);
        setSingleApprovalId(null);
        setSingleApprovalData(null);
        setNotFound(false);
    };

    // ✅ NEW: Pagination logic
    const totalPages = Math.ceil(filteredApprovals.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentApprovals = filteredApprovals.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, selectedStatus]);

    // ✅ PERMISSIONS: Modified initial data loading
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView && !singleViewMode) {
            // Only load list data when NOT in single view mode
            const loadData = async () => {
                setLoading(true);
                await Promise.all([fetchAllApprovals(), fetchPendingApprovals()]);
                setLoading(false);
            };
            loadData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchAllApprovals, fetchPendingApprovals, singleViewMode]);

    // Check for single ID parameter
    useEffect(() => {
        const id = searchParams.get('id');

        if (id && !permissionsLoading && uiPermissions.canView) {
            // Only fetch if we're entering single view mode or the ID changed
            if (!singleViewMode || singleApprovalId !== id) {
                setSingleViewMode(true);
                setSingleApprovalId(id);
                fetchSingleApproval(id);
            }
        } else if (!id && singleViewMode) {
            // Clear single view mode when ID is removed
            setSingleViewMode(false);
            setSingleApprovalId(null);
            setSingleApprovalData(null);
            setNotFound(false);
        }
    }, [searchParams, permissionsLoading, uiPermissions.canView, singleViewMode, singleApprovalId, fetchSingleApproval]);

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

                {singleViewMode ? (
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardHeader className="border-bottom">
                                    <div className="d-flex justify-content-between align-items-center mb-3">
                                        <CardTitle as={'h4'} className="mb-0">
                                            {singleViewMode ? `Approval Details - #${singleApprovalId}` : 'Leave Approvals Management'}
                                        </CardTitle>

                                        {singleViewMode && (
                                            <Button variant="primary" onClick={handleSeeAll}>
                                                <IconifyIcon icon="solar:list-check-broken" className="me-2" />
                                                See All Approvals
                                            </Button>
                                        )}
                                    </div>

                                    {/* Only show filters if NOT in single view mode */}
                                    {!singleViewMode && (
                                        <>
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
                                                                    <li>Approve already rejected requests</li>
                                                                    <li>Reject already approved requests</li>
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
                                                The approval with ID #{singleApprovalId} does not exist or you don&apos;t have permission to view it.
                                            </p>
                                            <Button variant="primary" onClick={handleSeeAll}>
                                                <IconifyIcon icon="solar:list-check-broken" className="me-2" />
                                                View All Approvals
                                            </Button>
                                        </div>
                                    ) : currentApprovals.length === 0 ? (
                                        <div className="text-center py-5">
                                            <IconifyIcon icon="solar:clipboard-check-broken" className="fs-48 text-muted mb-3" />
                                            <h5 className="text-muted">No Approvals Found</h5>
                                            <p className="text-muted mb-3">
                                                {filteredApprovals.length === 0 && allApprovals.length > 0
                                                    ? 'Try adjusting your search or filter criteria'
                                                    : 'No approvals found in the system.'
                                                }
                                            </p>
                                            {filteredApprovals.length === 0 && allApprovals.length > 0 && !singleViewMode && (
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
                                                                    {approval.can_override && approval.status !== 'Pending' && (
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
                                                                <Badge bg={getStatusBadge(approval.leave_request_details?.status)}>
                                                                    {approval.leave_request_details?.status}
                                                                </Badge>
                                                            </td>
                                                            <td>
                                                                <div className="d-flex gap-1">
                                                                    <Button
                                                                        variant="soft-info"
                                                                        onClick={() => handleShowDetails(approval)}
                                                                        title="View Details"
                                                                    >
                                                                        <IconifyIcon icon="solar:eye-broken" />
                                                                    </Button>

                                                                    {approval.leave_request_details?.status !== 'Cancelled' && (
                                                                        <>
                                                                            {uiPermissions.canApprove && (
                                                                                (approval.status === 'Pending' ||
                                                                                    (approval.can_override && approval.status === 'Rejected')) && (
                                                                                    <Button
                                                                                        variant={approval.status === 'Rejected' ? 'success' : 'soft-success'}
                                                                                        onClick={() => handleShowApprovalModal('approve', approval)}
                                                                                        disabled={submitting}
                                                                                        title={approval.can_override && approval.status === 'Rejected'
                                                                                            ? "Override and Approve Request"
                                                                                            : "Approve Request"}
                                                                                    >
                                                                                        <IconifyIcon icon="solar:check-circle-broken" />
                                                                                    </Button>
                                                                                )
                                                                            )}

                                                                            {uiPermissions.canReject && (
                                                                                (approval.status === 'Pending' ||
                                                                                    (approval.can_override && approval.status === 'Approved')) && (
                                                                                    <Button
                                                                                        variant={approval.status === 'Approved' ? 'danger' : 'soft-danger'}
                                                                                        onClick={() => handleShowApprovalModal('reject', approval)}
                                                                                        disabled={submitting}
                                                                                        title={approval.can_override && approval.status === 'Approved'
                                                                                            ? "Override and Reject Request"
                                                                                            : "Reject Request"}
                                                                                    >
                                                                                        <IconifyIcon icon="solar:close-circle-broken" />
                                                                                    </Button>
                                                                                )
                                                                            )}

                                                                            {approval.can_override &&
                                                                                approval.leave_request_details?.status === 'Approved' && (
                                                                                    <Button
                                                                                        variant="warning"
                                                                                        onClick={() => handleShowCancelModal(approval)}
                                                                                        disabled={submitting}
                                                                                        title="Cancel Approved Leave Request"
                                                                                    >
                                                                                        <IconifyIcon icon="solar:forbidden-circle-broken" />
                                                                                    </Button>
                                                                                )}
                                                                        </>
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

                                {/* Only show pagination if NOT in single view mode */}
                                {!singleViewMode && totalPages > 1 && (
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
                    // Single Approval View
                    // <Row>
                    //     <Col xl={12}>
                    //         {notFound ? (
                    //             <Card>
                    //                 <CardBody className="text-center py-5">
                    //                     <IconifyIcon icon="solar:file-remove-broken" className="fs-48 text-danger mb-3" />
                    //                     <h3 className="text-danger mb-2">404 - Approval Not Found</h3>
                    //                     <p className="text-muted mb-4">
                    //                         The approval with ID #{singleApprovalId} does not exist or you don't have permission to view it.
                    //                     </p>
                    //                     <Button variant="primary" onClick={handleSeeAll}>
                    //                         <IconifyIcon icon="solar:list-check-broken" className="me-2" />
                    //                         View All Approvals
                    //                     </Button>
                    //                 </CardBody>
                    //             </Card>
                    //         ) : singleApprovalData ? (
                    //             <Card>
                    //                 <CardHeader className="border-bottom">
                    //                     <div className="d-flex justify-content-between align-items-center">
                    //                         <CardTitle as={'h4'} className="mb-0">
                    //                             Approval Details - #{singleApprovalId}
                    //                         </CardTitle>
                    //                         <Button variant="outline-primary" onClick={handleSeeAll}>
                    //                             <IconifyIcon icon="solar:list-check-broken" className="me-2" />
                    //                             See All Approvals
                    //                         </Button>
                    //                     </div>
                    //                 </CardHeader>
                    //                 <CardBody>
                    //                     <Row>
                    //                         <Col md={6}>
                    //                             <h6 className="mb-3">Employee Information</h6>
                    //                             <div className="mb-4">
                    //                                 <div className="d-flex align-items-center mb-3">
                    //                                     <div className="avatar-lg bg-light rounded-circle d-flex align-items-center justify-content-center me-3">
                    //                                         <IconifyIcon icon="solar:user-broken" className="text-muted fs-32" />
                    //                                     </div>
                    //                                     <div>
                    //                                         <h5 className="mb-0">{singleApprovalData.leave_request_details?.employee_name}</h5>
                    //                                         <small className="text-muted">ID: {singleApprovalData.leave_request_details?.employee_id}</small>
                    //                                     </div>
                    //                                 </div>
                    //                             </div>
                    //                         </Col>
                    //                         <Col md={6}>
                    //                             <h6 className="mb-3">Approval Information</h6>
                    //                             <div className="mb-4">
                    //                                 <div className="mb-2">
                    //                                     <strong>Layer:</strong> 
                    //                                     <Badge bg="primary" className="ms-2">Layer {singleApprovalData.signatory_layer_number}</Badge>
                    //                                 </div>
                    //                                 <div className="mb-2">
                    //                                     <strong>Status:</strong> 
                    //                                     <Badge bg={getStatusBadge(singleApprovalData.status)} className="ms-2">
                    //                                         {singleApprovalData.status}
                    //                                     </Badge>
                    //                                 </div>
                    //                                 {singleApprovalData.can_override && (
                    //                                     <div className="mt-2">
                    //                                         <Badge bg="warning" className="d-inline-flex align-items-center">
                    //                                             <IconifyIcon icon="solar:shield-star-broken" className="me-1" />
                    //                                             Override Authority
                    //                                         </Badge>
                    //                                     </div>
                    //                                 )}
                    //                             </div>
                    //                         </Col>
                    //                     </Row>

                    //                     <div className="mb-4">
                    //                         <h6 className="mb-3">Leave Request Details</h6>
                    //                         <div className="bg-light p-4 rounded">
                    //                             <Row>
                    //                                 <Col md={6}>
                    //                                     <div className="mb-3">
                    //                                         <strong>Leave Type:</strong>
                    //                                         <Badge bg="info" className="ms-2">{singleApprovalData.leave_request_details?.leave_type}</Badge>
                    //                                     </div>
                    //                                     <div className="mb-3">
                    //                                         <strong>Duration:</strong> {singleApprovalData.leave_request_details?.days} days
                    //                                     </div>
                    //                                     <div className="mb-3">
                    //                                         <strong>Request Status:</strong>
                    //                                         <Badge bg={getStatusBadge(singleApprovalData.leave_request_details?.status)} className="ms-2">
                    //                                             {singleApprovalData.leave_request_details?.status}
                    //                                         </Badge>
                    //                                     </div>
                    //                                 </Col>
                    //                                 <Col md={6}>
                    //                                     <div className="mb-3">
                    //                                         <strong>Start Date:</strong> {new Date(singleApprovalData.leave_request_details?.start_date).toLocaleDateString()}
                    //                                     </div>
                    //                                     <div className="mb-3">
                    //                                         <strong>End Date:</strong> {new Date(singleApprovalData.leave_request_details?.end_date).toLocaleDateString()}
                    //                                     </div>
                    //                                     <div className="mb-3">
                    //                                         <strong>Request #:</strong> {singleApprovalData.leave_request_details?.id}
                    //                                     </div>
                    //                                 </Col>
                    //                                 <Col md={12}>
                    //                                     <div>
                    //                                         <strong>Reason:</strong>
                    //                                         <p className="mb-0 mt-2">{singleApprovalData.leave_request_details?.reason}</p>
                    //                                     </div>
                    //                                 </Col>
                    //                             </Row>
                    //                         </div>
                    //                     </div>

                    //                     {singleApprovalData.comments && (
                    //                         <div className="mb-4">
                    //                             <h6 className="mb-3">Approval Comments</h6>
                    //                             <Alert variant="light" className="mb-0">
                    //                                 {singleApprovalData.comments}
                    //                             </Alert>
                    //                         </div>
                    //                     )}

                    //                     {detailedApprovalData && detailedApprovalData.approvals && detailedApprovalData.approvals.length > 0 && (
                    //                         <div className="mb-4">
                    //                             <h6 className="mb-3">All Layer Status</h6>
                    //                             <div className="table-responsive">
                    //                                 <Table>
                    //                                     <thead className="bg-light-subtle">
                    //                                         <tr>
                    //                                             <th>Layer</th>
                    //                                             <th>Approver</th>
                    //                                             <th>Status</th>
                    //                                             <th>Comments</th>
                    //                                             <th>Date</th>
                    //                                         </tr>
                    //                                     </thead>
                    //                                     <tbody>
                    //                                         {detailedApprovalData.approvals.map((approvalItem, idx) => (
                    //                                             <tr key={idx}>
                    //                                                 <td>
                    //                                                     {approvalItem.signatory_layer_number === "Department Head" ?
                    //                                                         "Dept Head" :
                    //                                                         `Layer ${approvalItem.signatory_layer_number}`
                    //                                                     }
                    //                                                 </td>
                    //                                                 <td>{approvalItem.signatory_name || 'Not Assigned'}</td>
                    //                                                 <td>
                    //                                                     <Badge bg={getStatusBadge(approvalItem.status)}>
                    //                                                         {approvalItem.status}
                    //                                                     </Badge>
                    //                                                 </td>
                    //                                                 <td>
                    //                                                     <small>{approvalItem.comments || '-'}</small>
                    //                                                 </td>
                    //                                                 <td>
                    //                                                     <small>
                    //                                                         {approvalItem.updated_at ?
                    //                                                             new Date(approvalItem.updated_at).toLocaleDateString() :
                    //                                                             '-'
                    //                                                         }
                    //                                                     </small>
                    //                                                 </td>
                    //                                             </tr>
                    //                                         ))}
                    //                                     </tbody>
                    //                                 </Table>
                    //                             </div>
                    //                         </div>
                    //                     )}

                    //                     {/* Action Buttons */}
                    //                     {singleApprovalData.leave_request_details?.status !== 'Cancelled' && (
                    //                         <div className="d-flex gap-2 justify-content-end mt-4">
                    //                             {uiPermissions.canApprove && 
                    //                                 (singleApprovalData.status === 'Pending' ||
                    //                                     (singleApprovalData.can_override && singleApprovalData.status === 'Rejected')) && (
                    //                                 <Button
                    //                                     variant="success"
                    //                                     onClick={() => handleShowApprovalModal('approve', singleApprovalData)}
                    //                                     disabled={submitting}
                    //                                 >
                    //                                     <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                    //                                     {singleApprovalData.can_override && singleApprovalData.status === 'Rejected' 
                    //                                         ? 'Override and Approve' 
                    //                                         : 'Approve Request'}
                    //                                 </Button>
                    //                             )}

                    //                             {uiPermissions.canReject && 
                    //                                 (singleApprovalData.status === 'Pending' ||
                    //                                     (singleApprovalData.can_override && singleApprovalData.status === 'Approved')) && (
                    //                                 <Button
                    //                                     variant="danger"
                    //                                     onClick={() => handleShowApprovalModal('reject', singleApprovalData)}
                    //                                     disabled={submitting}
                    //                                 >
                    //                                     <IconifyIcon icon="solar:close-circle-broken" className="me-2" />
                    //                                     {singleApprovalData.can_override && singleApprovalData.status === 'Approved' 
                    //                                         ? 'Override and Reject' 
                    //                                         : 'Reject Request'}
                    //                                 </Button>
                    //                             )}

                    //                             {singleApprovalData.can_override &&
                    //                                 singleApprovalData.leave_request_details?.status === 'Approved' && (
                    //                                 <Button
                    //                                     variant="warning"
                    //                                     onClick={() => handleShowCancelModal(singleApprovalData)}
                    //                                     disabled={submitting}
                    //                                 >
                    //                                     <IconifyIcon icon="solar:forbidden-circle-broken" className="me-2" />
                    //                                     Cancel Leave Request
                    //                                 </Button>
                    //                             )}
                    //                         </div>
                    //                     )}
                    //                 </CardBody>
                    //             </Card>
                    //         ) : null}
                    //     </Col>
                    // </Row>
                ) : (
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardHeader className="border-bottom">
                                    <div className="d-flex justify-content-between align-items-center mb-3">
                                        <CardTitle as={'h4'} className="mb-0">
                                            Leave Approvals Management
                                        </CardTitle>

                                        {/* <div className="d-flex gap-2">
                                            <Form.Check
                                                type="switch"
                                                id="show-pending-only"
                                                label="Show Pending Only"
                                                checked={showPendingOnly}
                                                onChange={(e) => setShowPendingOnly(e.target.checked)}
                                            />
                                        </div> */}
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
                                                            <li>Approve already rejected requests</li>
                                                            <li>Reject already approved requests</li>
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

                                    {/* {showPendingOnly && (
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
                                    )} */}
                                </CardHeader>

                                <CardBody className="p-0">
                                    {currentApprovals.length === 0 ? (
                                        <div className="text-center py-5">
                                            <IconifyIcon icon="solar:clipboard-check-broken" className="fs-48 text-muted mb-3" />
                                            <h5 className="text-muted">No Approvals Found</h5>
                                            <p className="text-muted mb-3">
                                                {filteredApprovals.length === 0 && allApprovals.length > 0
                                                    ? 'Try adjusting your search or filter criteria'
                                                    : 'No approvals found in the system.'
                                                }
                                            </p>
                                            {filteredApprovals.length === 0 && allApprovals.length > 0 && (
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
                                                                    {/* Show additional context for override scenarios */}
                                                                    {approval.can_override && approval.status !== 'Pending' && (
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
                                                                <Badge bg={getStatusBadge(approval.leave_request_details?.status)}>
                                                                    {approval.leave_request_details?.status}
                                                                </Badge>
                                                            </td>
                                                            <td>
                                                                <div className="d-flex gap-1">

                                                                    <Button
                                                                        variant="soft-info"
                                                                        onClick={() => handleShowDetails(approval)}
                                                                        title="View Details"
                                                                    >
                                                                        <IconifyIcon icon="solar:eye-broken" />
                                                                    </Button>

                                                                    {/* Only show action buttons if the request is not cancelled */}
                                                                    {approval.leave_request_details?.status !== 'Cancelled' && (
                                                                        <>
                                                                            {/* Approve Button Logic */}
                                                                            {uiPermissions.canApprove && (
                                                                                // Show approve button if:
                                                                                // 1. Status is Pending, OR
                                                                                // 2. User can override (highest layer) and status is Rejected
                                                                                (approval.status === 'Pending' ||
                                                                                    (approval.can_override && approval.status === 'Rejected')) && (
                                                                                    <Button
                                                                                        variant={approval.status === 'Rejected' ? 'success' : 'soft-success'}
                                                                                        onClick={() => handleShowApprovalModal('approve', approval)}
                                                                                        disabled={submitting}
                                                                                        title={approval.can_override && approval.status === 'Rejected'
                                                                                            ? "Override and Approve Request"
                                                                                            : "Approve Request"}
                                                                                    >
                                                                                        <IconifyIcon icon="solar:check-circle-broken" />
                                                                                    </Button>
                                                                                )
                                                                            )}

                                                                            {/* Reject Button Logic */}
                                                                            {uiPermissions.canReject && (
                                                                                // Show reject button if:
                                                                                // 1. Status is Pending, OR  
                                                                                // 2. User can override (highest layer) and status is Approved
                                                                                (approval.status === 'Pending' ||
                                                                                    (approval.can_override && approval.status === 'Approved')) && (
                                                                                    <Button
                                                                                        variant={approval.status === 'Approved' ? 'danger' : 'soft-danger'}
                                                                                        onClick={() => handleShowApprovalModal('reject', approval)}
                                                                                        disabled={submitting}
                                                                                        title={approval.can_override && approval.status === 'Approved'
                                                                                            ? "Override and Reject Request"
                                                                                            : "Reject Request"}
                                                                                    >
                                                                                        <IconifyIcon icon="solar:close-circle-broken" />
                                                                                    </Button>
                                                                                )
                                                                            )}

                                                                            {/* Cancel Button Logic - Only for highest layer when request is approved */}
                                                                            {approval.can_override &&
                                                                                approval.leave_request_details?.status === 'Approved' && (
                                                                                    <Button
                                                                                        variant="warning"
                                                                                        onClick={() => handleShowCancelModal(approval)}
                                                                                        disabled={submitting}
                                                                                        title="Cancel Approved Leave Request"
                                                                                    >
                                                                                        <IconifyIcon icon="solar:forbidden-circle-broken" />
                                                                                    </Button>
                                                                                )}

                                                                            <Button
                                                                                variant="soft-primary"
                                                                                onClick={() => handleDownloadIndividualPDF(approval.leave_request_details)}
                                                                                disabled={downloadingPDF}
                                                                                title="Download PDF"
                                                                            >
                                                                                <IconifyIcon icon="solar:download-minimalistic-broken" />
                                                                            </Button>
                                                                        </>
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
                )}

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
                                        ? 'Override and Approve Leave Request'
                                        : 'Override and Reject Leave Request';
                                } else {
                                    return approvalAction === 'approve'
                                        ? 'Approve Leave Request'
                                        : 'Reject Leave Request';
                                }
                            })()}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {modalError && ( // ADD THIS BLOCK
                            <Alert variant="danger" onClose={() => setModalError('')} dismissible className="mb-3">
                                <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                {modalError}
                            </Alert>
                        )}
                        {loadingDetailedData && (
                            <div className="text-center py-3 mb-3">
                                <Spinner animation="border" size="sm" variant="primary" />
                                <span className="ms-2 small text-muted">Loading approval details...</span>
                            </div>
                        )}
                        {selectedApproval && (
                            <div>
                                <div className="mb-3">
                                    <h6>Leave Request Details</h6>
                                    <div className="bg-light p-3 rounded">
                                        <div><strong>Employee:</strong> {selectedApproval.leave_request_details?.employee_name}</div>
                                        <div><strong>Leave Type:</strong> {selectedApproval.leave_request_details?.leave_type}</div>
                                        <div><strong>Duration:</strong> {selectedApproval.leave_request_details?.days} days</div>
                                        <div><strong>Period:</strong> {new Date(selectedApproval.leave_request_details?.start_date).toLocaleDateString()} to {new Date(selectedApproval.leave_request_details?.end_date).toLocaleDateString()}</div>
                                        <div><strong>Current Status:</strong>
                                            <Badge bg={getStatusBadge(selectedApproval.status)} className="ms-2">
                                                {selectedApproval.status}
                                            </Badge>
                                        </div>
                                        <div><strong>Reason:</strong> {selectedApproval.leave_request_details?.reason} </div>
                                    </div>
                                </div>

                                {/* Document Section */}
                                {selectedApproval.leave_request_details?.documents &&
                                    selectedApproval.leave_request_details.documents.length > 0 && (
                                        <DocumentViewer documents={selectedApproval.leave_request_details.documents} />
                                    )}

                                {/* Override Warning */}
                                {selectedApproval.can_override &&
                                    ((approvalAction === 'approve' && selectedApproval.status === 'Rejected') ||
                                        (approvalAction === 'reject' && selectedApproval.status === 'Approved')) && (
                                        <Alert variant="warning" className="mb-3">
                                            <IconifyIcon icon="solar:shield-warning-broken" className="me-2" />
                                            <strong>Override Action:</strong> You are about to override the current {selectedApproval.status.toLowerCase()} status as the highest layer approver. This action will change the leave request status and override previous decisions.
                                        </Alert>
                                    )}

                                {/* Standard Override Authority Info */}
                                {selectedApproval.can_override && selectedApproval.status === 'Pending' && (
                                    <Alert variant="info" className="mb-3">
                                        <IconifyIcon icon="solar:shield-check-broken" className="me-2" />
                                        <strong>Override Authority:</strong> As the highest layer approver, your decision will override any pending lower layer approvals.
                                    </Alert>
                                )}

                                {detailedApprovalData && detailedApprovalData.approvals && detailedApprovalData.approvals.length > 0 && (
                                    <div className="mb-3">
                                        <h6>Current Approval Status</h6>
                                        {detailedApprovalData.approvals.map((layer, layerIdx) => (
                                            <Card key={layerIdx} className="mb-3 border">
                                                <CardHeader className="bg-light">
                                                    <div className="d-flex justify-content-between align-items-center">
                                                        <div>
                                                            <strong>{layer.layer_name}</strong>
                                                            <Badge bg="secondary" className="ms-2">
                                                                {layer.layer_type}
                                                            </Badge>
                                                        </div>
                                                        <Badge bg={getStatusBadge(layer.layer_status)}>
                                                            {layer.layer_status}
                                                        </Badge>
                                                    </div>
                                                    <small className="text-muted">
                                                        {layer.department} • {layer.location}
                                                    </small>
                                                </CardHeader>
                                                <CardBody>
                                                    {layer.total_signatories > 0 ? (
                                                        <div className="table-responsive">
                                                            <Table size="sm" className="mb-0">
                                                                <thead>
                                                                    <tr>
                                                                        <th>Signatory</th>
                                                                        <th>Designation</th>
                                                                        <th>Status</th>
                                                                        <th>Action Date</th>
                                                                        <th>Comments</th>
                                                                    </tr>
                                                                </thead>
                                                                <tbody>
                                                                    {layer.all_signatories.map((signatory, sigIdx) => (
                                                                        <tr key={sigIdx}>
                                                                            <td>
                                                                                <div>
                                                                                    <div>{signatory.employee_name}</div>
                                                                                    <small className="text-muted">
                                                                                        {signatory.employee_id}
                                                                                    </small>
                                                                                </div>
                                                                            </td>
                                                                            <td>{signatory.designation}</td>
                                                                            <td>
                                                                                <Badge bg={getStatusBadge(signatory.status)}>
                                                                                    {signatory.status}
                                                                                </Badge>
                                                                                {signatory.is_auto_approved && (
                                                                                    <Badge bg="info" className="ms-1">Auto</Badge>
                                                                                )}
                                                                                {signatory.is_auto_rejected && (
                                                                                    <Badge bg="warning" className="ms-1">Auto</Badge>
                                                                                )}
                                                                            </td>
                                                                            <td>
                                                                                <small>
                                                                                    {signatory.action_date
                                                                                        ? new Date(signatory.action_date).toLocaleString()
                                                                                        : '-'
                                                                                    }
                                                                                </small>
                                                                            </td>
                                                                            <td>
                                                                                <small>{signatory.comments || '-'}</small>
                                                                            </td>
                                                                        </tr>
                                                                    ))}
                                                                </tbody>
                                                            </Table>
                                                        </div>
                                                    ) : (
                                                        <div className="text-center text-muted py-2">
                                                            <small>No signatories assigned to this layer</small>
                                                        </div>
                                                    )}

                                                    {/* Show who took action */}
                                                    {(layer.who_approved || layer.who_rejected) && (
                                                        <div className="mt-2 pt-2 border-top">
                                                            <small className="text-muted">
                                                                {layer.who_approved && (
                                                                    <span className="text-success">
                                                                        ✓ Approved by: {typeof layer.who_approved === 'object'
                                                                            ? layer.who_approved.employee_name
                                                                            : layer.who_approved}
                                                                    </span>
                                                                )}
                                                                {layer.who_rejected && (
                                                                    <span className="text-danger">
                                                                        ✗ Rejected by: {typeof layer.who_rejected === 'object'
                                                                            ? layer.who_rejected.employee_name
                                                                            : layer.who_rejected}
                                                                    </span>
                                                                )}
                                                            </small>
                                                        </div>
                                                    )}
                                                </CardBody>
                                            </Card>
                                        ))}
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
                        <Button variant="secondary" onClick={handleCloseApprovalModal} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button
                            variant={approvalAction === 'approve' ? 'success' : 'danger'}
                            onClick={handleSubmitApproval}
                            disabled={submitting || (
                                // Require comments for rejection or override rejection
                                (approvalAction === 'reject' && !comments.trim()) ||
                                // Require comments for override actions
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
                                            return isOverride ? 'Override and Approve' : 'Approve Request';
                                        } else {
                                            return isOverride ? 'Override and Reject' : 'Reject Request';
                                        }
                                    })()}
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Approval Details Modal */}
                <Modal show={showDetailsModal} onHide={handleCloseDetailsModal} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                            Approval Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {modalError && ( // ADD THIS BLOCK
                            <Alert variant="danger" onClose={() => setModalError('')} dismissible className="mb-3">
                                <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                {modalError}
                            </Alert>
                        )}
                        {loadingDetailedData && (
                            <div className="text-center py-3 mb-3">
                                <Spinner animation="border" size="sm" variant="primary" />
                                <span className="ms-2 small text-muted">Loading approval details...</span>
                            </div>
                        )}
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
                                    <h6>Leave Request Details</h6>
                                    <div className="bg-light p-3 rounded">
                                        <div><strong>Leave Type:</strong> {selectedApproval.leave_request_details?.leave_type}</div>
                                        <div><strong>Duration:</strong> {selectedApproval.leave_request_details?.days} days</div>
                                        <div><strong>Start Date:</strong> {new Date(selectedApproval.leave_request_details?.start_date).toLocaleDateString()}</div>
                                        <div><strong>End Date:</strong> {new Date(selectedApproval.leave_request_details?.end_date).toLocaleDateString()}</div>
                                        <div><strong>Status:</strong> <Badge bg={getStatusBadge(selectedApproval.leave_request_details?.status)}>{selectedApproval.leave_request_details?.status}</Badge></div>
                                        <div><strong>Reason:</strong> {selectedApproval.leave_request_details?.reason} </div>
                                        {selectedApproval.leave_request_details?.created_by && (
                                            <>
                                                <div><strong>Created By:</strong> {selectedApproval.leave_request_details?.created_by} </div>
                                            </>
                                        )}
                                    </div>
                                </div>

                                {/* Document Section */}
                                {selectedApproval.leave_request_details?.documents &&
                                    selectedApproval.leave_request_details.documents.length > 0 && (
                                        <DocumentViewer documents={selectedApproval.leave_request_details.documents} />
                                    )}

                                {selectedApproval.comments && (
                                    <div className="mb-3">
                                        <h6>Comments</h6>
                                        <p className="bg-light p-3 rounded">{selectedApproval.comments}</p>
                                    </div>
                                )}

                                {detailedApprovalData && detailedApprovalData.approvals && detailedApprovalData.approvals.length > 0 && (
                                    <div>
                                        <h6>All Layer Status</h6>
                                        {detailedApprovalData.approvals.map((layer, layerIdx) => (
                                            <Card key={layerIdx} className="mb-3 border">
                                                <CardHeader className="bg-light">
                                                    <div className="d-flex justify-content-between align-items-center">
                                                        <div>
                                                            <strong>{layer.layer_name}</strong>
                                                            <Badge bg="secondary" className="ms-2">
                                                                {layer.layer_type}
                                                            </Badge>
                                                        </div>
                                                        <Badge bg={getStatusBadge(layer.layer_status)}>
                                                            {layer.layer_status}
                                                        </Badge>
                                                    </div>
                                                    <small className="text-muted">
                                                        {layer.department} • {layer.location}
                                                    </small>
                                                </CardHeader>
                                                <CardBody>
                                                    {layer.total_signatories > 0 ? (
                                                        <div className="table-responsive">
                                                            <Table size="sm" className="mb-0">
                                                                <thead>
                                                                    <tr>
                                                                        <th>Signatory</th>
                                                                        <th>Designation</th>
                                                                        <th>Status</th>
                                                                        <th>Action Date</th>
                                                                        <th>Comments</th>
                                                                    </tr>
                                                                </thead>
                                                                <tbody>
                                                                    {layer.all_signatories.map((signatory, sigIdx) => (
                                                                        <tr key={sigIdx}>
                                                                            <td>
                                                                                <div>
                                                                                    <div>{signatory.employee_name}</div>
                                                                                    <small className="text-muted">
                                                                                        {signatory.employee_id}
                                                                                    </small>
                                                                                </div>
                                                                            </td>
                                                                            <td>{signatory.designation}</td>
                                                                            <td>
                                                                                <Badge bg={getStatusBadge(signatory.status)}>
                                                                                    {signatory.status}
                                                                                </Badge>
                                                                                {signatory.is_auto_approved && (
                                                                                    <Badge bg="info" className="ms-1">Auto</Badge>
                                                                                )}
                                                                                {signatory.is_auto_rejected && (
                                                                                    <Badge bg="warning" className="ms-1">Auto</Badge>
                                                                                )}
                                                                            </td>
                                                                            <td>
                                                                                <small>
                                                                                    {signatory.action_date
                                                                                        ? new Date(signatory.action_date).toLocaleString()
                                                                                        : '-'
                                                                                    }
                                                                                </small>
                                                                            </td>
                                                                            <td>
                                                                                <small>{signatory.comments || '-'}</small>
                                                                            </td>
                                                                        </tr>
                                                                    ))}
                                                                </tbody>
                                                            </Table>
                                                        </div>
                                                    ) : (
                                                        <div className="text-center text-muted py-2">
                                                            <small>No signatories assigned to this layer</small>
                                                        </div>
                                                    )}

                                                    {/* Show who took action */}
                                                    {(layer.who_approved || layer.who_rejected) && (
                                                        <div className="mt-2 pt-2 border-top">
                                                            <small className="text-muted">
                                                                {layer.who_approved && (
                                                                    <span className="text-success">
                                                                        ✓ Approved by: {typeof layer.who_approved === 'object'
                                                                            ? layer.who_approved.employee_name
                                                                            : layer.who_approved}
                                                                    </span>
                                                                )}
                                                                {layer.who_rejected && (
                                                                    <span className="text-danger">
                                                                        ✗ Rejected by: {typeof layer.who_rejected === 'object'
                                                                            ? layer.who_rejected.employee_name
                                                                            : layer.who_rejected}
                                                                    </span>
                                                                )}
                                                            </small>
                                                        </div>
                                                    )}
                                                </CardBody>
                                            </Card>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleCloseDetailsModal}>
                            Close
                        </Button>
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
                        {modalError && ( // ADD THIS BLOCK
                            <Alert variant="danger" onClose={() => setModalError('')} dismissible className="mb-3">
                                <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                {modalError}
                            </Alert>
                        )}
                        {loadingDetailedData && (
                            <div className="text-center py-3 mb-3">
                                <Spinner animation="border" size="sm" variant="primary" />
                                <span className="ms-2 small text-muted">Loading approval details...</span>
                            </div>
                        )}
                        {pendingOverrideAction && (
                            <div>
                                {/* Warning Alert */}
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
                                                    "You are about to override a rejected leave request. This will approve the request and notify the employee immediately."
                                                }
                                                {pendingOverrideAction.isRejectOverride &&
                                                    "You are about to override an approved leave request. This will reject the request and notify the employee immediately."
                                                }
                                            </p>
                                        </div>
                                    </div>
                                </Alert>

                                {/* Request Details Card */}
                                <Card className="mb-4 border-0 shadow-sm">
                                    <CardHeader className="bg-light border-0">
                                        <h6 className="mb-0 d-flex align-items-center">
                                            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                                            Leave Request Details
                                        </h6>
                                    </CardHeader>
                                    <CardBody>
                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Employee</small>
                                                    <strong>{pendingOverrideAction.approval.leave_request_details?.employee_name}</strong>
                                                </div>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Leave Type</small>
                                                    <span>{pendingOverrideAction.approval.leave_request_details?.leave_type}</span>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Duration</small>
                                                    <span>{pendingOverrideAction.approval.leave_request_details?.days} days</span>
                                                </div>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Reason</small>
                                                    <span>{pendingOverrideAction.approval.leave_request_details?.reason}</span>
                                                </div>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Current Status</small>
                                                    <Badge bg={getStatusBadge(pendingOverrideAction.approval.status)}>
                                                        {pendingOverrideAction.approval.status}
                                                    </Badge>
                                                </div>
                                            </Col>
                                        </Row>
                                        <div className="mt-2">
                                            <small className="text-muted d-block">Period</small>
                                            <span>
                                                {new Date(pendingOverrideAction.approval.leave_request_details?.start_date).toLocaleDateString()}
                                                {' to '}
                                                {new Date(pendingOverrideAction.approval.leave_request_details?.end_date).toLocaleDateString()}
                                            </span>
                                        </div>
                                        {/* Document Section */}
                                        {pendingOverrideAction.approval?.leave_request_details?.documents &&
                                            pendingOverrideAction.approval.leave_request_details.documents.length > 0 && (
                                                <DocumentViewer documents={pendingOverrideAction.approval.leave_request_details.documents} />
                                            )}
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
                                                        <small className="text-muted">Employee gets instant notification</small>
                                                    </div>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                {pendingOverrideAction.isApproveOverride && (
                                                    <div className="d-flex align-items-start mb-3">
                                                        <div className="rounded-circle bg-success bg-opacity-10 p-1 me-2 mt-1">
                                                            <IconifyIcon icon="solar:calendar-add-broken" className="text-success" style={{ fontSize: '14px' }} />
                                                        </div>
                                                        <div>
                                                            <small className="fw-medium d-block">Balance Update</small>
                                                            <small className="text-muted">Leave balance will be adjusted</small>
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

                                {/* Important Note */}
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

                                {/* ADDITIONAL: Current Approval Status Section */}
                                {detailedApprovalData && detailedApprovalData.approvals && detailedApprovalData.approvals.length > 0 && (
                                    <div className="mb-3">
                                        <h6>Current Approval Status</h6>
                                        {detailedApprovalData.approvals.map((layer, layerIdx) => (
                                            <Card key={layerIdx} className="mb-3 border">
                                                <CardHeader className="bg-light">
                                                    <div className="d-flex justify-content-between align-items-center">
                                                        <div>
                                                            <strong>{layer.layer_name}</strong>
                                                            <Badge bg="secondary" className="ms-2">
                                                                {layer.layer_type}
                                                            </Badge>
                                                        </div>
                                                        <Badge bg={getStatusBadge(layer.layer_status)}>
                                                            {layer.layer_status}
                                                        </Badge>
                                                    </div>
                                                    <small className="text-muted">
                                                        {layer.department} • {layer.location}
                                                    </small>
                                                </CardHeader>
                                                <CardBody>
                                                    {layer.total_signatories > 0 ? (
                                                        <div className="table-responsive">
                                                            <Table size="sm" className="mb-0">
                                                                <thead>
                                                                    <tr>
                                                                        <th>Signatory</th>
                                                                        <th>Designation</th>
                                                                        <th>Status</th>
                                                                        <th>Action Date</th>
                                                                        <th>Comments</th>
                                                                    </tr>
                                                                </thead>
                                                                <tbody>
                                                                    {layer.all_signatories.map((signatory, sigIdx) => (
                                                                        <tr key={sigIdx}>
                                                                            <td>
                                                                                <div>
                                                                                    <div>{signatory.employee_name}</div>
                                                                                    <small className="text-muted">
                                                                                        {signatory.employee_id}
                                                                                    </small>
                                                                                </div>
                                                                            </td>
                                                                            <td>{signatory.designation}</td>
                                                                            <td>
                                                                                <Badge bg={getStatusBadge(signatory.status)}>
                                                                                    {signatory.status}
                                                                                </Badge>
                                                                                {signatory.is_auto_approved && (
                                                                                    <Badge bg="info" className="ms-1">Auto</Badge>
                                                                                )}
                                                                                {signatory.is_auto_rejected && (
                                                                                    <Badge bg="warning" className="ms-1">Auto</Badge>
                                                                                )}
                                                                            </td>
                                                                            <td>
                                                                                <small>
                                                                                    {signatory.action_date
                                                                                        ? new Date(signatory.action_date).toLocaleString()
                                                                                        : '-'
                                                                                    }
                                                                                </small>
                                                                            </td>
                                                                            <td>
                                                                                <small>{signatory.comments || '-'}</small>
                                                                            </td>
                                                                        </tr>
                                                                    ))}
                                                                </tbody>
                                                            </Table>
                                                        </div>
                                                    ) : (
                                                        <div className="text-center text-muted py-2">
                                                            <small>No signatories assigned to this layer</small>
                                                        </div>
                                                    )}

                                                    {/* Show who took action */}
                                                    {(layer.who_approved || layer.who_rejected) && (
                                                        <div className="mt-2 pt-2 border-top">
                                                            <small className="text-muted">
                                                                {layer.who_approved && (
                                                                    <span className="text-success">
                                                                        ✓ Approved by: {typeof layer.who_approved === 'object'
                                                                            ? layer.who_approved.employee_name
                                                                            : layer.who_approved}
                                                                    </span>
                                                                )}
                                                                {layer.who_rejected && (
                                                                    <span className="text-danger">
                                                                        ✗ Rejected by: {typeof layer.who_rejected === 'object'
                                                                            ? layer.who_rejected.employee_name
                                                                            : layer.who_rejected}
                                                                    </span>
                                                                )}
                                                            </small>
                                                        </div>
                                                    )}
                                                </CardBody>
                                            </Card>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer className="border-0 pt-0">
                        <Button
                            variant="outline-secondary"
                            onClick={handleOverrideCancelled}
                            className="px-4"
                        >
                            <IconifyIcon icon="solar:close-circle-broken" className="me-2" />
                            Cancel
                        </Button>
                        <Button
                            variant={pendingOverrideAction?.isApproveOverride ? "success" : "danger"}
                            onClick={handleOverrideConfirmed}
                            className="px-4"
                        >
                            <IconifyIcon
                                icon={pendingOverrideAction?.isApproveOverride ? "solar:check-circle-broken" : "solar:close-circle-broken"}
                                className="me-2"
                            />
                            {pendingOverrideAction?.isApproveOverride ? "Proceed to Approve" : "Proceed to Reject"}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Cancel Leave Request Modal */}
                <Modal show={showCancelModal} onHide={handleCloseCancelModal} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:forbidden-circle-broken" className="me-2 text-warning" />
                            Cancel Approved Leave Request
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {modalError && ( // ADD THIS BLOCK
                            <Alert variant="danger" onClose={() => setModalError('')} dismissible className="mb-3">
                                <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                {modalError}
                            </Alert>
                        )}
                        {loadingDetailedData && (
                            <div className="text-center py-3 mb-3">
                                <Spinner animation="border" size="sm" variant="primary" />
                                <span className="ms-2 small text-muted">Loading approval details...</span>
                            </div>
                        )}
                        {selectedApproval && (
                            <div>
                                <Alert variant="warning" className="mb-3">
                                    <IconifyIcon icon="solar:warning-broken" className="me-2" />
                                    <strong>Warning:</strong> You are about to cancel an approved leave request. This action will:
                                    <ul className="mb-0 mt-2">
                                        <li>Change the leave status to &apos;Cancelled&apos;</li>
                                        <li>Restore the employee&apos;s leave balance</li>
                                        <li>Notify the employee immediately</li>
                                        <li>Create an audit trail of this action</li>
                                    </ul>
                                </Alert>

                                <div className="mb-3">
                                    <h6>Leave Request Details</h6>
                                    <div className="bg-light p-3 rounded">
                                        <div><strong>Employee:</strong> {selectedApproval.leave_request_details?.employee_name}</div>
                                        <div><strong>Leave Type:</strong> {selectedApproval.leave_request_details?.leave_type}</div>
                                        <div><strong>Duration:</strong> {selectedApproval.leave_request_details?.days} days</div>
                                        <div><strong>Period:</strong> {new Date(selectedApproval.leave_request_details?.start_date).toLocaleDateString()} to {new Date(selectedApproval.leave_request_details?.end_date).toLocaleDateString()}</div>
                                        <div><strong>Current Status:</strong>
                                            <Badge bg="success" className="ms-2">
                                                {selectedApproval.leave_request_details?.status}
                                            </Badge>
                                        </div>
                                        <div><strong>Reason:</strong> {selectedApproval.leave_request_details?.reason} </div>
                                    </div>
                                </div>

                                <Form.Group className="mb-3">
                                    <Form.Label>
                                        Cancellation Reason <span className="text-danger">*</span>
                                    </Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={4}
                                        value={cancelReason}
                                        onChange={(e) => setCancelReason(e.target.value)}
                                        placeholder="Please provide a detailed reason for cancelling this approved leave request..."
                                        disabled={submitting}
                                    />
                                    <Form.Text className="text-muted">
                                        This reason will be visible to the employee and recorded in the audit log.
                                    </Form.Text>
                                </Form.Group>
                            </div>
                        )}
                        {/* ADDITIONAL: Current Approval Status Section */}
                        {detailedApprovalData && detailedApprovalData.approvals && detailedApprovalData.approvals.length > 0 && (
                            <div className="mb-3">
                                <h6>Current Approval Status</h6>
                                {detailedApprovalData.approvals.map((layer, layerIdx) => (
                                    <Card key={layerIdx} className="mb-3 border">
                                        <CardHeader className="bg-light">
                                            <div className="d-flex justify-content-between align-items-center">
                                                <div>
                                                    <strong>{layer.layer_name}</strong>
                                                    <Badge bg="secondary" className="ms-2">
                                                        {layer.layer_type}
                                                    </Badge>
                                                </div>
                                                <Badge bg={getStatusBadge(layer.layer_status)}>
                                                    {layer.layer_status}
                                                </Badge>
                                            </div>
                                            <small className="text-muted">
                                                {layer.department} • {layer.location}
                                            </small>
                                        </CardHeader>
                                        <CardBody>
                                            {layer.total_signatories > 0 ? (
                                                <div className="table-responsive">
                                                    <Table size="sm" className="mb-0">
                                                        <thead>
                                                            <tr>
                                                                <th>Signatory</th>
                                                                <th>Designation</th>
                                                                <th>Status</th>
                                                                <th>Action Date</th>
                                                                <th>Comments</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {layer.all_signatories.map((signatory, sigIdx) => (
                                                                <tr key={sigIdx}>
                                                                    <td>
                                                                        <div>
                                                                            <div>{signatory.employee_name}</div>
                                                                            <small className="text-muted">
                                                                                {signatory.employee_id}
                                                                            </small>
                                                                        </div>
                                                                    </td>
                                                                    <td>{signatory.designation}</td>
                                                                    <td>
                                                                        <Badge bg={getStatusBadge(signatory.status)}>
                                                                            {signatory.status}
                                                                        </Badge>
                                                                        {signatory.is_auto_approved && (
                                                                            <Badge bg="info" className="ms-1">Auto</Badge>
                                                                        )}
                                                                        {signatory.is_auto_rejected && (
                                                                            <Badge bg="warning" className="ms-1">Auto</Badge>
                                                                        )}
                                                                    </td>
                                                                    <td>
                                                                        <small>
                                                                            {signatory.action_date
                                                                                ? new Date(signatory.action_date).toLocaleString()
                                                                                : '-'
                                                                            }
                                                                        </small>
                                                                    </td>
                                                                    <td>
                                                                        <small>{signatory.comments || '-'}</small>
                                                                    </td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </Table>
                                                </div>
                                            ) : (
                                                <div className="text-center text-muted py-2">
                                                    <small>No signatories assigned to this layer</small>
                                                </div>
                                            )}

                                            {/* Show who took action */}
                                            {(layer.who_approved || layer.who_rejected) && (
                                                <div className="mt-2 pt-2 border-top">
                                                    <small className="text-muted">
                                                        {layer.who_approved && (
                                                            <span className="text-success">
                                                                ✓ Approved by: {typeof layer.who_approved === 'object'
                                                                    ? layer.who_approved.employee_name
                                                                    : layer.who_approved}
                                                            </span>
                                                        )}
                                                        {layer.who_rejected && (
                                                            <span className="text-danger">
                                                                ✗ Rejected by: {typeof layer.who_rejected === 'object'
                                                                    ? layer.who_rejected.employee_name
                                                                    : layer.who_rejected}
                                                            </span>
                                                        )}
                                                    </small>
                                                </div>
                                            )}
                                        </CardBody>
                                    </Card>
                                ))}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleCloseCancelModal} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button
                            variant="warning"
                            onClick={handleSubmitCancel}
                            disabled={submitting || !cancelReason.trim()}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Cancelling...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:forbidden-circle-broken" className="me-1" />
                                    Cancel Leave Request
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default LeaveApprovalsPage;