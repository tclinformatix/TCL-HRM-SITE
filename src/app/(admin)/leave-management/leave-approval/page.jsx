'use client';
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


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
                                    <AppButton
                                        variant="outline-primary"
                                        size="sm"
                                        onClick={() => window.open(doc.document, '_blank')}
                                    >
                                        <IconifyIcon icon="solar:eye-bold" className="me-1" />
                                        View
                                    </AppButton>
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
    const [showAllLayerStatus, setShowAllLayerStatus] = useState(false);

    // Leave History Modal States
    const [showLeaveHistory, setShowLeaveHistory] = useState({
        allEmployeeLeaves: false,
        employeeLeaveBalance: false,
        latestApprovedLeave: false
    });

    const [detailedApprovalData, setDetailedApprovalData] = useState(null);
    const [loadingDetailedData, setLoadingDetailedData] = useState(false);

    // Loading states
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Filter States
    const [selectedStatus, setSelectedStatus] = useState('pending');
    const [selectedFinalStatus, setSelectedFinalStatus] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [selectedLocation, setSelectedLocation] = useState('');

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

    // Edit Leave Modal States
    const [showEditModal, setShowEditModal] = useState(false);
    const [editLeaveData, setEditLeaveData] = useState({
        startDate: '',
        endDate: ''
    });
    const [showPermissionDeniedModal, setShowPermissionDeniedModal] = useState(false);

    // Override Confirmation Modal States
    const [showOverrideModal, setShowOverrideModal] = useState(false);
    const [pendingOverrideAction, setPendingOverrideAction] = useState(null);

    const [selectedApprovals, setSelectedApprovals] = useState(new Set());
    const [showBulkActionModal, setShowBulkActionModal] = useState(false);
    const [bulkAction, setBulkAction] = useState(''); // 'approve' or 'reject'
    const [bulkComments, setBulkComments] = useState('');
    const [bulkActionResults, setBulkActionResults] = useState([]);
    const [showBulkResultsModal, setShowBulkResultsModal] = useState(false);
    const [recentlyFailedIds, setRecentlyFailedIds] = useState(new Set());

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });
    const [modalError, setModalError] = useState('');

    // Status options
    const statusOptions = [
        { value: 'pending', label: 'Pending' },
        { value: 'approved', label: 'Approved' },
        { value: 'rejected', label: 'Rejected' },
        { value: 'cancelled', label: 'Cancelled' },
        { value: 'bypassed', label: 'Bypassed' }
    ];

    // Date formatting helper - converts YYYY-MM-DD to DD/MM/YYYY
    const formatDate = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${day}/${month}/${year}`;
    };

    // Helper Functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    const toggleLeaveHistorySection = (section) => {
        setShowLeaveHistory(prev => ({
            ...prev,
            [section]: !prev[section]
        }));
    };

    // ✅ FIXED: API Functions - Remove filtering from API calls
    const fetchAllApprovals = useCallback(async () => {
        try {
            const params = new URLSearchParams();

            // Add status filter
            if (selectedStatus === 'pending') {
                params.append('status', "Pending");
            } else if (selectedStatus === 'approved') {
                params.append('status', 'Approved');
            } else if (selectedStatus === 'rejected') {
                params.append('status', 'Rejected');
            } else if (selectedStatus === 'cancelled') {
                params.append('status', 'Cancelled');
            } else if (selectedStatus === 'bypassed') {
                params.append('status', 'Bypassed');
            }

            if (selectedFinalStatus) {
                if (selectedFinalStatus === 'pending') {
                    params.append('final_status', "Pending");
                } else if (selectedFinalStatus === 'approved') {
                    params.append('final_status', 'Approved');
                } else if (selectedFinalStatus === 'rejected') {
                    params.append('final_status', 'Rejected');
                } else if (selectedFinalStatus === 'cancelled') {
                    params.append('final_status', 'Cancelled');
                }
            }

            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/approvals/fetch-all/?${params}`, {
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
            showAlert('Failed to load all approvals', 'danger');
            setAllApprovals([]);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert, selectedStatus, selectedFinalStatus]);

    const checkCanEdit = async (approvalId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/approvals/${approvalId}/can-edit/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                return data.success;
            }
            return false;
        } catch (error) {
            console.error('Error checking edit permission:', error);
            return false;
        }
    };

    const editLeaveRequest = async (approvalId, startDate, endDate) => {
        if (!uiPermissions.canApprove) {
            showAlert('You do not have permission to edit leave requests', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/approvals/${approvalId}/edit-leave/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    leave_start_date: startDate,
                    leave_end_date: endDate
                })
            });

            if (response.ok) {
                showAlert('Leave request updated successfully', 'success');
                setModalError('');

                if (singleViewMode && singleApprovalId) {
                    await fetchSingleApproval(singleApprovalId);
                } else {
                    await fetchAllApprovals();
                }

                setShowEditModal(false);
                setEditLeaveData({ startDate: '', endDate: '' });
                setSelectedApproval(null);
            } else {
                const errorData = await response.json();
                setModalError(errorData.error || 'Failed to update leave request');
            }
        } catch (error) {
            setModalError('Failed to update leave request');
        } finally {
            setSubmitting(false);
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
                setModalError('');

                // Add this conditional check
                if (singleViewMode && singleApprovalId) {
                    await fetchSingleApproval(singleApprovalId);
                } else {
                    await fetchAllApprovals();
                }

                setShowApprovalModal(false);
                setComments('');
                setSelectedApproval(null);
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
                setModalError('');

                // Add this conditional check
                if (singleViewMode && singleApprovalId) {
                    await fetchSingleApproval(singleApprovalId);
                } else {
                    await fetchAllApprovals();
                }

                setShowApprovalModal(false);
                setComments('');
                setSelectedApproval(null);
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

                // Add this conditional check
                if (singleViewMode && singleApprovalId) {
                    await fetchSingleApproval(singleApprovalId);
                } else {
                    await fetchAllApprovals();
                }

                setShowCancelModal(false);
                setCancelReason('');
                setSelectedApproval(null);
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

    const handleSelectAll = (e) => {
        if (e.target.checked) {
            const newSelected = new Set(
                currentApprovals
                    .filter(approval => approval.leave_request_details?.status !== 'Cancelled')
                    .map(approval => approval.id)
            );
            setSelectedApprovals(newSelected);
        } else {
            setSelectedApprovals(new Set());
        }
    };

    const handleSelectApproval = (approvalId) => {
        const newSelected = new Set(selectedApprovals);
        if (newSelected.has(approvalId)) {
            newSelected.delete(approvalId);
        } else {
            newSelected.add(approvalId);
        }
        setSelectedApprovals(newSelected);
    };

    const handleShowBulkActionModal = (action) => {
        if (selectedApprovals.size === 0) {
            showAlert('Please select at least one approval', 'warning');
            return;
        }

        if (action === 'approve' && !uiPermissions.canApprove) {
            showAlert('You do not have permission to approve leave requests', 'warning');
            return;
        }

        if (action === 'reject' && !uiPermissions.canReject) {
            showAlert('You do not have permission to reject leave requests', 'warning');
            return;
        }

        setBulkAction(action);
        setBulkComments('');
        setShowBulkActionModal(true);
    };

    const handleCloseBulkActionModal = () => {
        setShowBulkActionModal(false);
        setBulkAction('');
        setBulkComments('');
        setModalError('');
    };

    const handleCloseBulkResultsModal = () => {
        setShowBulkResultsModal(false);
        setBulkActionResults([]);
    };

    const handleSubmitBulkAction = async () => {
        if (bulkAction === 'reject' && !bulkComments.trim()) {
            setModalError('Rejection reason is required');
            return;
        }

        try {
            setSubmitting(true);
            const endpoint = bulkAction === 'approve'
                ? `${API_BASE_URL}/api/service_leave_management/approvals/bulk-approve/`
                : `${API_BASE_URL}/api/service_leave_management/approvals/bulk-reject/`;

            const response = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    [bulkAction === 'approve' ? 'approve_pk_list' : 'reject_pk_list']: Array.from(selectedApprovals),
                    comments: bulkComments || (bulkAction === 'approve' ? 'Approved' : 'Rejected')
                })
            });

            if (response.ok) {
                const results = await response.json();
                setBulkActionResults(results);

                // Extract failed approval IDs and APPEND to existing failed IDs
                const newFailedIds = new Set(recentlyFailedIds); // Start with existing failed IDs
                const selectedArray = Array.from(selectedApprovals);
                results.forEach((result, index) => {
                    const [response, statusCode] = result;
                    if (statusCode !== 200) {
                        // Match the failed result to the original approval ID
                        newFailedIds.add(selectedArray[index]); // Add new failed ID
                    }
                });
                setRecentlyFailedIds(newFailedIds); // Set the combined Set

                setShowBulkActionModal(false);
                setShowBulkResultsModal(true);

                // Refresh data
                await fetchAllApprovals();

                // Clear selection
                setSelectedApprovals(new Set());
            } else {
                const errorData = await response.json();
                setModalError(errorData.error || 'Failed to process bulk action');
            }
        } catch (error) {
            setModalError('Failed to process bulk action');
        } finally {
            setSubmitting(false);
        }
    };

    const getSelectedApprovalDetails = () => {
        return currentApprovals.filter(approval => selectedApprovals.has(approval.id));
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

    const handleShowEditModal = async (approval) => {
        // Check if user can edit when button is clicked
        const canEdit = await checkCanEdit(approval.id);

        if (!canEdit) {
            setShowPermissionDeniedModal(true);
            return;
        }

        // Fetch detailed data
        await fetchDetailedRequestData(approval.leave_request_details?.id);

        setSelectedApproval(approval);
        setEditLeaveData({
            startDate: approval.leave_request_details?.start_date || '',
            endDate: approval.leave_request_details?.end_date || ''
        });
        setShowEditModal(true);
    };

    const handleCloseEditModal = () => {
        setShowEditModal(false);
        setSelectedApproval(null);
        setEditLeaveData({ startDate: '', endDate: '' });
        setDetailedApprovalData(null);
        setModalError('');
    };

    const handleSubmitEdit = () => {
        if (!editLeaveData.startDate || !editLeaveData.endDate) {
            setModalError('Both start date and end date are required');
            return;
        }
        if (new Date(editLeaveData.startDate) > new Date(editLeaveData.endDate)) {
            setModalError('Start date cannot be greater than end date');
            return;
        }
        editLeaveRequest(selectedApproval.id, editLeaveData.startDate, editLeaveData.endDate);
    };

    const handleCloseCancelModal = () => {
        setShowCancelModal(false);
        setSelectedApproval(null);
        setCancelReason('');
        setDetailedApprovalData(null);
        setShowLeaveHistory({ allEmployeeLeaves: false, employeeLeaveBalance: false, latestApprovedLeave: false });
        setShowAllLayerStatus(false);
        setModalError('');
    };

    const handleCloseDetailsModal = () => {
        setShowDetailsModal(false);
        setShowLeaveHistory({ allEmployeeLeaves: false, employeeLeaveBalance: false, latestApprovedLeave: false });
        setShowAllLayerStatus(false);
        setSelectedApproval(null);
        setDetailedApprovalData(null);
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

                // ADDITIONALLY fetch detailed request data for My Approval Status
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
        setShowLeaveHistory({ allEmployeeLeaves: false, employeeLeaveBalance: false, latestApprovedLeave: false });
        setShowAllLayerStatus(false);
    };

    const handleCloseApprovalModal = () => {
        setShowApprovalModal(false);
        setSelectedApproval(null);
        setApprovalAction('');
        setComments('');
        setShowLeaveHistory({ allEmployeeLeaves: false, employeeLeaveBalance: false, latestApprovedLeave: false });
        setShowAllLayerStatus(false);
        setDetailedApprovalData(null);
        setModalError('');
    };

    const toggleAllLayerStatus = () => {
        setShowAllLayerStatus(prev => !prev);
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
        setSelectedStatus('pending');
        setSelectedFinalStatus('');
        setStartDate('');
        setEndDate('');
        setSelectedLocation('');
        setCurrentPage(1);
    };

    const getStatusBadge = (status) => {
        const statusMap = {
            'pending': 'warning',
            'approved': 'success',
            'rejected': 'danger',
            'cancelled': 'secondary',
            'bypassed': 'info',
        };
        return statusMap[status?.toLowerCase()] || 'secondary';
    };

    // Add this after the statusOptions array
    const uniqueLocations = useMemo(() => {
        const locations = allApprovals
            .map(approval => approval.leave_request_details?.location_name)
            .filter(Boolean);
        return [...new Set(locations)].sort();
    }, [allApprovals]);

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

        // Normal list view - backend already filtered by status
        const dataToFilter = allApprovals;

        if (!Array.isArray(dataToFilter)) {
            return [];
        }

        // Apply client-side filters
        let filtered = dataToFilter.filter(approval => {
            const matchesSearch = searchTerm === '' ||
                approval.leave_request_details?.employee_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                approval.leave_request_details?.employee_id?.toString().includes(searchTerm) ||
                approval.leave_request_details?.leave_type?.toLowerCase().includes(searchTerm.toLowerCase());

            // Date filtering
            const leaveStartDate = approval.leave_request_details?.start_date;

            let matchesDateRange = true;
            if (startDate && endDate) {
                // Both dates selected: check if leave start date is within range
                matchesDateRange = leaveStartDate &&
                    new Date(leaveStartDate) >= new Date(startDate) &&
                    new Date(leaveStartDate) <= new Date(endDate);
            } else if (startDate) {
                // Only start date selected: check if leave start date is from start date onwards
                matchesDateRange = leaveStartDate && new Date(leaveStartDate) >= new Date(startDate);
            }

            // Location filtering
            const matchesLocation = !selectedLocation || approval.leave_request_details?.location_name === selectedLocation;

            return matchesSearch && matchesDateRange && matchesLocation;
        });

        filtered = filtered.map(approval => ({
            ...approval,
            can_override: calculateCanOverride(approval)
        }));

        // UPDATED SORTING LOGIC
        filtered.sort((a, b) => {
            const statusOrder = { 'pending': 0, 'approved': 1, 'rejected': 2, 'cancelled': 3, 'bypassed': 4 };
            const aOrder = statusOrder[a.status?.toLowerCase()] ?? 3;
            const bOrder = statusOrder[b.status?.toLowerCase()] ?? 3;

            // If same status, check if recently failed
            if (aOrder === bOrder) {
                const aFailed = recentlyFailedIds.has(a.id);
                const bFailed = recentlyFailedIds.has(b.id);

                // Push failed items to the end
                if (aFailed && !bFailed) return 1;
                if (!aFailed && bFailed) return -1;
                return 0;
            }

            return aOrder - bOrder;
        });

        return filtered;
    }, [allApprovals, searchTerm, startDate, endDate, selectedLocation, calculateCanOverride, singleViewMode, singleApprovalData, recentlyFailedIds]); // ADD recentlyFailedIds to dependencies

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

    const AllLayerStatusSection = ({ approvalData, showStatus, toggleStatus }) => {
        if (!approvalData || !approvalData.approvals || approvalData.approvals.length === 0) {
            return null;
        }

        return (
            <Card className="mb-3 border">
                <CardHeader
                    className="bg-light cursor-pointer"
                    onClick={toggleStatus}
                    style={{ cursor: 'pointer' }}
                >
                    <div className="d-flex justify-content-between align-items-center">
                        <span>
                            <IconifyIcon icon="solar:layers-minimalistic-bold" className="text-primary me-2" />
                            All Layer Status ({approvalData.approvals.length} layers)
                        </span>
                        <IconifyIcon
                            icon={showStatus ? "solar:alt-arrow-up-bold" : "solar:alt-arrow-down-bold"}
                        />
                    </div>
                </CardHeader>
                {showStatus && (
                    <CardBody>
                        {approvalData.approvals.map((layer, layerIdx) => (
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
                                                                        ? formatDate(signatory.action_date)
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
                    </CardBody>
                )}
            </Card>
        );
    };

    const LeaveHistorySection = ({ leaveHistory, showLeaveHistory, toggleSection }) => {
        if (!leaveHistory) return null;

        return (
            <div className="mt-4 border-top pt-3">

                {/* Latest Approved Leave */}
                {leaveHistory.latest_approved_leave && leaveHistory.latest_approved_leave.length > 0 && (
                    <Card className="mb-3 border">
                        <CardHeader
                            className="bg-light cursor-pointer"
                            onClick={() => toggleSection('latestApprovedLeave')}
                            style={{ cursor: 'pointer' }}
                        >
                            <div className="d-flex justify-content-between align-items-center">
                                <span>
                                    <IconifyIcon icon="solar:check-circle-bold" className="text-success me-2" />
                                    Latest Approved Leave
                                </span>
                                <IconifyIcon
                                    icon={showLeaveHistory.latestApprovedLeave ? "solar:alt-arrow-up-bold" : "solar:alt-arrow-down-bold"}
                                />
                            </div>
                        </CardHeader>
                        {showLeaveHistory.latestApprovedLeave && (
                            <CardBody>
                                <Row>
                                    <Col md={6}>
                                        <p className="mb-2"><strong>Leave Type:</strong> {leaveHistory.latest_approved_leave.leave_type}</p>
                                        <p className="mb-2"><strong>Start Date:</strong> {formatDate(leaveHistory.latest_approved_leave.leave_start_date)}</p>
                                        <p className="mb-2"><strong>End Date:</strong> {formatDate(leaveHistory.latest_approved_leave.leave_end_date)}</p>
                                    </Col>
                                    <Col md={6}>
                                        <p className="mb-2"><strong>Leave Days:</strong> {leaveHistory.latest_approved_leave.leave_days}</p>
                                        <p className="mb-2"><strong>Status:</strong> <Badge bg="success">{leaveHistory.latest_approved_leave.status}</Badge></p>
                                        <p className="mb-2"><strong>Working Days:</strong> {leaveHistory.latest_approved_leave.excluded_days_info.working_days_applied}</p>
                                    </Col>
                                </Row>
                            </CardBody>
                        )}
                    </Card>
                )}

                {/* Employee Leave Balance */}
                {leaveHistory.employee_leave_balance && leaveHistory.employee_leave_balance.length > 0 && (
                    <Card className="mb-3 border">
                        <CardHeader
                            className="bg-light cursor-pointer"
                            onClick={() => toggleSection('employeeLeaveBalance')}
                            style={{ cursor: 'pointer' }}
                        >
                            <div className="d-flex justify-content-between align-items-center">
                                <span>
                                    <IconifyIcon icon="solar:wallet-bold" className="text-primary me-2" />
                                    Leave Balance
                                </span>
                                <IconifyIcon
                                    icon={showLeaveHistory.employeeLeaveBalance ? "solar:alt-arrow-up-bold" : "solar:alt-arrow-down-bold"}
                                />
                            </div>
                        </CardHeader>
                        {showLeaveHistory.employeeLeaveBalance && (
                            <CardBody>
                                <Table striped bordered hover size="sm">
                                    <thead>
                                        <tr>
                                            <th>Leave Type</th>
                                            <th>Available</th>
                                            <th>Used</th>
                                            <th>Total</th>
                                            <th>Carry Forward</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {leaveHistory.employee_leave_balance.map((balance, idx) => (
                                            <tr key={idx}>
                                                <td>{balance.leave_type}</td>
                                                <td><Badge bg="success">{balance.available_balance}</Badge></td>
                                                <td><Badge bg="warning">{balance.total_used_days}</Badge></td>
                                                <td>{balance.leave_balance}</td>
                                                <td>{balance.carry_forward_balance}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            </CardBody>
                        )}
                    </Card>
                )}

                {/* All Employee Leaves */}
                {leaveHistory.all_employee_leaves && leaveHistory.all_employee_leaves.length > 0 && (
                    <Card className="mb-3 border">
                        <CardHeader
                            className="bg-light cursor-pointer"
                            onClick={() => toggleSection('allEmployeeLeaves')}
                            style={{ cursor: 'pointer' }}
                        >
                            <div className="d-flex justify-content-between align-items-center">
                                <span>
                                    <IconifyIcon icon="solar:calendar-bold" className="text-warning me-2" />
                                    All Leave History ({leaveHistory.all_employee_leaves.length})
                                </span>
                                <IconifyIcon
                                    icon={showLeaveHistory.allEmployeeLeaves ? "solar:alt-arrow-up-bold" : "solar:alt-arrow-down-bold"}
                                />
                            </div>
                        </CardHeader>
                        {showLeaveHistory.allEmployeeLeaves && (
                            <CardBody>
                                <div className="table-responsive">
                                    <Table striped bordered hover size="sm">
                                        <thead>
                                            <tr>
                                                <th>Start Date</th>
                                                <th>End Date</th>
                                                <th>Days</th>
                                                <th>Leave Type</th>
                                                <th>Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {leaveHistory.all_employee_leaves.map((leave, idx) => (
                                                <tr key={idx}>
                                                    <td>{formatDate(leave.leave_start_date)}</td>
                                                    <td>{formatDate(leave.leave_end_date)}</td>
                                                    <td>{leave.leave_days}</td>
                                                    <td>{leave.leave_type}</td>
                                                    <td>
                                                        <Badge bg={
                                                            leave.status === 'Approved' ? 'success' :
                                                                leave.status === 'Rejected' ? 'danger' :
                                                                    leave.status === 'Cancelled' ? 'warning' : 'secondary'
                                                        }>
                                                            {leave.status}
                                                        </Badge>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </Table>
                                </div>
                            </CardBody>
                        )}
                    </Card>
                )}
            </div>
        );
    };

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
        setSelectedApprovals(new Set());
        // REMOVE THIS LINE: setRecentlyFailedIds(new Set()); 
        // Keep recentlyFailedIds so failed items stay at the end even after filter changes
    }, [searchTerm, selectedStatus, startDate, endDate, selectedLocation, selectedFinalStatus]);

    // ✅ PERMISSIONS: Modified initial data loading
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView && !singleViewMode) {
            const loadData = async () => {
                setLoading(true);
                await Promise.all([fetchAllApprovals()]);
                setLoading(false);
            };
            loadData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [selectedStatus, permissionsLoading, uiPermissions.canView, fetchAllApprovals, singleViewMode, selectedFinalStatus]);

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
                <PageTitle title="Leave Approvals" />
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
                <PageTitle title="Leave Approvals" />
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
                <PageTitle title="Leave Approvals" />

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
                                            {singleViewMode ? `Approval Details` : 'Leave Approvals Management'}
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
                                            <AppButton variant="primary" onClick={handleSeeAll}>
                                                <IconifyIcon icon="solar:list-check-broken" className="me-2" />
                                                View All Approvals
                                            </AppButton>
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
                                                        <th>Leave Details</th>
                                                        <th>Duration</th>
                                                        <th>Layer</th>
                                                        <th>My Approval Status</th>
                                                        <th>Final Status</th>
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
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div className="small">
                                                                    <div>
                                                                        {formatDate(approval.leave_request_details?.start_date)}
                                                                    </div>
                                                                    <div className="text-muted">
                                                                        to {formatDate(approval.leave_request_details?.end_date)}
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
                                                                    <AppButton
                                                                        variant="soft-info"
                                                                        onClick={() => handleShowDetails(approval)}
                                                                        title="View Details"
                                                                    >
                                                                        <IconifyIcon icon="solar:eye-broken" />
                                                                    </AppButton>
                                                                    {/* Edit Button - Only show if user can edit */}
                                                                    {uiPermissions.canApprove && approval.status === 'Pending' && (
                                                                        <AppButton
                                                                            variant="soft-warning"
                                                                            onClick={() => handleShowEditModal(approval)}
                                                                            disabled={submitting}
                                                                            title="Edit Leave Request"
                                                                        >
                                                                            <IconifyIcon icon="solar:pen-broken" />
                                                                        </AppButton>
                                                                    )}

                                                                    {approval.leave_request_details?.status !== 'Cancelled' && (
                                                                        <>
                                                                            {uiPermissions.canApprove && (
                                                                                (approval.status === 'Pending' ||
                                                                                    (approval.can_override && approval.status === 'Rejected')) && (
                                                                                    <AppButton
                                                                                        variant={approval.status === 'Rejected' ? 'success' : 'soft-success'}
                                                                                        onClick={() => handleShowApprovalModal('approve', approval)}
                                                                                        disabled={submitting}
                                                                                        title={approval.can_override && approval.status === 'Rejected'
                                                                                            ? "Override and Approve Request"
                                                                                            : "Approve Request"}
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
                                                                                        onClick={() => handleShowApprovalModal('reject', approval)}
                                                                                        disabled={submitting}
                                                                                        title={approval.can_override && approval.status === 'Approved'
                                                                                            ? "Override and Reject Request"
                                                                                            : "Reject Request"}
                                                                                    >
                                                                                        <IconifyIcon icon="solar:close-circle-broken" />
                                                                                    </AppButton>
                                                                                )
                                                                            )}

                                                                            {approval.can_override &&
                                                                                approval.leave_request_details?.status === 'Approved' && (
                                                                                    <AppButton
                                                                                        variant="warning"
                                                                                        onClick={() => handleShowCancelModal(approval)}
                                                                                        disabled={submitting}
                                                                                        title="Cancel Approved Leave Request"
                                                                                    >
                                                                                        <IconifyIcon icon="solar:forbidden-circle-broken" />
                                                                                    </AppButton>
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
                                        <Col md={2}>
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
                                                <Form.Label className="small">Location</Form.Label>
                                                <Form.Select
                                                    value={selectedLocation}
                                                    onChange={(e) => setSelectedLocation(e.target.value)}
                                                >
                                                    <option value="">All Locations</option>
                                                    {uniqueLocations.map(location => (
                                                        <option key={location} value={location}>
                                                            {location}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                            </Form.Group>
                                        </Col>
                                        <Col md={2}>
                                            <Form.Group>
                                                <Form.Label className="small">My Approval Status</Form.Label>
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
                                                <Form.Label className="small">Final Status</Form.Label>
                                                <Form.Select
                                                    value={selectedFinalStatus}
                                                    onChange={(e) => setSelectedFinalStatus(e.target.value)}
                                                >
                                                    <option value="">All Final Status</option>
                                                    {statusOptions
                                                        .filter(option => option.value !== "bypassed")
                                                        .map(option => (
                                                            <option key={option.value} value={option.value}>
                                                                {option.label}
                                                            </option>
                                                        ))}
                                                </Form.Select>
                                            </Form.Group>
                                        </Col>
                                        <Col md={2}>
                                            <Form.Group>
                                                <Form.Label className="small">Start Date</Form.Label>
                                                <UniversalDatePicker
                                                    type="date"
                                                    value={startDate}
                                                    onChange={(e) => setStartDate(e.target.value)}
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={2}>
                                            <Form.Group>
                                                <Form.Label className="small">End Date</Form.Label>
                                                <UniversalDatePicker
                                                    type="date"
                                                    value={endDate}
                                                    min={startDate}
                                                    onChange={(e) => setEndDate(e.target.value)}
                                                    disabled={!startDate}
                                                />
                                            </Form.Group>
                                        </Col>

                                        <Col md={12} className="d-flex align-items-end justify-content-end">
                                            <AppButton
                                                variant="outline-secondary"
                                                onClick={clearFilters}
                                            >
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear All Filters
                                            </AppButton>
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
                                    {(searchTerm || selectedStatus || startDate || endDate || selectedLocation || selectedFinalStatus || recentlyFailedIds.size > 0) && ( // ADD recentlyFailedIds.size > 0
                                        <div className="mt-3">
                                            <div className="d-flex justify-content-between align-items-center">
                                                <small className="text-muted">
                                                    Showing {filteredApprovals.length} of {allApprovals.length} approvals
                                                    {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                                    {selectedStatus && <span className="ms-1">• My Approval Status: {statusOptions.find(s => s.value === selectedStatus)?.label}</span>}
                                                    {selectedFinalStatus && <span className="ms-1">• Final Status: {statusOptions.find(s => s.value === selectedFinalStatus)?.label}</span>}
                                                    {startDate && <span className="ms-1">• From: {new Date(startDate).toLocaleDateString()}</span>}
                                                    {endDate && <span className="ms-1">• To: {new Date(endDate).toLocaleDateString()}</span>}
                                                    {selectedLocation && <span className="ms-1">• Location: {selectedLocation}</span>}
                                                </small>
                                            </div>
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

                                {/* Add this section after CardHeader and before CardBody */}
                                {!singleViewMode && selectedApprovals.size > 0 && (
                                    <div className="border-bottom bg-light p-3">
                                        <div className="d-flex justify-content-between align-items-center">
                                            <div>
                                                <IconifyIcon icon="solar:checklist-broken" className="me-2" />
                                                <strong>{selectedApprovals.size}</strong> approval{selectedApprovals.size > 1 ? 's' : ''} selected
                                            </div>
                                            <div className="d-flex gap-2">
                                                <AppButton
                                                    variant="outline-secondary"
                                                    size="sm"
                                                    onClick={() => setSelectedApprovals(new Set())}
                                                >
                                                    Clear Selection
                                                </AppButton>
                                                {uiPermissions.canApprove && (
                                                    <AppButton
                                                        variant="success"
                                                        size="sm"
                                                        onClick={() => handleShowBulkActionModal('approve')}
                                                    >
                                                        <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                                        Bulk Approve
                                                    </AppButton>
                                                )}
                                                {uiPermissions.canReject && (
                                                    <AppButton
                                                        variant="danger"
                                                        size="sm"
                                                        onClick={() => handleShowBulkActionModal('reject')}
                                                    >
                                                        <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                                                        Bulk Reject
                                                    </AppButton>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}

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
                                                        {!singleViewMode && (
                                                            <th style={{ width: '50px' }}>
                                                                <Form.Check
                                                                    type="checkbox"
                                                                    checked={
                                                                        currentApprovals.filter(a => a.leave_request_details?.status !== 'Cancelled').length > 0 &&
                                                                        currentApprovals
                                                                            .filter(a => a.leave_request_details?.status !== 'Cancelled')
                                                                            .every(a => selectedApprovals.has(a.id))
                                                                    }
                                                                    onChange={handleSelectAll}
                                                                    disabled={currentApprovals.filter(a => a.leave_request_details?.status !== 'Cancelled').length === 0}
                                                                />
                                                            </th>
                                                        )}
                                                        <th>#</th>
                                                        <th>Employee</th>
                                                        <th>Leave Details</th>
                                                        <th>Duration</th>
                                                        <th>Layer</th>
                                                        <th>My Approval Status</th>
                                                        <th>Final Status</th>
                                                        <th style={{ width: '180px' }}>Actions</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {currentApprovals.map((approval, idx) => (
                                                        <tr key={approval.id}>
                                                            {!singleViewMode && (
                                                                <td>
                                                                    {approval.leave_request_details?.status !== 'Cancelled' && (
                                                                        <Form.Check
                                                                            type="checkbox"
                                                                            checked={selectedApprovals.has(approval.id)}
                                                                            onChange={() => handleSelectApproval(approval.id)}
                                                                        />
                                                                    )}
                                                                </td>
                                                            )}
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
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div className="small">
                                                                    <div>
                                                                        {formatDate(approval.leave_request_details?.start_date)}
                                                                    </div>
                                                                    <div className="text-muted">
                                                                        to {formatDate(approval.leave_request_details?.end_date)}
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

                                                                    <AppButton
                                                                        variant="soft-info"
                                                                        onClick={() => handleShowDetails(approval)}
                                                                        title="View Details"
                                                                    >
                                                                        <IconifyIcon icon="solar:eye-broken" />
                                                                    </AppButton>
                                                                    {uiPermissions.canApprove && approval.status == 'Pending' && (
                                                                        <AppButton
                                                                            variant="soft-warning"
                                                                            onClick={() => handleShowEditModal(approval)}
                                                                            disabled={submitting}
                                                                            title="Edit Leave Request"
                                                                        >
                                                                            <IconifyIcon icon="solar:pen-broken" />
                                                                        </AppButton>
                                                                    )}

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
                                                                                    <AppButton
                                                                                        variant={approval.status === 'Rejected' ? 'success' : 'soft-success'}
                                                                                        onClick={() => handleShowApprovalModal('approve', approval)}
                                                                                        disabled={submitting}
                                                                                        title={approval.can_override && approval.status === 'Rejected'
                                                                                            ? "Override and Approve Request"
                                                                                            : "Approve Request"}
                                                                                    >
                                                                                        <IconifyIcon icon="solar:check-circle-broken" />
                                                                                    </AppButton>
                                                                                )
                                                                            )}

                                                                            {/* Reject Button Logic */}
                                                                            {uiPermissions.canReject && (
                                                                                // Show reject button if:
                                                                                // 1. Status is Pending, OR  
                                                                                // 2. User can override (highest layer) and status is Approved
                                                                                (approval.status === 'Pending' ||
                                                                                    (approval.can_override && approval.status === 'Approved')) && (
                                                                                    <AppButton
                                                                                        variant={approval.status === 'Approved' ? 'danger' : 'soft-danger'}
                                                                                        onClick={() => handleShowApprovalModal('reject', approval)}
                                                                                        disabled={submitting}
                                                                                        title={approval.can_override && approval.status === 'Approved'
                                                                                            ? "Override and Reject Request"
                                                                                            : "Reject Request"}
                                                                                    >
                                                                                        <IconifyIcon icon="solar:close-circle-broken" />
                                                                                    </AppButton>
                                                                                )
                                                                            )}

                                                                            {/* Cancel Button Logic - Only for highest layer when request is approved */}
                                                                            {approval.can_override &&
                                                                                approval.leave_request_details?.status === 'Approved' && (
                                                                                    <AppButton
                                                                                        variant="warning"
                                                                                        onClick={() => handleShowCancelModal(approval)}
                                                                                        disabled={submitting}
                                                                                        title="Cancel Approved Leave Request"
                                                                                    >
                                                                                        <IconifyIcon icon="solar:forbidden-circle-broken" />
                                                                                    </AppButton>
                                                                                )}

                                                                            <AppButton
                                                                                variant="soft-primary"
                                                                                onClick={() => handleDownloadIndividualPDF(approval.leave_request_details)}
                                                                                disabled={downloadingPDF}
                                                                                title="Download PDF"
                                                                            >
                                                                                <IconifyIcon icon="solar:download-minimalistic-broken" />
                                                                            </AppButton>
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
                                        <div><strong>Employee:</strong> {selectedApproval.leave_request_details?.employee_name} (Employee ID: {selectedApproval.leave_request_details?.employee_id})</div>
                                        <div><strong>Designation:</strong> {selectedApproval.leave_request_details?.employee_designation}</div>
                                        <div><strong>Leave Type:</strong> {selectedApproval.leave_request_details?.leave_type}</div>
                                        <div><strong>Duration:</strong> {selectedApproval.leave_request_details?.days} days</div>
                                        <div><strong>Period:</strong> {formatDate(selectedApproval.leave_request_details?.start_date)} to {formatDate(selectedApproval.leave_request_details?.end_date)}</div>
                                        <div><strong>Current Status:</strong>
                                            <Badge bg={getStatusBadge(selectedApproval.leave_request_details?.status)} className="ms-2">
                                                {selectedApproval.leave_request_details?.status}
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

                                {/* Leave History Section */}
                                {detailedApprovalData && detailedApprovalData.leave_history && (
                                    <LeaveHistorySection
                                        leaveHistory={detailedApprovalData.leave_history}
                                        showLeaveHistory={showLeaveHistory}
                                        toggleSection={toggleLeaveHistorySection}
                                    />
                                )}

                                {/* All Layer Status Section */}
                                {detailedApprovalData && (
                                    <AllLayerStatusSection
                                        approvalData={detailedApprovalData}
                                        showStatus={showAllLayerStatus}
                                        toggleStatus={toggleAllLayerStatus}
                                    />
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
                        </AppButton>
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

                                <div className="mb-3">
                                    <h6>Leave Request Details</h6>
                                    <div className="bg-light p-3 rounded">
                                        <div><strong>Employee:</strong> {selectedApproval.leave_request_details?.employee_name} (Employee ID: {selectedApproval.leave_request_details?.employee_id})</div>
                                        <div><strong>Designation:</strong> {selectedApproval.leave_request_details?.employee_designation}</div>
                                        <div><strong>Leave Type:</strong> {selectedApproval.leave_request_details?.leave_type}</div>
                                        <div><strong>Duration:</strong> {selectedApproval.leave_request_details?.days} days</div>
                                        <div><strong>Period:</strong> {formatDate(selectedApproval.leave_request_details?.start_date)} to {formatDate(selectedApproval.leave_request_details?.end_date)}</div>
                                        <div><strong>Current Status:</strong>
                                            <Badge bg={getStatusBadge(selectedApproval.leave_request_details?.status)} className="ms-2">
                                                {selectedApproval.leave_request_details?.status}
                                            </Badge>
                                        </div>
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

                                {/* Leave History Section */}
                                {detailedApprovalData && detailedApprovalData.leave_history && (
                                    <LeaveHistorySection
                                        leaveHistory={detailedApprovalData.leave_history}
                                        showLeaveHistory={showLeaveHistory}
                                        toggleSection={toggleLeaveHistorySection}
                                    />
                                )}

                                {/* All Layer Status Section */}
                                {detailedApprovalData && (
                                    <AllLayerStatusSection
                                        approvalData={detailedApprovalData}
                                        showStatus={showAllLayerStatus}
                                        toggleStatus={toggleAllLayerStatus}
                                    />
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
                                                {formatDate(pendingOverrideAction.approval.leave_request_details?.start_date)}
                                                {' to '}
                                                {formatDate(pendingOverrideAction.approval.leave_request_details?.end_date)}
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

                                {/* Leave History Section */}
                                {detailedApprovalData && detailedApprovalData.leave_history && (
                                    <LeaveHistorySection
                                        leaveHistory={detailedApprovalData.leave_history}
                                        showLeaveHistory={showLeaveHistory}
                                        toggleSection={toggleLeaveHistorySection}
                                    />
                                )}

                                {/* All Layer Status Section */}
                                {detailedApprovalData && (
                                    <AllLayerStatusSection
                                        approvalData={detailedApprovalData}
                                        showStatus={showAllLayerStatus}
                                        toggleStatus={toggleAllLayerStatus}
                                    />
                                )}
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
                                        <div><strong>Employee:</strong> {selectedApproval.leave_request_details?.employee_name} (Employee ID: {selectedApproval.leave_request_details?.employee_id})</div>
                                        <div><strong>Designation:</strong> {selectedApproval.leave_request_details?.employee_designation}</div>
                                        <div><strong>Leave Type:</strong> {selectedApproval.leave_request_details?.leave_type}</div>
                                        <div><strong>Duration:</strong> {selectedApproval.leave_request_details?.days} days</div>
                                        <div><strong>Period:</strong> {formatDate(selectedApproval.leave_request_details?.start_date)} to {formatDate(selectedApproval.leave_request_details?.end_date)}</div>
                                        <div><strong>Current Status:</strong>
                                            <Badge bg={getStatusBadge(selectedApproval.leave_request_details?.status)} className="ms-2">
                                                {selectedApproval.leave_request_details?.status}
                                            </Badge>
                                        </div>
                                        <div><strong>Reason:</strong> {selectedApproval.leave_request_details?.reason} </div>
                                    </div>
                                </div>

                                {/* Leave History Section */}
                                {detailedApprovalData && detailedApprovalData.leave_history && (
                                    <LeaveHistorySection
                                        leaveHistory={detailedApprovalData.leave_history}
                                        showLeaveHistory={showLeaveHistory}
                                        toggleSection={toggleLeaveHistorySection}
                                    />
                                )}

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

                        {/* Leave History Section */}
                        {detailedApprovalData && detailedApprovalData.leave_history && (
                            <LeaveHistorySection
                                leaveHistory={detailedApprovalData.leave_history}
                                showLeaveHistory={showLeaveHistory}
                                toggleSection={toggleLeaveHistorySection}
                            />
                        )}

                        {/* All Layer Status Section */}
                        {detailedApprovalData && (
                            <AllLayerStatusSection
                                approvalData={detailedApprovalData}
                                showStatus={showAllLayerStatus}
                                toggleStatus={toggleAllLayerStatus}
                            />
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={handleCloseCancelModal} disabled={submitting}>
                            Cancel
                        </AppButton>
                        <AppButton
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
                        </AppButton>
                    </Modal.Footer>
                </Modal>
                {/* Bulk Action Modal */}
                <Modal show={showBulkActionModal} onHide={handleCloseBulkActionModal} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon
                                icon={bulkAction === 'approve' ? 'solar:check-circle-broken' : 'solar:close-circle-broken'}
                                className="me-2"
                            />
                            Bulk {bulkAction === 'approve' ? 'Approve' : 'Reject'} Leave Requests
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {modalError && (
                            <Alert variant="danger" onClose={() => setModalError('')} dismissible className="mb-3">
                                <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                {modalError}
                            </Alert>
                        )}

                        <Alert variant="info" className="mb-3">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            You are about to {bulkAction} <strong>{selectedApprovals.size}</strong> leave request{selectedApprovals.size > 1 ? 's' : ''}
                        </Alert>

                        <div className="mb-3">
                            <h6 className="mb-3">Selected Leave Requests:</h6>
                            <div className="table-responsive" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                <Table striped bordered size="sm">
                                    <thead className="sticky-top bg-light">
                                        <tr>
                                            <th>#</th>
                                            <th>Employee</th>
                                            <th>Leave Type</th>
                                            <th>Duration</th>
                                            <th>Days</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {getSelectedApprovalDetails().map((approval, idx) => (
                                            <tr key={approval.id}>
                                                <td>{idx + 1}</td>
                                                <td>
                                                    <div>{approval.leave_request_details?.employee_name}</div>
                                                    <small className="text-muted">
                                                        {approval.leave_request_details?.employee_id}
                                                    </small>
                                                </td>
                                                <td>{approval.leave_request_details?.leave_type}</td>
                                                <td>
                                                    <small>
                                                        {formatDate(approval.leave_request_details?.start_date)} to{' '}
                                                        {formatDate(approval.leave_request_details?.end_date)}
                                                    </small>
                                                </td>
                                                <td>
                                                    <Badge bg="secondary">
                                                        {approval.leave_request_details?.days} days
                                                    </Badge>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            </div>
                        </div>

                        <Form.Group className="mb-3">
                            <Form.Label>
                                {bulkAction === 'approve' ? 'Comments' : 'Rejection Reason'}
                                {bulkAction === 'reject' && <span className="text-danger">*</span>}
                            </Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={4}
                                value={bulkComments}
                                onChange={(e) => setBulkComments(e.target.value)}
                                placeholder={
                                    bulkAction === 'approve'
                                        ? 'Enter any comments for bulk approval...'
                                        : 'Please provide a reason for bulk rejection...'
                                }
                                disabled={submitting}
                            />
                        </Form.Group>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={handleCloseBulkActionModal} disabled={submitting}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant={bulkAction === 'approve' ? 'success' : 'danger'}
                            onClick={handleSubmitBulkAction}
                            disabled={submitting || (bulkAction === 'reject' && !bulkComments.trim())}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Processing...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon
                                        icon={bulkAction === 'approve' ? 'solar:check-circle-broken' : 'solar:close-circle-broken'}
                                        className="me-1"
                                    />
                                    {bulkAction === 'approve' ? 'Approve All' : 'Reject All'}
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Bulk Action Results Modal */}
                <Modal show={showBulkResultsModal} onHide={handleCloseBulkResultsModal} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:clipboard-check-broken" className="me-2" />
                            Bulk Action Results
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Alert variant="info" className="mb-3">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            Processed {bulkActionResults.length} leave request{bulkActionResults.length > 1 ? 's' : ''}
                        </Alert>

                        <div className="table-responsive" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                            <Table striped bordered size="sm">
                                <thead className="sticky-top bg-light">
                                    <tr>
                                        <th>#</th>
                                        <th>Employee</th>
                                        <th>Employee ID</th>
                                        <th>Leave Period</th>
                                        <th>Status</th>
                                        <th>Message</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {bulkActionResults.map((result, idx) => {
                                        const [response, statusCode] = result;
                                        const isSuccess = statusCode === 200;

                                        // Extract employee details from response
                                        const employeeName = isSuccess
                                            ? response.employee_name
                                            : response.leave_request_data?.employee_name;

                                        const employeeId = isSuccess
                                            ? response.employee_id
                                            : response.leave_request_data?.employee_id;

                                        const startDate = isSuccess
                                            ? response.start_date
                                            : response.leave_request_data?.start_date;

                                        const endDate = isSuccess
                                            ? response.end_date
                                            : response.leave_request_data?.end_date;

                                        return (
                                            <tr key={idx}>
                                                <td>{idx + 1}</td>
                                                <td>
                                                    <div className="fw-medium">{employeeName || 'N/A'}</div>
                                                </td>
                                                <td>
                                                    <small className="text-muted">{employeeId || 'N/A'}</small>
                                                </td>
                                                <td>
                                                    <small>
                                                        {startDate ? formatDate(startDate) : 'N/A'}
                                                        {' to '}
                                                        {endDate ? formatDate(endDate) : 'N/A'}
                                                    </small>
                                                </td>
                                                <td>
                                                    <Badge bg={isSuccess ? 'success' : 'danger'}>
                                                        {isSuccess ? 'Success' : 'Failed'}
                                                    </Badge>
                                                </td>
                                                <td>
                                                    {isSuccess ? (
                                                        <div>
                                                            <div className="text-success mb-1">
                                                                <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                                                <strong>{response.message || ''}</strong>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div className="text-danger">
                                                            <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                                                            {response.error || 'Processing failed'}
                                                        </div>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </Table>
                        </div>

                        <div className="mt-3 p-3 bg-light rounded">
                            <Row>
                                <Col md={6}>
                                    <div className="d-flex align-items-center mb-2">
                                        <div className="me-3">
                                            <Badge bg="success" style={{ fontSize: '16px', padding: '8px 12px' }}>
                                                {bulkActionResults.filter(r => r[1] === 200).length}
                                            </Badge>
                                        </div>
                                        <div>
                                            <div className="fw-medium">Successful</div>
                                            <small className="text-muted">Requests processed successfully</small>
                                        </div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="d-flex align-items-center mb-2">
                                        <div className="me-3">
                                            <Badge bg="danger" style={{ fontSize: '16px', padding: '8px 12px' }}>
                                                {bulkActionResults.filter(r => r[1] !== 200).length}
                                            </Badge>
                                        </div>
                                        <div>
                                            <div className="fw-medium">Failed</div>
                                            <small className="text-muted">Requests that could not be processed</small>
                                        </div>
                                    </div>
                                </Col>
                            </Row>
                        </div>

                        {bulkActionResults.filter(r => r[1] !== 200).length > 0 && (
                            <Alert variant="warning" className="mt-3 mb-0">
                                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                <small>
                                    Some requests could not be processed. This may be due to workflow restrictions,
                                    previous approvals/rejections, or permission issues. Please review the error messages above.
                                </small>
                            </Alert>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="primary" onClick={handleCloseBulkResultsModal}>
                            <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                            Close
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Edit Leave Request Modal */}
                <Modal show={showEditModal} onHide={handleCloseEditModal} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-broken" className="me-2 text-warning" />
                            Edit Leave Request
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {modalError && (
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
                                <Alert variant="info" className="mb-3">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    <strong>Note:</strong> You are editing the leave dates for this request. The employee will be notified of any changes.
                                </Alert>

                                <div className="mb-3">
                                    <h6>Current Leave Request Details</h6>
                                    <div className="bg-light p-3 rounded">
                                        <div><strong>Employee:</strong> {selectedApproval.leave_request_details?.employee_name} (Employee ID: {selectedApproval.leave_request_details?.employee_id})</div>
                                        <div><strong>Designation:</strong> {selectedApproval.leave_request_details?.employee_designation}</div>
                                        <div><strong>Leave Type:</strong> {selectedApproval.leave_request_details?.leave_type}</div>
                                        <div><strong>Current Duration:</strong> {selectedApproval.leave_request_details?.days} days</div>
                                        <div><strong>Current Period:</strong> {formatDate(selectedApproval.leave_request_details?.start_date)} to {formatDate(selectedApproval.leave_request_details?.end_date)}</div>
                                        <div><strong>Status:</strong>
                                            <Badge bg={getStatusBadge(selectedApproval.leave_request_details?.status)} className="ms-2">
                                                {selectedApproval.leave_request_details?.status}
                                            </Badge>
                                        </div>
                                        <div><strong>Reason:</strong> {selectedApproval.leave_request_details?.reason}</div>
                                    </div>
                                </div>

                                {/* Document Section */}
                                {selectedApproval.leave_request_details?.documents &&
                                    selectedApproval.leave_request_details.documents.length > 0 && (
                                        <DocumentViewer documents={selectedApproval.leave_request_details.documents} />
                                    )}

                                <div className="mb-3">
                                    <h6>Edit Leave Dates</h6>
                                    <Row className="g-3">
                                        <Col md={6}>
                                            <Form.Group>
                                                <Form.Label>
                                                    Start Date <span className="text-danger">*</span>
                                                </Form.Label>
                                                <UniversalDatePicker
                                                    type="date"
                                                    value={editLeaveData.startDate}
                                                    onChange={(e) => setEditLeaveData(prev => ({
                                                        ...prev,
                                                        startDate: e.target.value
                                                    }))}
                                                    disabled={submitting}
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group>
                                                <Form.Label>
                                                    End Date <span className="text-danger">*</span>
                                                </Form.Label>
                                                <UniversalDatePicker
                                                    type="date"
                                                    value={editLeaveData.endDate}
                                                    min={editLeaveData.startDate}
                                                    onChange={(e) => setEditLeaveData(prev => ({
                                                        ...prev,
                                                        endDate: e.target.value
                                                    }))}
                                                    disabled={submitting}
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>
                                </div>

                                {/* Leave History Section */}
                                {detailedApprovalData && detailedApprovalData.leave_history && (
                                    <LeaveHistorySection
                                        leaveHistory={detailedApprovalData.leave_history}
                                        showLeaveHistory={showLeaveHistory}
                                        toggleSection={toggleLeaveHistorySection}
                                    />
                                )}

                                {/* All Layer Status Section */}
                                {detailedApprovalData && (
                                    <AllLayerStatusSection
                                        approvalData={detailedApprovalData}
                                        showStatus={showAllLayerStatus}
                                        toggleStatus={toggleAllLayerStatus}
                                    />
                                )}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={handleCloseEditModal} disabled={submitting}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="warning"
                            onClick={handleSubmitEdit}
                            disabled={submitting || !editLeaveData.startDate || !editLeaveData.endDate}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:pen-broken" className="me-1" />
                                    Update Leave Request
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>
                {/* Permission Denied Modal */}
                <Modal show={showPermissionDeniedModal} onHide={() => setShowPermissionDeniedModal(false)} centered>
                    <Modal.Body className="text-center py-5">
                        <div className="mb-4">
                            <div
                                className="rounded-circle bg-danger bg-opacity-10 d-inline-flex align-items-center justify-content-center"
                                style={{ width: '80px', height: '80px' }}
                            >
                                <IconifyIcon
                                    icon="solar:forbidden-circle-broken"
                                    className="text-danger"
                                    style={{ fontSize: '40px' }}
                                />
                            </div>
                        </div>
                        <h4 className="text-danger mb-3">Permission Denied</h4>
                        <p className="text-muted mb-4">
                            You cannot edit this request now.
                        </p>
                        <AppButton
                            variant="secondary"
                            onClick={() => setShowPermissionDeniedModal(false)}
                            className="px-4"
                        >
                            <IconifyIcon icon="solar:close-circle-broken" className="me-2" />
                            Close
                        </AppButton>
                    </Modal.Body>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default LeaveApprovalsPage;