'use client';

import PageTitle from '@/components/ui/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card, CardBody, CardFooter, CardHeader, Col, Row, Form, InputGroup, Alert, Badge, Table, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ApprovalRejectModal from './components/ApprovalRejectModal';
import EditModal from './components/EditModal';
import OverrideModal from './components/OverrideModal';
import DetailsModal from './components/DetailsModal';
import {
    fetchAllLoanApprovalsAPI,
    fetchIndividualLoanApprovalAPI,
    checkCanApproveRejectAPI,
    checkCanUpdateAPI,
    checkCanOverrideAPI,
    approveLoanAPI,
    rejectLoanAPI,
    updateLoanInSignatoryAPI,
    overrideLoanAPI
} from './api';

/**
 * LoanApproval Component
 * Manages loan approval workflow
 * Features: Approve/Reject, Edit, Override, View Details
 */
const LoanApprovalPage = () => {
    // ============================================================
    // ROUTER & SEARCH PARAMS
    // ============================================================
    const router = useRouter();
    const searchParams = useSearchParams();

    // ============================================================
    // PERMISSION MANAGEMENT
    // ============================================================
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('loan-approval', ['view', 'approve', 'reject', 'update', 'override']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canApprove: hasPermission('approve'),
        canReject: hasPermission('reject'),
        canUpdate: hasPermission('update'),
        canOverride: hasPermission('override'),
        canManage: hasAnyPermission(['approve', 'reject', 'update', 'override']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['approve', 'reject', 'update', 'override']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // ============================================================
    // STATE MANAGEMENT
    // ============================================================

    // Single View States
    const [singleViewMode, setSingleViewMode] = useState(false);
    const [singleApprovalId, setSingleApprovalId] = useState(null);
    const [singleApprovalData, setSingleApprovalData] = useState(null);
    const [approvalNotFound, setApprovalNotFound] = useState(false);

    // Approval Permissions State
    const [approvalPermissions, setApprovalPermissions] = useState({});

    // Data States
    const [allApprovals, setAllApprovals] = useState([]);
    const [filteredApprovals, setFilteredApprovals] = useState([]);

    // Loading States
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Filter States
    const [selectedStatus, setSelectedStatus] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal States
    const [showApprovalModal, setShowApprovalModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showOverrideModal, setShowOverrideModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [selectedApproval, setSelectedApproval] = useState(null);
    const [approvalAction, setApprovalAction] = useState('');
    const [overrideAction, setOverrideAction] = useState('');
    const [comments, setComments] = useState('');

    // Form States
    const [editFormData, setEditFormData] = useState({});

    // Alert States
    const [alert, setAlert] = useState({
 show: false,
message: '',
type: '' 
});
    const [modalError, setModalError] = useState('');

    // Status Options
    const statusOptions = [
        {
 value: '',
label: 'All Status' 
},
        {
 value: 'Pending',
label: 'Pending' 
},
        {
 value: 'Approved',
label: 'Approved' 
},
        {
 value: 'Rejected',
label: 'Rejected' 
}
    ];

    // ============================================================
    // HELPER FUNCTIONS
    // ============================================================

    /**
     * Display alert with auto-dismiss
     */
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

    /**
     * Format currency amount
     */
    const formatCurrency = (amount) => {
        if (!amount) return '0.00';
        return new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

    /**
     * Get status badge variant
     */
    const getStatusBadge = (status) => {
        const statusMap = {
            'Pending': 'warning',
            'Approved': 'success',
            'Rejected': 'danger',
            'PENDING': 'warning',
            'APPROVED': 'success',
            'REJECTED': 'danger',
        };
        return statusMap[status] || 'secondary';
    };

    // ============================================================
    // API FUNCTIONS
    // ============================================================

    /**
     * Check approval permissions for a specific loan
     */
    const checkApprovalPermissions = useCallback(async (approval) => {
        try {
            const loanId = approval.loan;

            const [canApproveReject, canUpdate, canOverride] = await Promise.all([
                checkCanApproveRejectAPI(loanId).then(r => r.json()).catch(() => ({})),
                checkCanUpdateAPI(loanId).then(r => r.json()).catch(() => ({})),
                checkCanOverrideAPI().then(r => r.json()).catch(() => ({}))
            ]);

            return {
                canApproveReject: canApproveReject.success === 'true',
                canUpdate: canUpdate.success === 'true',
                canOverride: canOverride.can_override === 'true'
            };
        } catch (error) {
            console.error('Error checking permissions:', error);
            return {
 canApproveReject: false,
canUpdate: false,
canOverride: false 
};
        }
    }, []);


    /**
     * Load approval permissions for all approvals
     */
    const loadApprovalPermissions = useCallback(async (approvals) => {
        const permissionsMap = {};
        await Promise.all(
            approvals.map(async (approval) => {
                permissionsMap[approval.id] = await checkApprovalPermissions(approval);
            })
        );
        setApprovalPermissions(permissionsMap);
    }, [checkApprovalPermissions]);

    /**
     * Fetch all loan approvals
     */
    const fetchAllApprovals = useCallback(async () => {
        try {
            const response = await fetchAllLoanApprovalsAPI();
            if (response.ok) {
                const data = await response.json();
                console.log(data);
                setAllApprovals(
                    Array.isArray(data) ? data.map(
                        approval => ({
 ...approval, 
                            status_display: 
                                approval.status_display?.charAt(0).toUpperCase() +  
                                approval.status_display?.slice(1).toLowerCase() 
                            }
                        )
                    ) : []
                );
                if (data && Array.isArray(data)) {
                    await loadApprovalPermissions(data);
                }
            } else {
                throw new Error('Failed to fetch approvals');
            }
        } catch (error) {
            console.error('Error fetching approvals:', error);
            showAlert('Failed to load loan approvals', 'danger');
            setAllApprovals([]);
        }
    }, [showAlert, loadApprovalPermissions]);

    /**
     * Fetch individual loan approval
     */
    const fetchIndividualApproval = useCallback(async (id) => {
        try {
            const response = await fetchIndividualLoanApprovalAPI(id);
            if (response.ok) {
                const data = await response.json();
                // API returns array with single element
                return Array.isArray(data) && data.length > 0 ? data[0] : null;
            } else {
                throw new Error('Failed to fetch approval details');
            }
        } catch (error) {
            console.error('Error fetching approval details:', error);
            return null;
        }
    }, []);

    // ============================================================
    // FILTER AND SEARCH
    // ============================================================

    useEffect(() => {
        let filtered = [...allApprovals];

        // Status filter
        if (selectedStatus) {
            filtered = filtered.filter(approval =>
                approval.status === selectedStatus ||
                approval.status_display === selectedStatus
            );
        }

        // Search filter
        if (searchTerm) {
            const search = searchTerm.toLowerCase();
            filtered = filtered.filter(approval =>
                approval.loan_details?.employee_full_name?.toLowerCase().includes(search) ||
                approval.loan_details?.employee_id?.toLowerCase().includes(search) ||
                approval.company_name?.toLowerCase().includes(search)
            );
        }

        setFilteredApprovals(filtered);
        setCurrentPage(1);
    }, [allApprovals, selectedStatus, searchTerm]);

    // ============================================================
    // INITIAL DATA LOAD
    // ============================================================

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            const loadData = async () => {
                setLoading(true);
                await fetchAllApprovals();
                setLoading(false);
            };
            loadData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchAllApprovals]);

    // ============================================================
    // SINGLE VIEW MODE HANDLING
    // ============================================================

    useEffect(() => {
        const approvalId = searchParams.get('id');
        if (approvalId) {
            setSingleViewMode(true);
            setSingleApprovalId(approvalId);

            const approval = allApprovals.find(a => a.id.toString() === approvalId);
            if (approval) {
                setSingleApprovalData(approval);
                setApprovalNotFound(false);
                // Load permissions for this approval
                if (!approvalPermissions[approval.id]) {
                    checkApprovalPermissions(approval).then(perms => {
                        setApprovalPermissions(prev => ({
 ...prev,
[approval.id]: perms 
}));
                    });
                }
            } else if (allApprovals.length > 0) {
                setApprovalNotFound(true);
            } else {
                const loadSingleApproval = async () => {
                    const data = await fetchIndividualApproval(approvalId);
                    if (data) {
                        setSingleApprovalData(data);
                        setApprovalNotFound(false);
                        // Load permissions for this approval
                        const perms = await checkApprovalPermissions(data);
                        setApprovalPermissions(prev => ({
 ...prev,
[data.id]: perms 
}));
                    } else {
                        setApprovalNotFound(true);
                    }
                };
                loadSingleApproval();
            }
        } else {
            setSingleViewMode(false);
            setSingleApprovalId(null);
            setSingleApprovalData(null);
            setApprovalNotFound(false);
        }
    }, [searchParams, allApprovals, fetchIndividualApproval, checkApprovalPermissions, approvalPermissions]);

    // ============================================================
    // PAGINATION
    // ============================================================

    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentApprovals = filteredApprovals.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(filteredApprovals.length / itemsPerPage);

    // ============================================================
    // MODAL HANDLERS
    // ============================================================

    /**
     * Show details modal
     */
    const handleViewDetails = async (approval) => {
        setSelectedApproval(approval);
        setShowDetailsModal(true);
    };

    /**
     * Show edit modal
     */
    const handleEditAction = async (approval) => {
        setSelectedApproval(approval);
        setEditFormData({
            loan_amount: approval.loan_details?.loan_amount || '',
            loan_date: approval.loan_details?.loan_date || '',
            remarks: approval.loan_details?.remarks || ''
        });
        setModalError('');
        setShowEditModal(true);
    };

    /**
     * Show approval/rejection modal
     */
    const handleApprovalAction = async (approval, action) => {
        setSelectedApproval(approval);
        setApprovalAction(action);
        setComments('');
        setModalError('');
        setShowApprovalModal(true);
    };

    /**
     * Show override modal
     */
    const handleOverrideAction = async (approval, action = null) => {
        setSelectedApproval(approval);
        if (action) {
            setOverrideAction(action);
        } else {
            const currentStatus = (approval.loan_details?.final_status || approval.status || '').toUpperCase();
            setOverrideAction(currentStatus === 'APPROVED' ? 'reject' : 'approve');
        }
        setComments('');
        setModalError('');
        setShowOverrideModal(true);
    };

    // ============================================================
    // SUBMIT HANDLERS
    // ============================================================

    /**
     * Submit approval or rejection
     */
    const handleSubmitApproval = async () => {
        if (!selectedApproval) return;

        // Validation
        if (approvalAction === 'reject' && !comments.trim()) {
            setModalError('Please provide a reason for rejection');
            return;
        }

        setSubmitting(true);
        setModalError('');

        try {
            const payload = { comments: comments || undefined };
            // Remove undefined values
            Object.keys(payload).forEach(key => payload[key] === undefined && delete payload[key]);

            const apiCall = approvalAction === 'approve' ? approveLoanAPI : rejectLoanAPI;
            const response = await apiCall(selectedApproval.id, payload); // Use approval ID

            if (response.ok) {
                showAlert(`Request ${approvalAction === 'approve' ? 'approved' : 'rejected'} successfully`, 'success');
                setShowApprovalModal(false);
                await fetchAllApprovals();

                // If in single view mode, refresh the data
                if (singleViewMode && singleApprovalId) {
                    const updatedApproval = allApprovals.find(a => a.id.toString() === singleApprovalId);
                    if (updatedApproval) {
                        setSingleApprovalData(updatedApproval);
                    }
                }
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error || errorData.detail || `Failed to ${approvalAction} request`);
            }
        } catch (error) {
            console.error(`Error ${approvalAction}ing request:`, error);
            setModalError(error.message);
        } finally {
            setSubmitting(false);
        }
    };

    const handleSubmitEdit = async () => {
        if (!selectedApproval) return;

        setSubmitting(true);
        setModalError('');

        try {
            const response = await updateLoanInSignatoryAPI(selectedApproval.loan, editFormData); // Use loan ID

            if (response.ok) {
                showAlert('Loan updated successfully', 'success');
                setShowEditModal(false);
                await fetchAllApprovals();

                // If in single view mode, refresh the data
                if (singleViewMode && singleApprovalId) {
                    const updatedApproval = allApprovals.find(a => a.id.toString() === singleApprovalId);
                    if (updatedApproval) {
                        setSingleApprovalData(updatedApproval);
                    }
                }
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to update loan');
            }
        } catch (error) {
            console.error('Error updating loan:', error);
            setModalError(error.message);
        } finally {
            setSubmitting(false);
        }
    };

    const handleSubmitOverride = async () => {
        if (!selectedApproval) return;

        if (!comments.trim()) {
            setModalError('Please provide comments for override action');
            return;
        }

        setSubmitting(true);
        setModalError('');

        try {
            const payload = {
                status: overrideAction === 'approve' ? 'Approved' : 'Rejected',
                comments: comments
            };

            const response = await overrideLoanAPI(selectedApproval.id, payload); // Use approval ID

            if (response.ok) {
                showAlert(`Request ${overrideAction === 'approve' ? 'approved' : 'rejected'} successfully via override`, 'success');
                setShowOverrideModal(false);
                await fetchAllApprovals();

                // If in single view mode, refresh the data
                if (singleViewMode && singleApprovalId) {
                    const updatedApproval = allApprovals.find(a => a.id.toString() === singleApprovalId);
                    if (updatedApproval) {
                        setSingleApprovalData(updatedApproval);
                    }
                }
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error || `Failed to override request`);
            }
        } catch (error) {
            console.error('Error overriding request:', error);
            setModalError(error.message);
        } finally {
            setSubmitting(false);
        }
    };

    // ============================================================
    // LOADING STATES
    // ============================================================

    if (permissionsLoading || loading) {
        return (
            <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
                <Spinner animation="border" variant="primary" />
            </div>
        );
    }

    // ============================================================
    // SINGLE VIEW MODE RENDER
    // ============================================================

    if (singleViewMode) {
        if (approvalNotFound) {
            return (
                <PageAccessGuard featureName="loan-approval" requiredAction="view">
                    <div className="container-fluid">
                        <Alert variant="warning" className="text-center">
                            <h4>Approval Not Found</h4>
                            <p>The requested approval could not be found.</p>
                            <AppButton variant="primary" onClick={() => router.push('/loan/loan-approval')}>
                                Back to All Approvals
                            </AppButton>
                        </Alert>
                    </div>
                </PageAccessGuard>
            );
        }

        if (!singleApprovalData) {
            return (
                <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
                    <Spinner animation="border" variant="primary" />
                </div>
            );
        }

        return (
            <PageAccessGuard featureName="loan-approval" requiredAction="view">
                <div className="container-fluid">
                    <PageTitle
                        title="Loan Approval Details"
                        subName="Loan Management"
                    />

                    <Row className="mb-3">
                        <Col>
                            <AppButton variant="secondary" onClick={() => router.push('/loan/loan-approval')}>
                                <IconifyIcon icon="solar:arrow-left-line-duotone" className="me-2" />
                                Back to All Approvals
                            </AppButton>
                        </Col>
                    </Row>

                    {alert.show && (
                        <Alert variant={alert.type} dismissible onClose={() => setAlert({
 show: false,
message: '',
type: '' 
})}>
                            {alert.message}
                        </Alert>
                    )}

                    {/* Single View Content */}
                    <Card>
                        <CardBody>
                            {/* Employee Information */}
                            <Row className="mb-4">
                                <Col md={6}>
                                    <h5 className="mb-3">
                                        <IconifyIcon icon="solar:user-id-bold-duotone" className="me-2" />
                                        Employee Information
                                    </h5>
                                    <Table size="sm" bordered>
                                        <tbody>
                                            <tr>
                                                <td className="fw-bold bg-light" style={{ width: '40%' }}>Name</td>
                                                <td>{singleApprovalData.loan_details?.employee_full_name}</td>
                                            </tr>
                                            <tr>
                                                <td className="fw-bold bg-light">Employee ID</td>
                                                <td>{singleApprovalData.loan_details?.employee_id}</td>
                                            </tr>
                                            <tr>
                                                <td className="fw-bold bg-light">Company</td>
                                                <td>{singleApprovalData.company_name}</td>
                                            </tr>
                                        </tbody>
                                    </Table>
                                </Col>
                                <Col md={6}>
                                    <h5 className="mb-3">
                                        <IconifyIcon icon="solar:chart-2-bold-duotone" className="me-2" />
                                        Loan Information
                                    </h5>
                                    <Table size="sm" bordered>
                                        <tbody>
                                            <tr>
                                                <td className="fw-bold bg-light" style={{ width: '40%' }}>Loan Amount</td>
                                                <td className="text-success fw-bold">৳{formatCurrency(singleApprovalData.loan_details?.loan_amount)}</td>
                                            </tr>
                                            <tr>
                                                <td className="fw-bold bg-light">Loan Date</td>
                                                <td>{singleApprovalData.loan_details?.loan_date}</td>
                                            </tr>
                                            <tr>
                                                <td className="fw-bold bg-light">Total Paid</td>
                                                <td>৳{formatCurrency(singleApprovalData.loan_details?.total_paid)}</td>
                                            </tr>
                                            <tr>
                                                <td className="fw-bold bg-light">Remaining Balance</td>
                                                <td>৳{formatCurrency(singleApprovalData.loan_details?.remaining_balance)}</td>
                                            </tr>
                                            <tr>
                                                <td className="fw-bold bg-light">Status</td>
                                                <td>
                                                    <Badge bg={getStatusBadge(singleApprovalData.status)}>
                                                        {singleApprovalData.status}
                                                    </Badge>
                                                </td>
                                            </tr>
                                        </tbody>
                                    </Table>
                                </Col>
                            </Row>

                            {/* Remarks */}
                            {singleApprovalData.loan_details?.remarks && (
                                <Row className="mb-4">
                                    <Col>
                                        <Card className="border-info">
                                            <CardBody>
                                                <h6 className="text-primary">
                                                    <IconifyIcon icon="solar:notes-bold-duotone" className="me-2" />
                                                    Remarks
                                                </h6>
                                                <p className="mb-0">{singleApprovalData.loan_details.remarks}</p>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                </Row>
                            )}

                            {/* Approval Layers */}
                            {singleApprovalData.approvals && singleApprovalData.approvals.length > 0 && (
                                <Row className="mb-4">
                                    <Col>
                                        <h5 className="mb-3">
                                            <IconifyIcon icon="solar:layers-minimalistic-broken" className="me-2" />
                                            Approval Layers
                                        </h5>
                                        <Table bordered hover responsive>
                                            <thead className="bg-light">
                                                <tr>
                                                    <th>Layer</th>
                                                    <th>Type</th>
                                                    <th>Signatories</th>
                                                    <th>Status</th>
                                                    <th>Action By</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {singleApprovalData.approvals.map((layer, idx) => (
                                                    <tr key={idx}>
                                                        <td>
                                                            <Badge bg="primary">{layer.layer_name}</Badge>
                                                        </td>
                                                        <td>{layer.layer_type}</td>
                                                        <td>
                                                            <div className="d-flex flex-wrap gap-1">
                                                                {layer.all_signatories?.slice(0, 2).map((sig, sigIdx) => (
                                                                    <Badge key={sigIdx} bg="info" className="me-1">
                                                                        {sig.employee_name}
                                                                    </Badge>
                                                                ))}
                                                                {layer.all_signatories?.length > 2 && (
                                                                    <Badge bg="secondary">
                                                                        +{layer.all_signatories.length - 2} more
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                            <small className="text-muted">Total: {layer.total_signatories}</small>
                                                        </td>
                                                        <td>
                                                            <Badge bg={getStatusBadge(layer.layer_status)}>
                                                                {layer.layer_status}
                                                            </Badge>
                                                        </td>
                                                        <td>{layer.action_by?.employee_name || 'Pending'} ({layer.action_by?.employee_id || '-'})</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </Table>
                                    </Col>
                                </Row>
                            )}

                            {/* Action Buttons */}
                            <Row>
                                <Col className="d-flex gap-2 justify-content-end">
                                    {/* Edit Button */}
                                    {(approvalPermissions[singleApprovalData.id]?.canUpdate || approvalPermissions[singleApprovalData.id]?.canOverride) && (
                                        <AppButton
                                            variant="info"
                                            onClick={() => handleEditAction(singleApprovalData)}
                                        >
                                            <IconifyIcon icon="solar:pen-bold-duotone" className="me-2" />
                                            Edit
                                        </AppButton>
                                    )}

                                    {/* Normal Approve/Reject */}
                                    {uiPermissions.canApprove && approvalPermissions[singleApprovalData.id]?.canApproveReject && singleApprovalData.status === 'Pending' && (
                                        <AppButton
                                            variant="success"
                                            onClick={() => handleApprovalAction(singleApprovalData, 'approve')}
                                        >
                                            <IconifyIcon icon="solar:check-circle-bold-duotone" className="me-2" />
                                            Approve
                                        </AppButton>
                                    )}
                                    {uiPermissions.canReject && approvalPermissions[singleApprovalData.id]?.canApproveReject && singleApprovalData.status === 'Pending' && (
                                        <AppButton
                                            variant="danger"
                                            onClick={() => handleApprovalAction(singleApprovalData, 'reject')}
                                        >
                                            <IconifyIcon icon="solar:close-circle-bold-duotone" className="me-2" />
                                            Reject
                                        </AppButton>
                                    )}

                                    {/* Override Buttons */}
                                    {approvalPermissions[singleApprovalData.id]?.canOverride &&
                                        !approvalPermissions[singleApprovalData.id]?.canApproveReject && (() => {
                                            const currentStatus = (singleApprovalData.loan_details?.final_status || singleApprovalData.status || '').toUpperCase();
                                            return (
                                                <>
                                                    {currentStatus !== 'APPROVED' && (
                                                        <AppButton
                                                            variant="warning"
                                                            onClick={() => handleOverrideAction(singleApprovalData, 'approve')}
                                                        >
                                                            <IconifyIcon icon="solar:shield-check-bold-duotone" className="me-2" />
                                                            Override Approve
                                                        </AppButton>
                                                    )}
                                                    {currentStatus !== 'REJECTED' && (
                                                        <AppButton
                                                            variant="outline-danger"
                                                            onClick={() => handleOverrideAction(singleApprovalData, 'reject')}
                                                        >
                                                            <IconifyIcon icon="solar:shield-warning-bold-duotone" className="me-2" />
                                                            Override Reject
                                                        </AppButton>
                                                    )}
                                                </>
                                            );
                                        })()}
                                </Col>
                            </Row>
                        </CardBody>
                    </Card>

                    {/* Modals */}
                    <ApprovalRejectModal
                        show={showApprovalModal}
                        onHide={() => setShowApprovalModal(false)}
                        action={approvalAction}
                        selectedApproval={selectedApproval}
                        comments={comments}
                        setComments={setComments}
                        modalError={modalError}
                        setModalError={setModalError}
                        submitting={submitting}
                        onSubmit={handleSubmitApproval}
                        formatCurrency={formatCurrency}
                        getStatusBadge={getStatusBadge}
                    />

                    <EditModal
                        show={showEditModal}
                        onHide={() => setShowEditModal(false)}
                        selectedApproval={selectedApproval}
                        editFormData={editFormData}
                        setEditFormData={setEditFormData}
                        modalError={modalError}
                        setModalError={setModalError}
                        submitting={submitting}
                        onSubmit={handleSubmitEdit}
                    />

                    <OverrideModal
                        show={showOverrideModal}
                        onHide={() => setShowOverrideModal(false)}
                        overrideAction={overrideAction}
                        selectedApproval={selectedApproval}
                        comments={comments}
                        setComments={setComments}
                        modalError={modalError}
                        setModalError={setModalError}
                        submitting={submitting}
                        onSubmit={handleSubmitOverride}
                        formatCurrency={formatCurrency}
                        getStatusBadge={getStatusBadge}
                    />
                </div>
            </PageAccessGuard>
        );
    }
    return (
        <PageAccessGuard featureName="loan-approval" requiredAction="view">
            <>
                <PageTitle
                    title="Loan Approvals"
                    subName="Loan Management"
                />

                {/* Global Alert */}
                {alert.show && (
                    <Alert variant={alert.type} dismissible onClose={() => setAlert({
 show: false,
message: '',
type: '' 
})}>
                        {alert.message}
                    </Alert>
                )}

                {/* Main Card */}
                <Card>
                    {/* Header */}
                    <CardHeader>
                        <Row className="align-items-center">
                            <Col md={3}>
                                <h5 className="mb-0">
                                    <IconifyIcon icon="solar:document-text-bold-duotone" className="me-2" />
                                    Pending Approvals
                                </h5>
                            </Col>
                            <Col md={9}>
                                <Row className="g-2">
                                    {/* Search */}
                                    <Col md={4}>
                                        <InputGroup size="sm">
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-linear" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search by name, ID, or company..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>

                                    {/* Status Filter */}
                                    <Col md={3}>
                                        <Form.Select
                                            size="sm"
                                            value={selectedStatus}
                                            onChange={(e) => setSelectedStatus(e.target.value)}
                                        >
                                            {statusOptions.map(option => (
                                                <option key={option.value} value={option.value}>
                                                    {option.label}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Col>

                                    {/* Reset Button */}
                                    <Col md={2}>
                                        <AppButton
                                            size="sm"
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={() => {
                                                setSearchTerm('');
                                                setSelectedStatus('');
                                            }}
                                        >
                                            <IconifyIcon icon="solar:refresh-linear" className="me-1" />
                                            Reset
                                        </AppButton>
                                    </Col>
                                </Row>
                            </Col>
                        </Row>
                    </CardHeader>

                    {/* Body */}
                    <CardBody>
                        <div className="table-responsive">
                            <Table bordered hover className="mb-0">
                                <thead className="bg-light">
                                    <tr>
                                        <th>#</th>
                                        <th>Employee</th>
                                        <th>Company</th>
                                        <th>Loan Amount</th>
                                        <th>Loan Date</th>
                                        <th>Layer</th>
                                        <th>My Status</th>
                                        <th>Final Status</th>
                                        <th style={{ width: '220px' }}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {currentApprovals.length > 0 ? (
                                        currentApprovals.map((approval, idx) => (
                                            <tr key={approval.id}>
                                                <td>{indexOfFirstItem + idx + 1}</td>
                                                <td>
                                                    <div className="fw-bold">{approval.loan_details?.employee_full_name}</div>
                                                    <small className="text-muted">{approval.loan_details?.employee_id}</small>
                                                </td>
                                                <td>{approval.company_name}</td>
                                                <td className="text-success fw-bold">
                                                    ৳{formatCurrency(approval.loan_details?.loan_amount)}
                                                </td>
                                                <td>
                                                    <small>{approval.loan_details?.loan_date}</small>
                                                </td>
                                                <td>
                                                    <Badge bg="primary">
                                                        Layer {approval.layer_order}
                                                    </Badge>
                                                </td>
                                                <td>
                                                    <Badge bg={getStatusBadge(approval.status)}>
                                                        {approval.status}
                                                    </Badge>
                                                </td>
                                                <td>
                                                    <Badge bg={getStatusBadge(approval.status_display)}>
                                                        {approval.status_display}
                                                    </Badge>
                                                </td>
                                                <td>
                                                    <div className="d-flex gap-1 flex-wrap">
                                                        {/* View Details Button */}
                                                        <AppButton
                                                            size="sm"
                                                            variant="outline-primary"
                                                            onClick={() => handleViewDetails(approval)}
                                                            title="View Details"
                                                        >
                                                            <IconifyIcon icon="solar:eye-linear" />
                                                        </AppButton>

                                                        {/* Edit Button */}
                                                        {(approvalPermissions[approval.id]?.canUpdate || approvalPermissions[approval.id]?.canOverride) && (
                                                            <AppButton
                                                                size="sm"
                                                                variant="outline-info"
                                                                onClick={() => handleEditAction(approval)}
                                                                title="Edit"
                                                            >
                                                                <IconifyIcon icon="solar:pen-linear" />
                                                            </AppButton>
                                                        )}

                                                        {/* Approve Button */}
                                                        {uiPermissions.canApprove &&
                                                            approvalPermissions[approval.id]?.canApproveReject &&
                                                            approval.status === 'Pending' && 
                                                            approval.status_display === 'Pending' && (
                                                                <AppButton
                                                                    size="sm"
                                                                    variant="outline-success"
                                                                    onClick={() => handleApprovalAction(approval, 'approve')}
                                                                    title="Approve"
                                                                >
                                                                    <IconifyIcon icon="solar:check-circle-linear" />
                                                                </AppButton>
                                                            )}

                                                        {/* Reject Button */}
                                                        {uiPermissions.canReject &&
                                                            approvalPermissions[approval.id]?.canApproveReject &&
                                                            approval.status === 'Pending' && 
                                                            approval.status_display === 'Pending' && (
                                                                <AppButton
                                                                    size="sm"
                                                                    variant="outline-danger"
                                                                    onClick={() => handleApprovalAction(approval, 'reject')}
                                                                    title="Reject"
                                                                >
                                                                    <IconifyIcon icon="solar:close-circle-linear" />
                                                                </AppButton>
                                                            )}

                                                        {/* Override Buttons */}
                                                        {approvalPermissions[approval.id]?.canOverride &&
                                                            !approvalPermissions[approval.id]?.canApproveReject && (() => {
                                                                const currentStatus = (approval.loan_details?.final_status || approval.status || '').toUpperCase();
                                                                return (
                                                                    <>
                                                                        {currentStatus !== 'APPROVED' && (
                                                                            <AppButton
                                                                                size="sm"
                                                                                variant="outline-success"
                                                                                onClick={() => handleOverrideAction(approval, 'approve')}
                                                                                title="Override: Approve"
                                                                            >
                                                                                <IconifyIcon icon="solar:shield-check-linear" />
                                                                            </AppButton>
                                                                        )}
                                                                        {currentStatus !== 'REJECTED' && (
                                                                            <AppButton
                                                                                size="sm"
                                                                                variant="outline-danger"
                                                                                onClick={() => handleOverrideAction(approval, 'reject')}
                                                                                title="Override: Reject"
                                                                            >
                                                                                <IconifyIcon icon="solar:shield-warning-linear" />
                                                                            </AppButton>
                                                                        )}
                                                                    </>
                                                                );
                                                            })()}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="8" className="text-center py-4">
                                                <IconifyIcon icon="solar:inbox-line-broken" className="fs-48 text-muted mb-2" />
                                                <p className="text-muted mb-0">No approvals found</p>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </Table>
                        </div>
                    </CardBody>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <CardFooter>
                            <Row className="align-items-center">
                                <Col md={6}>
                                    <small className="text-muted">
                                        Showing {indexOfFirstItem + 1} to {Math.min(indexOfLastItem, filteredApprovals.length)} of {filteredApprovals.length} entries
                                    </small>
                                </Col>
                                <Col md={6}>
                                    <div className="d-flex justify-content-end gap-2">
                                        <AppButton
                                            size="sm"
                                            variant="outline-primary"
                                            disabled={currentPage === 1}
                                            onClick={() => setCurrentPage(prev => prev - 1)}
                                        >
                                            Previous
                                        </AppButton>
                                        {[...Array(Math.min(5, totalPages))].map((_, idx) => {
                                            let pageNum;
                                            if (totalPages <= 5) {
                                                pageNum = idx + 1;
                                            } else if (currentPage <= 3) {
                                                pageNum = idx + 1;
                                            } else if (currentPage >= totalPages - 2) {
                                                pageNum = totalPages - 4 + idx;
                                            } else {
                                                pageNum = currentPage - 2 + idx;
                                            }
                                            return (
                                                <AppButton
                                                    key={pageNum}
                                                    size="sm"
                                                    variant={currentPage === pageNum ? 'primary' : 'outline-primary'}
                                                    onClick={() => setCurrentPage(pageNum)}
                                                >
                                                    {pageNum}
                                                </AppButton>
                                            );
                                        })}
                                        <AppButton
                                            size="sm"
                                            variant="outline-primary"
                                            disabled={currentPage === totalPages}
                                            onClick={() => setCurrentPage(prev => prev + 1)}
                                        >
                                            Next
                                        </AppButton>
                                    </div>
                                </Col>
                            </Row>
                        </CardFooter>
                    )}
                </Card>

                {/* Modals */}
                <ApprovalRejectModal
                    show={showApprovalModal}
                    onHide={() => setShowApprovalModal(false)}
                    action={approvalAction}
                    selectedApproval={selectedApproval}
                    comments={comments}
                    setComments={setComments}
                    modalError={modalError}
                    setModalError={setModalError}
                    submitting={submitting}
                    onSubmit={handleSubmitApproval}
                    formatCurrency={formatCurrency}
                    getStatusBadge={getStatusBadge}
                />

                <EditModal
                    show={showEditModal}
                    onHide={() => setShowEditModal(false)}
                    selectedApproval={selectedApproval}
                    editFormData={editFormData}
                    setEditFormData={setEditFormData}
                    modalError={modalError}
                    setModalError={setModalError}
                    submitting={submitting}
                    onSubmit={handleSubmitEdit}
                />

                <OverrideModal
                    show={showOverrideModal}
                    onHide={() => setShowOverrideModal(false)}
                    overrideAction={overrideAction}
                    selectedApproval={selectedApproval}
                    comments={comments}
                    setComments={setComments}
                    modalError={modalError}
                    setModalError={setModalError}
                    submitting={submitting}
                    onSubmit={handleSubmitOverride}
                    formatCurrency={formatCurrency}
                    getStatusBadge={getStatusBadge}
                />

                <DetailsModal
                    show={showDetailsModal}
                    onHide={() => setShowDetailsModal(false)}
                    selectedApproval={selectedApproval}
                    approvalPermissions={approvalPermissions}
                    uiPermissions={uiPermissions}
                    formatCurrency={formatCurrency}
                    getStatusBadge={getStatusBadge}
                    onEdit={handleEditAction}
                    onApprove={(approval) => handleApprovalAction(approval, 'approve')}
                    onReject={(approval) => handleApprovalAction(approval, 'reject')}
                    onOverride={handleOverrideAction}
                />

                <style jsx>{`
                    .fs-48 {
                        font-size: 3rem;
                    }
                    .table-hover tbody tr:hover {
                        background-color: rgba(0, 0, 0, 0.02);
                    }
                `}</style>
            </>
        </PageAccessGuard>
    );
};

export default LoanApprovalPage;