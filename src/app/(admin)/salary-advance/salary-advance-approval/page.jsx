'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { useRouter, useSearchParams } from 'next/navigation';
import {
    Button, Card, CardBody, CardFooter, CardHeader, Col, Row, Form,
    InputGroup, Alert, Badge, Table, Spinner, Modal
} from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import BaseURL from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const SalaryAdvanceApproval = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // ✅ PERMISSIONS
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('salary-advance-approval', ['view', 'approve', 'reject']);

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
    const [approvalNotFound, setApprovalNotFound] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showOverrideModal, setShowOverrideModal] = useState(false);
    const [editFormData, setEditFormData] = useState({});
    const [overrideAction, setOverrideAction] = useState('');

    // Add permission states for each approval
    const [approvalPermissions, setApprovalPermissions] = useState({});

    // State Management
    const [allApprovals, setAllApprovals] = useState([]);
    const [filteredApprovals, setFilteredApprovals] = useState([]);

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

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });
    const [modalError, setModalError] = useState('');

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

    const formatCurrency = (amount) => {
        if (!amount) return '0.00';
        return new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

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

    // API Functions
    const checkApprovalPermissions = useCallback(async (approvalId) => {
        try {
            const [canApproveReject, canUpdate, canOverride] = await Promise.all([
                fetch(`${API_BASE_URL}/api/service_payroll/salary-advances/${approvalId}/can-approve-or-reject/`, {
                    headers: { 'Authorization': `Bearer ${API_TOKEN}`,  'Content-Type': 'application/json', }
                }).then(r => r.json()),
                fetch(`${API_BASE_URL}/api/service_payroll/salary-advances/${approvalId}/can-update/`, {
                    headers: { 'Authorization': `Bearer ${API_TOKEN}`,  'Content-Type': 'application/json', }
                }).then(r => r.json()),
                fetch(`${API_BASE_URL}/api/service_payroll/salary-advances/can-override/`, {
                    headers: { 'Authorization': `Bearer ${API_TOKEN}`, 'Content-Type': 'application/json', }
                }).then(r => r.json())
            ]);
            //console.log(approvalId, canApproveReject, canUpdate, canOverride);

            return {
                canApproveReject: canApproveReject.success === 'true',
                canUpdate: canUpdate.success === 'true',
                canOverride: canOverride.can_override === 'true'
            };
        } catch (error) {
            console.error('Error checking permissions:', error);
            return { canApproveReject: false, canUpdate: false, canOverride: false };
        }
    }, [API_BASE_URL, API_TOKEN]);

    const loadApprovalPermissions = useCallback(async (approvals) => {
        const permissionsMap = {};
        console.log('Loading permissions for approvals:', approvals);
        await Promise.all(
            approvals.map(async (approval) => {
                permissionsMap[approval.id] = await checkApprovalPermissions(approval.salary_advance);
            })
        );
        setApprovalPermissions(permissionsMap);
    }, [checkApprovalPermissions]);

    const fetchAllApprovals = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-advances/fetch-request/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                setAllApprovals(Array.isArray(data) ? data : []);
                if (data && Array.isArray(data)) {
                    await loadApprovalPermissions(data);
                }
            } else {
                throw new Error('Failed to fetch approvals');
            }
        } catch (error) {
            console.error('Error fetching approvals:', error);
            showAlert('Failed to load salary advance approvals', 'danger');
            setAllApprovals([]);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert, loadApprovalPermissions]);
   
    const fetchIndividualApproval = useCallback(async (id) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-advances/${id}/fetch-request/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                return data;
            } else {
                throw new Error('Failed to fetch approval details');
            }
        } catch (error) {
            console.error('Error fetching approval details:', error);
            return null;
        }
    }, [API_BASE_URL, API_TOKEN]);

    // Filter and Search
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
                approval.salary_advance_details?.employee_full_name?.toLowerCase().includes(search) ||
                approval.salary_advance_details?.employee_id?.toLowerCase().includes(search) ||
                approval.company_name?.toLowerCase().includes(search)
            );
        }

        setFilteredApprovals(filtered);
        setCurrentPage(1);
    }, [allApprovals, selectedStatus, searchTerm]);

    // Initial Data Load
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

    // Handle Single View from URL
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
                    checkApprovalPermissions(approval.salary_advance).then(perms => {
                        setApprovalPermissions(prev => ({ ...prev, [approval.id]: perms }));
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
                        const perms = await checkApprovalPermissions(data.salary_advance);
                        setApprovalPermissions(prev => ({ ...prev, [data.id]: perms }));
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
    }, [searchParams, allApprovals, fetchIndividualApproval, checkApprovalPermissions]);

    // Pagination
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentApprovals = filteredApprovals.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(filteredApprovals.length / itemsPerPage);

    // Modal Handlers
    const renderModals = () => (
        <>
            {/* Approval/Rejection Modal */}
            <Modal show={showApprovalModal} onHide={() => setShowApprovalModal(false)} size="lg" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon
                            icon={approvalAction === 'approve' ? 'solar:check-circle-bold-duotone' : 'solar:close-circle-bold-duotone'}
                            className="me-2"
                        />
                        {approvalAction === 'approve' ? 'Approve' : 'Reject'} Salary Advance Request
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {modalError && (
                        <Alert variant="danger" dismissible onClose={() => setModalError('')}>
                            {modalError}
                        </Alert>
                    )}
                    {selectedApproval && (
                        <div className="mb-4">
                            <h6 className="mb-3">Advance Request Information</h6>
                            <Card className="border">
                                <CardBody>
                                    <Row>
                                        <Col md={6}>
                                            <Table size="sm" borderless>
                                                <tbody>
                                                    <tr>
                                                        <td className="fw-bold" style={{ width: '50%' }}>Employee:</td>
                                                        <td>{selectedApproval.salary_advance_details?.employee_full_name}</td>
                                                    </tr>
                                                    <tr>
                                                        <td className="fw-bold">Employee ID:</td>
                                                        <td>{selectedApproval.salary_advance_details?.employee_id}</td>
                                                    </tr>
                                                    <tr>
                                                        <td className="fw-bold">Company:</td>
                                                        <td>{selectedApproval.company_name}</td>
                                                    </tr>
                                                    <tr>
                                                        <td className="fw-bold">Layer:</td>
                                                        <td>
                                                            <Badge bg="primary">
                                                                Layer {selectedApproval.layer_order}
                                                            </Badge>
                                                        </td>
                                                    </tr>
                                                </tbody>
                                            </Table>
                                        </Col>
                                        <Col md={6}>
                                            <Table size="sm" borderless>
                                                <tbody>
                                                    <tr>
                                                        <td className="fw-bold" style={{ width: '50%' }}>Advance Amount:</td>
                                                        <td className="text-success fw-bold">৳{formatCurrency(selectedApproval.salary_advance_details?.advance_amount)}</td>
                                                    </tr>
                                                    <tr>
                                                        <td className="fw-bold">Advance Date:</td>
                                                        <td>{selectedApproval.salary_advance_details?.advance_date}</td>
                                                    </tr>
                                                    <tr>
                                                        <td className="fw-bold">Total Recovered:</td>
                                                        <td>৳{formatCurrency(selectedApproval.salary_advance_details?.total_recovered)}</td>
                                                    </tr>
                                                    <tr>
                                                        <td className="fw-bold">Remaining:</td>
                                                        <td className="text-warning fw-bold">৳{formatCurrency(selectedApproval.salary_advance_details?.remaining_balance)}</td>
                                                    </tr>
                                                </tbody>
                                            </Table>
                                        </Col>
                                    </Row>
                                    {selectedApproval.salary_advance_details?.reason && (
                                        <div className="mt-3 pt-3 border-top">
                                            <strong>Reason:</strong>
                                            <p className="mt-2 mb-0">{selectedApproval.salary_advance_details.reason}</p>
                                        </div>
                                    )}
                                    {selectedApproval.salary_advance_details?.remarks && (
                                        <div className="mt-3 pt-3 border-top">
                                            <strong>Remarks:</strong>
                                            <p className="mt-2 mb-0">{selectedApproval.salary_advance_details.remarks}</p>
                                        </div>
                                    )}
                                </CardBody>
                            </Card>
                        </div>
                    )}
                    <Form.Group className="mb-3">
                        <Form.Label className="fw-bold">
                            {approvalAction === 'approve' ? 'Approval Comments' : 'Rejection Reason'}
                            {approvalAction === 'reject' && <span className="text-danger"> *</span>}
                        </Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={4}
                            value={comments}
                            onChange={(e) => setComments(e.target.value)}
                            placeholder={
                                approvalAction === 'reject'
                                    ? 'Please provide a reason for rejection'
                                    : 'Optional comments about this approval'
                            }
                            required={approvalAction === 'reject'}
                        />
                        <Form.Text className="text-muted">
                            {approvalAction === 'approve'
                                ? 'Optional: Add any comments or notes about this approval'
                                : 'Required: Explain why this request is being rejected'}
                        </Form.Text>
                    </Form.Group>
                    {approvalAction === 'approve' && (
                        <Alert variant="info">
                            <IconifyIcon icon="solar:info-circle-bold-duotone" className="me-2" />
                            <strong>Note:</strong> Approving this request will move it to the next stage in the approval workflow.
                        </Alert>
                    )}
                    {approvalAction === 'reject' && (
                        <Alert variant="warning">
                            <IconifyIcon icon="solar:danger-triangle-bold-duotone" className="me-2" />
                            <strong>Warning:</strong> Rejecting this request will stop the approval process and the employee will need to create a new request.
                        </Alert>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowApprovalModal(false)} disabled={submitting}>
                        Cancel
                    </Button>
                    <Button
                        variant={approvalAction === 'approve' ? 'success' : 'danger'}
                        onClick={handleSubmitApproval}
                        disabled={submitting || (approvalAction === 'reject' && !comments.trim())}
                    >
                        {submitting ? (
                            <>
                                <Spinner animation="border" size="sm" className="me-2" />
                                Processing...
                            </>
                        ) : (
                            <>
                                <IconifyIcon
                                    icon={approvalAction === 'approve' ? 'solar:check-circle-bold-duotone' : 'solar:close-circle-bold-duotone'}
                                    className="me-2"
                                />
                                {approvalAction === 'approve' ? 'Approve Request' : 'Reject Request'}
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Edit Modal */}
            <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:pen-bold-duotone" className="me-2" />
                        Edit Salary Advance Request
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {modalError && (
                        <Alert variant="danger" dismissible onClose={() => setModalError('')}>
                            {modalError}
                        </Alert>
                    )}
                    {selectedApproval && (
                        <>
                            <div className="mb-3">
                                <strong>Employee:</strong> {selectedApproval.salary_advance_details?.employee_full_name}
                                <br />
                                <small className="text-muted">ID: {selectedApproval.salary_advance_details?.employee_id}</small>
                            </div>
                            <Form.Group className="mb-3">
                                <Form.Label className="fw-bold">Advance Amount <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="number"
                                    step="0.01"
                                    value={editFormData.advance_amount}
                                    onChange={(e) => setEditFormData({...editFormData, advance_amount: e.target.value})}
                                    placeholder="Enter advance amount"
                                    required
                                />
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label className="fw-bold">Advance Date <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="date"
                                    value={editFormData.advance_date}
                                    onChange={(e) => setEditFormData({...editFormData, advance_date: e.target.value})}
                                    required
                                />
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label className="fw-bold">Reason</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    value={editFormData.reason}
                                    onChange={(e) => setEditFormData({...editFormData, reason: e.target.value})}
                                    placeholder="Enter reason for advance"
                                />
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label className="fw-bold">Remarks</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={2}
                                    value={editFormData.remarks}
                                    onChange={(e) => setEditFormData({...editFormData, remarks: e.target.value})}
                                    placeholder="Additional remarks"
                                />
                            </Form.Group>
                        </>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowEditModal(false)} disabled={submitting}>
                        Cancel
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleSubmitEdit}
                        disabled={submitting || !editFormData.advance_amount || !editFormData.advance_date}
                    >
                        {submitting ? (
                            <>
                                <Spinner animation="border" size="sm" className="me-2" />
                                Updating...
                            </>
                        ) : (
                            <>
                                <IconifyIcon icon="solar:diskette-bold-duotone" className="me-2" />
                                Update
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Override Modal */}
            <Modal show={showOverrideModal} onHide={() => setShowOverrideModal(false)} size="lg" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:shield-check-bold-duotone" className="me-2" />
                        Override Salary Advance Request
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {modalError && (
                        <Alert variant="danger" dismissible onClose={() => setModalError('')}>
                            {modalError}
                        </Alert>
                    )}
                    {selectedApproval && (
                        <>
                            <Alert variant="warning">
                                <IconifyIcon icon="solar:danger-triangle-bold-duotone" className="me-2" />
                                <strong>Override Action:</strong> You are about to {overrideAction === 'approve' ? 'approve' : 'reject'} this request regardless of its current status.
                            </Alert>
                            <div className="mb-4">
                                <h6 className="mb-3">Request Information</h6>
                                <Card className="border">
                                    <CardBody>
                                        <Row>
                                            <Col md={6}>
                                                <Table size="sm" borderless>
                                                    <tbody>
                                                        <tr>
                                                            <td className="fw-bold" style={{ width: '50%' }}>Employee:</td>
                                                            <td>{selectedApproval.salary_advance_details?.employee_full_name}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="fw-bold">Employee ID:</td>
                                                            <td>{selectedApproval.salary_advance_details?.employee_id}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="fw-bold">Current Status:</td>
                                                            <td>
                                                                <Badge bg={getStatusBadge(selectedApproval.status)}>
                                                                    {selectedApproval.status}
                                                                </Badge>
                                                            </td>
                                                        </tr>
                                                    </tbody>
                                                </Table>
                                            </Col>
                                            <Col md={6}>
                                                <Table size="sm" borderless>
                                                    <tbody>
                                                        <tr>
                                                            <td className="fw-bold" style={{ width: '50%' }}>Amount:</td>
                                                            <td className="text-success fw-bold">৳{formatCurrency(selectedApproval.salary_advance_details?.advance_amount)}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="fw-bold">Date:</td>
                                                            <td>{selectedApproval.salary_advance_details?.advance_date}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="fw-bold">Override Action:</td>
                                                            <td>
                                                                <Badge bg={overrideAction === 'approve' ? 'success' : 'danger'}>
                                                                    {overrideAction === 'approve' ? 'APPROVE' : 'REJECT'}
                                                                </Badge>
                                                            </td>
                                                        </tr>
                                                    </tbody>
                                                </Table>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>
                            </div>
                            <Form.Group className="mb-3">
                                <Form.Label className="fw-bold">
                                    Override Comments <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={4}
                                    value={comments}
                                    onChange={(e) => setComments(e.target.value)}
                                    placeholder="Please provide detailed comments for this override action"
                                    required
                                />
                                <Form.Text className="text-muted">
                                    Required: Explain why you are overriding the current status
                                </Form.Text>
                            </Form.Group>
                        </>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowOverrideModal(false)} disabled={submitting}>
                        Cancel
                    </Button>
                    <Button
                        variant={overrideAction === 'approve' ? 'success' : 'danger'}
                        onClick={handleSubmitOverride}
                        disabled={submitting || !comments.trim()}
                    >
                        {submitting ? (
                            <>
                                <Spinner animation="border" size="sm" className="me-2" />
                                Processing...
                            </>
                        ) : (
                            <>
                                <IconifyIcon icon="solar:shield-check-bold-duotone" className="me-2" />
                                {overrideAction === 'approve' ? 'Override & Approve' : 'Override & Reject'}
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>
        </>
    );
    const handleViewDetails = async (approval) => {
        setSelectedApproval(approval);
        setShowDetailsModal(true);
    };

    const handleEditAction = async (approval) => {
        setSelectedApproval(approval);
        setEditFormData({
            advance_amount: approval.salary_advance_details?.advance_amount || '',
            advance_date: approval.salary_advance_details?.advance_date || '',
            reason: approval.salary_advance_details?.reason || '',
            remarks: approval.salary_advance_details?.remarks || ''
        });
        setModalError('');
        setShowEditModal(true);
    };

    const handleApprovalAction = async (approval, action) => {
        setSelectedApproval(approval);
        setApprovalAction(action);
        setComments('');
        setModalError('');
        setShowApprovalModal(true);
    };
    //console.log(selectedApproval)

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
            const payload = approvalAction === 'approve' 
                ? {
                    remarks: comments || undefined,
                    approval_comments: comments || undefined
                }
                : {
                    rejection_reason: comments,
                    remarks: comments
                };

            // Remove undefined values
            Object.keys(payload).forEach(key => payload[key] === undefined && delete payload[key]);

            const endpoint = approvalAction === 'approve' ? 'approve' : 'reject';
            
            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/salary-advances/${selectedApproval.id}/${endpoint}/`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(payload),
                }
            );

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
        console.log(selectedApproval)

        try {
            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/salary-advances/${selectedApproval.salary_advance}/update-in-signatory/`,
                {
                    method: 'PUT',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(editFormData),
                }
            );

            if (response.ok) {
                showAlert('Salary advance updated successfully', 'success');
                setShowEditModal(false);
                await fetchAllApprovals();
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to update salary advance');
            }
        } catch (error) {
            console.error('Error updating salary advance:', error);
            setModalError(error.message);
        } finally {
            setSubmitting(false);
        }
    };

    const handleOverrideAction = async (approval, action = null) => {
        setSelectedApproval(approval);
        if (action) {
            setOverrideAction(action);
        } else {
            const currentStatus = (approval.salary_advance_details?.status || approval.status || '').toUpperCase();
            setOverrideAction(currentStatus === 'APPROVED' ? 'reject' : 'approve');
        }
        setComments('');
        setModalError('');
        setShowOverrideModal(true);
    };

    // Handle Override Submit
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

            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/salary-advances/${selectedApproval.id}/override/`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(payload),
                }
            );

            if (response.ok) {
                showAlert(`Request ${overrideAction === 'approve' ? 'approved' : 'rejected'} successfully via override`, 'success');
                setShowOverrideModal(false);
                await fetchAllApprovals();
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

    if (permissionsLoading || loading) {
        return (
            <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
                <Spinner animation="border" variant="primary" />
            </div>
        );
    }

    // Single View Mode
    if (singleViewMode) {
        if (approvalNotFound) {
            return (
                <PageAccessGuard featureName="salary-advance-approval" requiredAction="view">
                    <div className="container-fluid">
                        <Alert variant="warning" className="text-center">
                            <h4>Approval Not Found</h4>
                            <p>The requested approval could not be found.</p>
                            <Button variant="primary" onClick={() => router.push('/salary-advance/salary-advance-approval')}>
                                Back to All Approvals
                            </Button>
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
            <PageAccessGuard featureName="salary-advance-approval" requiredAction="view">
                <div className="container-fluid">
                    <PageTitle
                        title="Salary Advance Approval Details"
                        subName="Salary Advance"
                    />

                    <Row className="mb-3">
                        <Col>
                            <Button variant="secondary" onClick={() => router.push('/salary-advance/salary-advance-approval')}>
                                <IconifyIcon icon="solar:arrow-left-line-duotone" className="me-2" />
                                Back to All Approvals
                            </Button>
                        </Col>
                    </Row>

                    {alert.show && (
                        <Alert variant={alert.type} dismissible onClose={() => setAlert({ show: false, message: '', type: '' })}>
                            {alert.message}
                        </Alert>
                    )}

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
                                                <td>{singleApprovalData.salary_advance_details?.employee_full_name}</td>
                                            </tr>
                                            <tr>
                                                <td className="fw-bold bg-light">Employee ID</td>
                                                <td>{singleApprovalData.salary_advance_details?.employee_id}</td>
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
                                        Advance Information
                                    </h5>
                                    <Table size="sm" bordered>
                                        <tbody>
                                            <tr>
                                                <td className="fw-bold bg-light" style={{ width: '40%' }}>Advance Amount</td>
                                                <td className="text-success fw-bold">৳{formatCurrency(singleApprovalData.salary_advance_details?.advance_amount)}</td>
                                            </tr>
                                            <tr>
                                                <td className="fw-bold bg-light">Advance Date</td>
                                                <td>{singleApprovalData.salary_advance_details?.advance_date}</td>
                                            </tr>
                                            <tr>
                                                <td className="fw-bold bg-light">Total Recovered</td>
                                                <td>৳{formatCurrency(singleApprovalData.salary_advance_details?.total_recovered)}</td>
                                            </tr>
                                            <tr>
                                                <td className="fw-bold bg-light">Remaining Balance</td>
                                                <td>৳{formatCurrency(singleApprovalData.salary_advance_details?.remaining_balance)}</td>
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

                            {/* Reason and Remarks */}
                            {(singleApprovalData.salary_advance_details?.reason || singleApprovalData.salary_advance_details?.remarks) && (
                                <Row className="mb-4">
                                    <Col>
                                        <Card className="border-info">
                                            <CardBody>
                                                {singleApprovalData.salary_advance_details?.reason && (
                                                    <div className="mb-3">
                                                        <h6 className="text-primary">
                                                            <IconifyIcon icon="solar:document-text-bold-duotone" className="me-2" />
                                                            Reason
                                                        </h6>
                                                        <p className="mb-0">{singleApprovalData.salary_advance_details.reason}</p>
                                                    </div>
                                                )}
                                                {singleApprovalData.salary_advance_details?.remarks && (
                                                    <div>
                                                        <h6 className="text-primary">
                                                            <IconifyIcon icon="solar:notes-bold-duotone" className="me-2" />
                                                            Remarks
                                                        </h6>
                                                        <p className="mb-0">{singleApprovalData.salary_advance_details.remarks}</p>
                                                    </div>
                                                )}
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

                            {/* Comments History */}
                            {singleApprovalData.comments && Object.keys(singleApprovalData.comments).length > 0 && (
                                <Row className="mb-4">
                                    <Col>
                                        <h5 className="mb-3">
                                            <IconifyIcon icon="solar:chat-line-broken" className="me-2" />
                                            Comments History
                                        </h5>
                                        <Card>
                                            <CardBody>
                                                {Object.entries(singleApprovalData.comments).map(([timestamp, comment], idx) => (
                                                    <div key={idx} className="mb-3 pb-3 border-bottom">
                                                        <small className="text-muted d-block mb-1">{timestamp}</small>
                                                        <div>{comment}</div>
                                                    </div>
                                                ))}
                                            </CardBody>
                                        </Card>
                                    </Col>
                                </Row>
                            )}

                            {/* Action Buttons */}
                            <Row>
                                <Col className="d-flex gap-2 justify-content-end">
                                    {/* Edit - if it's your turn OR highest layer */}
                                    {(approvalPermissions[singleApprovalData.id]?.canUpdate || approvalPermissions[singleApprovalData.id]?.canOverride) && (
                                        <Button
                                            variant="info"
                                            onClick={() => handleEditAction(singleApprovalData)}
                                        >
                                            <IconifyIcon icon="solar:pen-bold-duotone" className="me-2" />
                                            Edit
                                        </Button>
                                    )}

                                    {/* Normal Approve/Reject - only when pending and it's your turn */}
                                    {uiPermissions.canApprove && approvalPermissions[singleApprovalData.id]?.canApproveReject && singleApprovalData.status === 'Pending' && (
                                        <Button
                                            variant="success"
                                            onClick={() => handleApprovalAction(singleApprovalData, 'approve')}
                                        >
                                            <IconifyIcon icon="solar:check-circle-bold-duotone" className="me-2" />
                                            Approve
                                        </Button>
                                    )}
                                    {uiPermissions.canReject && approvalPermissions[singleApprovalData.id]?.canApproveReject && singleApprovalData.status === 'Pending' && (
                                        <Button
                                            variant="danger"
                                            onClick={() => handleApprovalAction(singleApprovalData, 'reject')}
                                        >
                                            <IconifyIcon icon="solar:close-circle-bold-duotone" className="me-2" />
                                            Reject
                                        </Button>
                                    )}

                                    {/* Override buttons for highest layer */}
                                    {approvalPermissions[singleApprovalData.id]?.canOverride && (() => {
                                        const currentStatus = (singleApprovalData.salary_advance_details?.status || singleApprovalData.status || '').toUpperCase();
                                        return (
                                            <>
                                                {currentStatus !== 'APPROVED' && (
                                                    <Button
                                                        variant="warning"
                                                        onClick={() => handleOverrideAction(singleApprovalData, 'approve')}
                                                    >
                                                        <IconifyIcon icon="solar:shield-check-bold-duotone" className="me-2" />
                                                        Override Approve
                                                    </Button>
                                                )}
                                                {currentStatus !== 'REJECTED' && (
                                                    <Button
                                                        variant="outline-danger"
                                                        onClick={() => handleOverrideAction(singleApprovalData, 'reject')}
                                                    >
                                                        <IconifyIcon icon="solar:shield-warning-bold-duotone" className="me-2" />
                                                        Override Reject
                                                    </Button>
                                                )}
                                            </>
                                        );
                                    })()}
                                </Col>
                            </Row>
                        </CardBody>
                    </Card>
                    {renderModals()}
                    {/* Details Modal - list view only */}
                    <Modal show={showDetailsModal} onHide={() => setShowDetailsModal(false)} size="xl" centered>
                        <Modal.Header closeButton>
                            <Modal.Title>
                                <IconifyIcon icon="solar:document-text-bold-duotone" className="me-2" />
                                Salary Advance Request Details
                            </Modal.Title>
                        </Modal.Header>
                        <Modal.Body>
                            {selectedApproval && (
                                <div>
                                    {/* Employee and Advance Information */}
                                    <Row className="mb-4">
                                        <Col md={6}>
                                            <Card className="h-100 border">
                                                <CardBody>
                                                    <h6 className="mb-3">
                                                        <IconifyIcon icon="solar:user-id-bold-duotone" className="me-2" />
                                                        Employee Information
                                                    </h6>
                                                    <Table size="sm" bordered>
                                                        <tbody>
                                                            <tr>
                                                                <td className="fw-bold bg-light" style={{ width: '40%' }}>Name</td>
                                                                <td>{selectedApproval.salary_advance_details?.employee_full_name}</td>
                                                            </tr>
                                                            <tr>
                                                                <td className="fw-bold bg-light">Employee ID</td>
                                                                <td>{selectedApproval.salary_advance_details?.employee_id}</td>
                                                            </tr>
                                                            <tr>
                                                                <td className="fw-bold bg-light">Company</td>
                                                                <td>{selectedApproval.company_name}</td>
                                                            </tr>
                                                        </tbody>
                                                    </Table>
                                                </CardBody>
                                            </Card>
                                        </Col>
                                        <Col md={6}>
                                            <Card className="h-100 border">
                                                <CardBody>
                                                    <h6 className="mb-3">
                                                        <IconifyIcon icon="solar:wallet-money-bold-duotone" className="me-2" />
                                                        Advance Details
                                                    </h6>
                                                    <Table size="sm" bordered>
                                                        <tbody>
                                                            <tr>
                                                                <td className="fw-bold bg-light" style={{ width: '40%' }}>Amount</td>
                                                                <td className="text-success fw-bold">৳{formatCurrency(selectedApproval.salary_advance_details?.advance_amount)}</td>
                                                            </tr>
                                                            <tr>
                                                                <td className="fw-bold bg-light">Advance Date</td>
                                                                <td>{selectedApproval.salary_advance_details?.advance_date}</td>
                                                            </tr>
                                                            <tr>
                                                                <td className="fw-bold bg-light">Total Recovered</td>
                                                                <td>৳{formatCurrency(selectedApproval.salary_advance_details?.total_recovered)}</td>
                                                            </tr>
                                                            <tr>
                                                                <td className="fw-bold bg-light">Remaining</td>
                                                                <td className="text-warning fw-bold">৳{formatCurrency(selectedApproval.salary_advance_details?.remaining_balance)}</td>
                                                            </tr>
                                                            <tr>
                                                                <td className="fw-bold bg-light">Status</td>
                                                                <td>
                                                                    <Badge bg={getStatusBadge(selectedApproval.status)}>
                                                                        {selectedApproval.status}
                                                                    </Badge>
                                                                </td>
                                                            </tr>
                                                        </tbody>
                                                    </Table>
                                                </CardBody>
                                            </Card>
                                        </Col>
                                    </Row>

                                    {/* Reason and Remarks */}
                                    {(selectedApproval.salary_advance_details?.reason || selectedApproval.salary_advance_details?.remarks) && (
                                        <Card className="mb-3 border-info">
                                            <CardBody>
                                                <h6 className="mb-3">
                                                    <IconifyIcon icon="solar:document-text-bold-duotone" className="me-2" />
                                                    Additional Information
                                                </h6>
                                                {selectedApproval.salary_advance_details?.reason && (
                                                    <div className="mb-3">
                                                        <strong className="text-primary">Reason:</strong>
                                                        <p className="mt-2 mb-0 bg-light p-3 rounded">{selectedApproval.salary_advance_details.reason}</p>
                                                    </div>
                                                )}
                                                {selectedApproval.salary_advance_details?.remarks && (
                                                    <div>
                                                        <strong className="text-primary">Remarks:</strong>
                                                        <p className="mt-2 mb-0 bg-light p-3 rounded">{selectedApproval.salary_advance_details.remarks}</p>
                                                    </div>
                                                )}
                                            </CardBody>
                                        </Card>
                                    )}

                                    {/* Approval Layers */}
                                    {selectedApproval.approvals && selectedApproval.approvals.length > 0 && (
                                        <Card className="mb-3 border">
                                            <CardBody>
                                                <h6 className="mb-3">
                                                    <IconifyIcon icon="solar:layers-minimalistic-broken" className="me-2" />
                                                    Approval Workflow
                                                </h6>
                                                <div className="table-responsive">
                                                    <Table size="sm" bordered hover>
                                                        <thead className="bg-light">
                                                            <tr>
                                                                <th>Layer</th>
                                                                <th>Type</th>
                                                                <th>All Signatories</th>
                                                                <th>Status</th>
                                                                <th>Action By</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {selectedApproval.approvals.map((layer, idx) => (
                                                                <tr key={idx}>
                                                                    <td>
                                                                        <Badge bg="primary">{layer.layer_name}</Badge>
                                                                    </td>
                                                                    <td>
                                                                        <small>{layer.layer_type}</small>
                                                                    </td>
                                                                    <td>
                                                                        <div className="d-flex flex-wrap gap-1">
                                                                            {layer.all_signatories?.map((sig, sigIdx) => (
                                                                                <Badge key={sigIdx} bg="info" className="mb-1">
                                                                                    {sig.employee_name}
                                                                                    <br />
                                                                                    <small className="fw-normal">{sig.designation}</small>
                                                                                </Badge>
                                                                            ))}
                                                                        </div>
                                                                        <small className="text-muted d-block mt-1">
                                                                            Total: {layer.total_signatories} signator{layer.total_signatories !== 1 ? 'ies' : 'y'}
                                                                        </small>
                                                                    </td>
                                                                    <td>
                                                                        <Badge bg={getStatusBadge(layer.layer_status)}>
                                                                            {layer.layer_status}
                                                                        </Badge>
                                                                    </td>
                                                                    <td>
                                                                        <small>{layer.action_by?.employee_name || 'Pending'} ({layer.action_by?.employee_id || '-'})</small>
                                                                    </td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </Table>
                                                </div>
                                            </CardBody>
                                        </Card>
                                    )}

                                    {/* Comments History */}
                                {selectedApproval.comments && Object.keys(selectedApproval.comments).length > 0 && (
                                    <Card className="mb-3 border">
                                        <CardBody>
                                            <h6 className="mb-3">
                                                <IconifyIcon icon="solar:chat-line-broken" className="me-2" />
                                                Comments History
                                            </h6>
                                            <div className="bg-light p-3 rounded">
                                                {Object.entries(selectedApproval.comments).map(([timestamp, comment], idx) => (
                                                    <div key={idx} className={`mb-2 ${idx < Object.entries(selectedApproval.comments).length - 1 ? 'pb-2 border-bottom' : ''}`}>
                                                        <small className="text-muted d-block mb-1">{timestamp}</small>
                                                        <div>{comment}</div>
                                                    </div>
                                                ))}
                                            </div>
                                        </CardBody>
                                    </Card>
                                )}

                                    {/* Status Badge */}
                                    <div className="text-center mt-4">
                                        <Badge bg={getStatusBadge(selectedApproval.status)} className="fs-5 px-4 py-2">
                                            Current Status: {selectedApproval.status}
                                        </Badge>
                                    </div>
                                </div>
                            )}
                        </Modal.Body>
                        <Modal.Footer>
                            <Button variant="secondary" onClick={() => setShowDetailsModal(false)}>
                                Close
                            </Button>
                            {(approvalPermissions[selectedApproval?.id]?.canUpdate || approvalPermissions[selectedApproval?.id]?.canOverride) && (
                                <Button
                                    variant="info"
                                    onClick={() => {
                                        setShowDetailsModal(false);
                                        handleEditAction(selectedApproval);
                                    }}
                                >
                                    <IconifyIcon icon="solar:pen-bold-duotone" className="me-2" />
                                    Edit
                                </Button>
                            )}

                            {/* Normal approve/reject when pending and it's your turn */}
                            {selectedApproval?.status === 'Pending' && approvalPermissions[selectedApproval?.id]?.canApproveReject && (
                                <>
                                    {uiPermissions.canApprove && (
                                        <Button variant="success" onClick={() => { setShowDetailsModal(false); handleApprovalAction(selectedApproval, 'approve'); }}>
                                            <IconifyIcon icon="solar:check-circle-bold-duotone" className="me-2" />
                                            Approve
                                        </Button>
                                    )}
                                    {uiPermissions.canReject && (
                                        <Button variant="danger" onClick={() => { setShowDetailsModal(false); handleApprovalAction(selectedApproval, 'reject'); }}>
                                            <IconifyIcon icon="solar:close-circle-bold-duotone" className="me-2" />
                                            Reject
                                        </Button>
                                    )}
                                </>
                            )}

                            {/* Override for highest layer */}
                            {approvalPermissions[selectedApproval?.id]?.canOverride && (() => {
                                const currentStatus = (selectedApproval?.salary_advance_details?.status || selectedApproval?.status || '').toUpperCase();
                                return (
                                    <>
                                        {currentStatus !== 'APPROVED' && (
                                            <Button variant="warning" onClick={() => { setShowDetailsModal(false); handleOverrideAction(selectedApproval, 'approve'); }}>
                                                Override Approve
                                            </Button>
                                        )}
                                        {currentStatus !== 'REJECTED' && (
                                            <Button variant="outline-danger" onClick={() => { setShowDetailsModal(false); handleOverrideAction(selectedApproval, 'reject'); }}>
                                                Override Reject
                                            </Button>
                                        )}
                                    </>
                                );
                            })()}
                        </Modal.Footer>
                    </Modal>
                </div>
            </PageAccessGuard>
        );
    }

    // Regular List View
    return (
        <PageAccessGuard featureName="salary-advance-approval" requiredAction="view">
            <>
                <PageTitle
                    title="Salary Advance Approvals"
                    subName="Salary Advance"
                />

                {alert.show && (
                    <Alert variant={alert.type} dismissible onClose={() => setAlert({ show: false, message: '', type: '' })}>
                        {alert.message}
                    </Alert>
                )}

                <Card>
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
                                    <Col md={2}>
                                        <Button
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
                                        </Button>
                                    </Col>
                                </Row>
                            </Col>
                        </Row>
                    </CardHeader>
                    <CardBody>
                        <div className="table-responsive">
                            <Table bordered hover className="mb-0">
                                <thead className="bg-light">
                                    <tr>
                                        <th>#</th>
                                        <th>Employee</th>
                                        <th>Company</th>
                                        <th>Advance Amount</th>
                                        <th>Advance Date</th>
                                        <th>Layer</th>
                                        <th>Status</th>
                                        <th style={{ width: '250px' }}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {currentApprovals.length > 0 ? (
                                        currentApprovals.map((approval, idx) => (
                                            <tr key={approval.id}>
                                                <td>{indexOfFirstItem + idx + 1}</td>
                                                <td>
                                                    <div className="fw-bold">{approval.salary_advance_details?.employee_full_name}</div>
                                                    <small className="text-muted">{approval.salary_advance_details?.employee_id}</small>
                                                </td>
                                                <td>{approval.company_name}</td>
                                                <td className="text-success fw-bold">৳{formatCurrency(approval.salary_advance_details?.advance_amount)}</td>
                                                <td>
                                                    <small>{approval.salary_advance_details?.advance_date}</small>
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
                                                {/* <td>
                                                    <div className="d-flex gap-1 flex-wrap">
                                                        <Button
                                                            size="sm"
                                                            variant="outline-primary"
                                                            onClick={() => handleViewDetails(approval)}
                                                            title="View Details"
                                                        >
                                                            <IconifyIcon icon="solar:eye-linear" />
                                                        </Button>
                                                        {uiPermissions.canApprove && approval.status === 'Pending' && (
                                                            <Button
                                                                size="sm"
                                                                variant="outline-success"
                                                                onClick={() => handleApprovalAction(approval, 'approve')}
                                                                title="Approve"
                                                            >
                                                                <IconifyIcon icon="solar:check-circle-linear" />
                                                            </Button>
                                                        )}
                                                        {uiPermissions.canReject && approval.status === 'Pending' && (
                                                            <Button
                                                                size="sm"
                                                                variant="outline-danger"
                                                                onClick={() => handleApprovalAction(approval, 'reject')}
                                                                title="Reject"
                                                            >
                                                            <IconifyIcon icon="solar:close-circle-linear" />
                                                            </Button>
                                                        )}
                                                    </div>
                                                </td> */}
                                                <td>
                                                    <div className="d-flex gap-1 flex-wrap">
                                                        <Button
                                                            size="sm"
                                                            variant="outline-primary"
                                                            onClick={() => handleViewDetails(approval)}
                                                            title="View Details"
                                                        >
                                                            <IconifyIcon icon="solar:eye-linear" />
                                                        </Button>
                                                        
                                                        {/* Edit Button */}
                                                        {(approvalPermissions[approval.id]?.canUpdate || approvalPermissions[approval.id]?.canOverride) && (
                                                            <Button
                                                                size="sm"
                                                                variant="outline-info"
                                                                onClick={() => handleEditAction(approval)}
                                                                title="Edit"
                                                            >
                                                                <IconifyIcon icon="solar:pen-linear" />
                                                            </Button>
                                                        )}
                                                        
                                                        {/* Approve Button */}
                                                        {uiPermissions.canApprove && 
                                                        approvalPermissions[approval.id]?.canApproveReject && 
                                                        approval.status === 'Pending' && (
                                                            <Button
                                                                size="sm"
                                                                variant="outline-success"
                                                                onClick={() => handleApprovalAction(approval, 'approve')}
                                                                title="Approve"
                                                            >
                                                                <IconifyIcon icon="solar:check-circle-linear" />
                                                            </Button>
                                                        )}
                                                        
                                                        {/* Reject Button */}
                                                        {uiPermissions.canReject && 
                                                        approvalPermissions[approval.id]?.canApproveReject && 
                                                        approval.status === 'Pending' && (
                                                            <Button
                                                                size="sm"
                                                                variant="outline-danger"
                                                                onClick={() => handleApprovalAction(approval, 'reject')}
                                                                title="Reject"
                                                            >
                                                                <IconifyIcon icon="solar:close-circle-linear" />
                                                            </Button>
                                                        )}
                                                        
                                                        {/* Override Buttons */}
                                                        {approvalPermissions[approval.id]?.canOverride && (() => {
                                                            const currentStatus = (approval.salary_advance_details?.status || approval.status || '').toUpperCase();
                                                            return (
                                                                <>
                                                                    {/* If fully approved → show reject override; if rejected → show approve override; if pending → show both */}
                                                                    {currentStatus !== 'APPROVED' && (
                                                                        <Button
                                                                            size="sm"
                                                                            variant="outline-success"
                                                                            onClick={() => handleOverrideAction(approval, 'approve')}
                                                                            title="Override: Approve"
                                                                        >
                                                                            <IconifyIcon icon="solar:shield-check-linear" />
                                                                            <span className="ms-1 d-none d-lg-inline">Override Approve</span>
                                                                        </Button>
                                                                    )}
                                                                    {currentStatus !== 'REJECTED' && (
                                                                        <Button
                                                                            size="sm"
                                                                            variant="outline-danger"
                                                                            onClick={() => handleOverrideAction(approval, 'reject')}
                                                                            title="Override: Reject"
                                                                        >
                                                                            <IconifyIcon icon="solar:shield-warning-linear" />
                                                                            <span className="ms-1 d-none d-lg-inline">Override Reject</span>
                                                                        </Button>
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
                                        <Button
                                            size="sm"
                                            variant="outline-primary"
                                            disabled={currentPage === 1}
                                            onClick={() => setCurrentPage(prev => prev - 1)}
                                        >
                                            Previous
                                        </Button>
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
                                                <Button
                                                    key={pageNum}
                                                    size="sm"
                                                    variant={currentPage === pageNum ? 'primary' : 'outline-primary'}
                                                    onClick={() => setCurrentPage(pageNum)}
                                                >
                                                    {pageNum}
                                                </Button>
                                            );
                                        })}
                                        <Button
                                            size="sm"
                                            variant="outline-primary"
                                            disabled={currentPage === totalPages}
                                            onClick={() => setCurrentPage(prev => prev + 1)}
                                        >
                                            Next
                                        </Button>
                                    </div>
                                </Col>
                            </Row>
                        </CardFooter>
                    )}
                </Card>

                {/* Approval/Rejection Modal */}
                <Modal show={showApprovalModal} onHide={() => setShowApprovalModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon
                                icon={approvalAction === 'approve' ? 'solar:check-circle-bold-duotone' : 'solar:close-circle-bold-duotone'}
                                className="me-2"
                            />
                            {approvalAction === 'approve' ? 'Approve' : 'Reject'} Salary Advance Request
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {modalError && (
                            <Alert variant="danger" dismissible onClose={() => setModalError('')}>
                                {modalError}
                            </Alert>
                        )}

                        {selectedApproval && (
                            <div className="mb-4">
                                <h6 className="mb-3">Advance Request Information</h6>
                                <Card className="border">
                                    <CardBody>
                                        <Row>
                                            <Col md={6}>
                                                <Table size="sm" borderless>
                                                    <tbody>
                                                        <tr>
                                                            <td className="fw-bold" style={{ width: '50%' }}>Employee:</td>
                                                            <td>{selectedApproval.salary_advance_details?.employee_full_name}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="fw-bold">Employee ID:</td>
                                                            <td>{selectedApproval.salary_advance_details?.employee_id}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="fw-bold">Company:</td>
                                                            <td>{selectedApproval.company_name}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="fw-bold">Layer:</td>
                                                            <td>
                                                                <Badge bg="primary">
                                                                    Layer {selectedApproval.layer_order}
                                                                </Badge>
                                                            </td>
                                                        </tr>
                                                    </tbody>
                                                </Table>
                                            </Col>
                                            <Col md={6}>
                                                <Table size="sm" borderless>
                                                    <tbody>
                                                        <tr>
                                                            <td className="fw-bold" style={{ width: '50%' }}>Advance Amount:</td>
                                                            <td className="text-success fw-bold">৳{formatCurrency(selectedApproval.salary_advance_details?.advance_amount)}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="fw-bold">Advance Date:</td>
                                                            <td>{selectedApproval.salary_advance_details?.advance_date}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="fw-bold">Total Recovered:</td>
                                                            <td>৳{formatCurrency(selectedApproval.salary_advance_details?.total_recovered)}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="fw-bold">Remaining:</td>
                                                            <td className="text-warning fw-bold">৳{formatCurrency(selectedApproval.salary_advance_details?.remaining_balance)}</td>
                                                        </tr>
                                                    </tbody>
                                                </Table>
                                            </Col>
                                        </Row>
                                        {selectedApproval.salary_advance_details?.reason && (
                                            <div className="mt-3 pt-3 border-top">
                                                <strong>Reason:</strong>
                                                <p className="mt-2 mb-0">{selectedApproval.salary_advance_details.reason}</p>
                                            </div>
                                        )}
                                        {selectedApproval.salary_advance_details?.remarks && (
                                            <div className="mt-3 pt-3 border-top">
                                                <strong>Remarks:</strong>
                                                <p className="mt-2 mb-0">{selectedApproval.salary_advance_details.remarks}</p>
                                            </div>
                                        )}
                                    </CardBody>
                                </Card>
                            </div>
                        )}

                        <Form.Group className="mb-3">
                            <Form.Label className="fw-bold">
                                {approvalAction === 'approve' ? 'Approval Comments' : 'Rejection Reason'}
                                {approvalAction === 'reject' && <span className="text-danger"> *</span>}
                            </Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={4}
                                value={comments}
                                onChange={(e) => setComments(e.target.value)}
                                placeholder={
                                    approvalAction === 'reject' 
                                        ? 'Please provide a reason for rejection' 
                                        : 'Optional comments about this approval'
                                }
                                required={approvalAction === 'reject'}
                            />
                            <Form.Text className="text-muted">
                                {approvalAction === 'approve' 
                                    ? 'Optional: Add any comments or notes about this approval'
                                    : 'Required: Explain why this request is being rejected'}
                            </Form.Text>
                        </Form.Group>

                        {approvalAction === 'approve' && (
                            <Alert variant="info">
                                <IconifyIcon icon="solar:info-circle-bold-duotone" className="me-2" />
                                <strong>Note:</strong> Approving this request will move it to the next stage in the approval workflow.
                            </Alert>
                        )}

                        {approvalAction === 'reject' && (
                            <Alert variant="warning">
                                <IconifyIcon icon="solar:danger-triangle-bold-duotone" className="me-2" />
                                <strong>Warning:</strong> Rejecting this request will stop the approval process and the employee will need to create a new request.
                            </Alert>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowApprovalModal(false)} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button
                            variant={approvalAction === 'approve' ? 'success' : 'danger'}
                            onClick={handleSubmitApproval}
                            disabled={submitting || (approvalAction === 'reject' && !comments.trim())}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Processing...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon
                                        icon={approvalAction === 'approve' ? 'solar:check-circle-bold-duotone' : 'solar:close-circle-bold-duotone'}
                                        className="me-2"
                                    />
                                    {approvalAction === 'approve' ? 'Approve Request' : 'Reject Request'}
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Edit Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-bold-duotone" className="me-2" />
                            Edit Salary Advance Request
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {modalError && (
                            <Alert variant="danger" dismissible onClose={() => setModalError('')}>
                                {modalError}
                            </Alert>
                        )}

                        {selectedApproval && (
                            <>
                                <div className="mb-3">
                                    <strong>Employee:</strong> {selectedApproval.salary_advance_details?.employee_full_name}
                                    <br />
                                    <small className="text-muted">ID: {selectedApproval.salary_advance_details?.employee_id}</small>
                                </div>

                                <Form.Group className="mb-3">
                                    <Form.Label className="fw-bold">Advance Amount <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        step="0.01"
                                        value={editFormData.advance_amount}
                                        onChange={(e) => setEditFormData({...editFormData, advance_amount: e.target.value})}
                                        placeholder="Enter advance amount"
                                        required
                                    />
                                </Form.Group>

                                <Form.Group className="mb-3">
                                    <Form.Label className="fw-bold">Advance Date <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="date"
                                        value={editFormData.advance_date}
                                        onChange={(e) => setEditFormData({...editFormData, advance_date: e.target.value})}
                                        required
                                    />
                                </Form.Group>

                                <Form.Group className="mb-3">
                                    <Form.Label className="fw-bold">Reason</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={3}
                                        value={editFormData.reason}
                                        onChange={(e) => setEditFormData({...editFormData, reason: e.target.value})}
                                        placeholder="Enter reason for advance"
                                    />
                                </Form.Group>

                                <Form.Group className="mb-3">
                                    <Form.Label className="fw-bold">Remarks</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={2}
                                        value={editFormData.remarks}
                                        onChange={(e) => setEditFormData({...editFormData, remarks: e.target.value})}
                                        placeholder="Additional remarks"
                                    />
                                </Form.Group>
                            </>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowEditModal(false)} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleSubmitEdit}
                            disabled={submitting || !editFormData.advance_amount || !editFormData.advance_date}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:diskette-bold-duotone" className="me-2" />
                                    Update
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Override Modal */}
                <Modal show={showOverrideModal} onHide={() => setShowOverrideModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:shield-check-bold-duotone" className="me-2" />
                            Override Salary Advance Request
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {modalError && (
                            <Alert variant="danger" dismissible onClose={() => setModalError('')}>
                                {modalError}
                            </Alert>
                        )}

                        {selectedApproval && (
                            <>
                                <Alert variant="warning">
                                    <IconifyIcon icon="solar:danger-triangle-bold-duotone" className="me-2" />
                                    <strong>Override Action:</strong> You are about to {overrideAction === 'approve' ? 'approve' : 'reject'} this request regardless of its current status.
                                </Alert>

                                <div className="mb-4">
                                    <h6 className="mb-3">Request Information</h6>
                                    <Card className="border">
                                        <CardBody>
                                            <Row>
                                                <Col md={6}>
                                                    <Table size="sm" borderless>
                                                        <tbody>
                                                            <tr>
                                                                <td className="fw-bold" style={{ width: '50%' }}>Employee:</td>
                                                                <td>{selectedApproval.salary_advance_details?.employee_full_name}</td>
                                                            </tr>
                                                            <tr>
                                                                <td className="fw-bold">Employee ID:</td>
                                                                <td>{selectedApproval.salary_advance_details?.employee_id}</td>
                                                            </tr>
                                                            <tr>
                                                                <td className="fw-bold">Current Status:</td>
                                                                <td>
                                                                    <Badge bg={getStatusBadge(selectedApproval.status)}>
                                                                        {selectedApproval.status}
                                                                    </Badge>
                                                                </td>
                                                            </tr>
                                                        </tbody>
                                                    </Table>
                                                </Col>
                                                <Col md={6}>
                                                    <Table size="sm" borderless>
                                                        <tbody>
                                                            <tr>
                                                                <td className="fw-bold" style={{ width: '50%' }}>Amount:</td>
                                                                <td className="text-success fw-bold">৳{formatCurrency(selectedApproval.salary_advance_details?.advance_amount)}</td>
                                                            </tr>
                                                            <tr>
                                                                <td className="fw-bold">Date:</td>
                                                                <td>{selectedApproval.salary_advance_details?.advance_date}</td>
                                                            </tr>
                                                            <tr>
                                                                <td className="fw-bold">Override Action:</td>
                                                                <td>
                                                                    <Badge bg={overrideAction === 'approve' ? 'success' : 'danger'}>
                                                                        {overrideAction === 'approve' ? 'APPROVE' : 'REJECT'}
                                                                    </Badge>
                                                                </td>
                                                            </tr>
                                                        </tbody>
                                                    </Table>
                                                </Col>
                                            </Row>
                                        </CardBody>
                                    </Card>
                                </div>

                                <Form.Group className="mb-3">
                                    <Form.Label className="fw-bold">
                                        Override Comments <span className="text-danger">*</span>
                                    </Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={4}
                                        value={comments}
                                        onChange={(e) => setComments(e.target.value)}
                                        placeholder="Please provide detailed comments for this override action"
                                        required
                                    />
                                    <Form.Text className="text-muted">
                                        Required: Explain why you are overriding the current status
                                    </Form.Text>
                                </Form.Group>
                            </>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowOverrideModal(false)} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button
                            variant={overrideAction === 'approve' ? 'success' : 'danger'}
                            onClick={handleSubmitOverride}
                            disabled={submitting || !comments.trim()}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Processing...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:shield-check-bold-duotone" className="me-2" />
                                    {overrideAction === 'approve' ? 'Override & Approve' : 'Override & Reject'}
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Details Modal */}
                <Modal show={showDetailsModal} onHide={() => setShowDetailsModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-text-bold-duotone" className="me-2" />
                            Salary Advance Request Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedApproval && (
                            <div>
                                {/* Employee and Advance Information */}
                                <Row className="mb-4">
                                    <Col md={6}>
                                        <Card className="h-100 border">
                                            <CardBody>
                                                <h6 className="mb-3">
                                                    <IconifyIcon icon="solar:user-id-bold-duotone" className="me-2" />
                                                    Employee Information
                                                </h6>
                                                <Table size="sm" bordered>
                                                    <tbody>
                                                        <tr>
                                                            <td className="fw-bold bg-light" style={{ width: '40%' }}>Name</td>
                                                            <td>{selectedApproval.salary_advance_details?.employee_full_name}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="fw-bold bg-light">Employee ID</td>
                                                            <td>{selectedApproval.salary_advance_details?.employee_id}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="fw-bold bg-light">Company</td>
                                                            <td>{selectedApproval.company_name}</td>
                                                        </tr>
                                                    </tbody>
                                                </Table>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                    <Col md={6}>
                                        <Card className="h-100 border">
                                            <CardBody>
                                                <h6 className="mb-3">
                                                    <IconifyIcon icon="solar:wallet-money-bold-duotone" className="me-2" />
                                                    Advance Details
                                                </h6>
                                                <Table size="sm" bordered>
                                                    <tbody>
                                                        <tr>
                                                            <td className="fw-bold bg-light" style={{ width: '40%' }}>Amount</td>
                                                            <td className="text-success fw-bold">৳{formatCurrency(selectedApproval.salary_advance_details?.advance_amount)}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="fw-bold bg-light">Advance Date</td>
                                                            <td>{selectedApproval.salary_advance_details?.advance_date}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="fw-bold bg-light">Total Recovered</td>
                                                            <td>৳{formatCurrency(selectedApproval.salary_advance_details?.total_recovered)}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="fw-bold bg-light">Remaining</td>
                                                            <td className="text-warning fw-bold">৳{formatCurrency(selectedApproval.salary_advance_details?.remaining_balance)}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="fw-bold bg-light">Status</td>
                                                            <td>
                                                                <Badge bg={getStatusBadge(selectedApproval.status)}>
                                                                    {selectedApproval.status}
                                                                </Badge>
                                                            </td>
                                                        </tr>
                                                    </tbody>
                                                </Table>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                </Row>

                                {/* Reason and Remarks */}
                                {(selectedApproval.salary_advance_details?.reason || selectedApproval.salary_advance_details?.remarks) && (
                                    <Card className="mb-3 border-info">
                                        <CardBody>
                                            <h6 className="mb-3">
                                                <IconifyIcon icon="solar:document-text-bold-duotone" className="me-2" />
                                                Additional Information
                                            </h6>
                                            {selectedApproval.salary_advance_details?.reason && (
                                                <div className="mb-3">
                                                    <strong className="text-primary">Reason:</strong>
                                                    <p className="mt-2 mb-0 bg-light p-3 rounded">{selectedApproval.salary_advance_details.reason}</p>
                                                </div>
                                            )}
                                            {selectedApproval.salary_advance_details?.remarks && (
                                                <div>
                                                    <strong className="text-primary">Remarks:</strong>
                                                    <p className="mt-2 mb-0 bg-light p-3 rounded">{selectedApproval.salary_advance_details.remarks}</p>
                                                </div>
                                            )}
                                        </CardBody>
                                    </Card>
                                )}

                                {/* Approval Layers */}
                                {selectedApproval.approvals && selectedApproval.approvals.length > 0 && (
                                    <Card className="mb-3 border">
                                        <CardBody>
                                            <h6 className="mb-3">
                                                <IconifyIcon icon="solar:layers-minimalistic-broken" className="me-2" />
                                                Approval Workflow
                                            </h6>
                                            <div className="table-responsive">
                                                <Table size="sm" bordered hover>
                                                    <thead className="bg-light">
                                                        <tr>
                                                            <th>Layer</th>
                                                            <th>Type</th>
                                                            <th>All Signatories</th>
                                                            <th>Status</th>
                                                            <th>Action By</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {selectedApproval.approvals.map((layer, idx) => (
                                                            <tr key={idx}>
                                                                <td>
                                                                    <Badge bg="primary">{layer.layer_name}</Badge>
                                                                </td>
                                                                <td>
                                                                    <small>{layer.layer_type}</small>
                                                                </td>
                                                                <td>
                                                                    <div className="d-flex flex-wrap gap-1">
                                                                        {layer.all_signatories?.map((sig, sigIdx) => (
                                                                            <Badge key={sigIdx} bg="info" className="mb-1">
                                                                                {sig.employee_name}
                                                                                <br />
                                                                                <small className="fw-normal">{sig.designation}</small>
                                                                            </Badge>
                                                                        ))}
                                                                    </div>
                                                                    <small className="text-muted d-block mt-1">
                                                                        Total: {layer.total_signatories} signator{layer.total_signatories !== 1 ? 'ies' : 'y'}
                                                                    </small>
                                                                </td>
                                                                <td>
                                                                    <Badge bg={getStatusBadge(layer.layer_status)}>
                                                                        {layer.layer_status}
                                                                    </Badge>
                                                                </td>
                                                                <td>
                                                                    <small>{layer.action_by?.employee_name || 'Pending'} ({layer.action_by?.employee_id || '-'})</small>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </Table>
                                            </div>
                                        </CardBody>
                                    </Card>
                                )}

                                {/* Comments History */}
                                {selectedApproval.comments && Object.keys(selectedApproval.comments).length > 0 && (
                                    <Card className="mb-3 border">
                                        <CardBody>
                                            <h6 className="mb-3">
                                                <IconifyIcon icon="solar:chat-line-broken" className="me-2" />
                                                Comments History
                                            </h6>
                                            <div className="bg-light p-3 rounded">
                                                {Object.entries(selectedApproval.comments).map(([timestamp, comment], idx) => (
                                                    <div key={idx} className={`mb-2 ${idx < Object.entries(selectedApproval.comments).length - 1 ? 'pb-2 border-bottom' : ''}`}>
                                                        <small className="text-muted d-block mb-1">{timestamp}</small>
                                                        <div>{comment}</div>
                                                    </div>
                                                ))}
                                            </div>
                                        </CardBody>
                                    </Card>
                                )}

                                {/* Status Badge */}
                                <div className="text-center mt-4">
                                    <Badge bg={getStatusBadge(selectedApproval.status)} className="fs-5 px-4 py-2">
                                        Current Status: {selectedApproval.status}
                                    </Badge>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowDetailsModal(false)}>
                            Close
                        </Button>
                        {(approvalPermissions[selectedApproval?.id]?.canUpdate || approvalPermissions[selectedApproval?.id]?.canOverride) && (
                            <Button
                                variant="info"
                                onClick={() => {
                                    setShowDetailsModal(false);
                                    handleEditAction(selectedApproval);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-bold-duotone" className="me-2" />
                                Edit
                            </Button>
                        )}

                        {/* Normal approve/reject when pending and it's your turn */}
                        {selectedApproval?.status === 'Pending' && approvalPermissions[selectedApproval?.id]?.canApproveReject && (
                            <>
                                {uiPermissions.canApprove && (
                                    <Button variant="success" onClick={() => { setShowDetailsModal(false); handleApprovalAction(selectedApproval, 'approve'); }}>
                                        <IconifyIcon icon="solar:check-circle-bold-duotone" className="me-2" />
                                        Approve
                                    </Button>
                                )}
                                {uiPermissions.canReject && (
                                    <Button variant="danger" onClick={() => { setShowDetailsModal(false); handleApprovalAction(selectedApproval, 'reject'); }}>
                                        <IconifyIcon icon="solar:close-circle-bold-duotone" className="me-2" />
                                        Reject
                                    </Button>
                                )}
                            </>
                        )}

                        {/* Override for highest layer */}
                        {approvalPermissions[selectedApproval?.id]?.canOverride && (() => {
                            const currentStatus = (selectedApproval?.salary_advance_details?.status || selectedApproval?.status || '').toUpperCase();
                            return (
                                <>
                                    {currentStatus !== 'APPROVED' && (
                                        <Button variant="warning" onClick={() => { setShowDetailsModal(false); handleOverrideAction(selectedApproval, 'approve'); }}>
                                            Override Approve
                                        </Button>
                                    )}
                                    {currentStatus !== 'REJECTED' && (
                                        <Button variant="outline-danger" onClick={() => { setShowDetailsModal(false); handleOverrideAction(selectedApproval, 'reject'); }}>
                                            Override Reject
                                        </Button>
                                    )}
                                </>
                            );
                        })()}
                    </Modal.Footer>
                </Modal>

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
}

export default SalaryAdvanceApproval;