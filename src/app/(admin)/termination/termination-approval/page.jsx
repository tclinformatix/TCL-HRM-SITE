'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';

const TerminationApprovalPage = () => {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000';
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // States
    const [approvals, setApprovals] = useState([]);
    const [terminations, setTerminations] = useState([]);
    const [resignations, setResignations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);

    // Modal states
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showActionModal, setShowActionModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [selectedApproval, setSelectedApproval] = useState(null);
    const [actionType, setActionType] = useState(''); // approve, reject, reverse

    // Form states
    const [createData, setCreateData] = useState({
        employee_resignation_id: '',
        company_termination_id: ''
    });
    const [actionComments, setActionComments] = useState('');
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Filter states
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [typeFilter, setTypeFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Options
    const APPROVAL_STATUS_CHOICES = [
        { value: 'pending', label: 'Pending' },
        { value: 'approved', label: 'Approved' },
        { value: 'rejected', label: 'Rejected' }
    ];

    const APPROVAL_TYPE_CHOICES = [
        { value: 'department_head', label: 'Department Head' },
        { value: 'hr', label: 'HR Department' },
        { value: 'management', label: 'Management' },
        { value: 'employee_agreement', label: 'Employee Agreement' }
    ];

    // Helper functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    const getStatusBadge = (status) => {
        const statusConfig = {
            'pending': 'warning',
            'approved': 'success',
            'rejected': 'danger'
        };
        return statusConfig[status] || 'secondary';
    };

    const getTypeBadge = (type) => {
        const typeConfig = {
            'department_head': 'primary',
            'hr': 'info',
            'management': 'success',
            'employee_agreement': 'secondary'
        };
        return typeConfig[type] || 'secondary';
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        try {
            return new Date(dateString).toLocaleDateString('en-US', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        } catch {
            return 'Invalid Date';
        }
    };

    // API Functions
    const fetchApprovals = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/termination-approval/get-all-approvals/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                const approvals = Array.isArray(data) ? data : (data.results || data.data || []);
                setApprovals(approvals);
            } else {
                throw new Error('Failed to fetch approvals');
            }
        } catch (error) {
            console.error('Error fetching approvals:', error);
            showAlert('Failed to fetch approvals', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchTerminations = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/company-resignation/all-company-resignations/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                const terminations = Array.isArray(data) ? data : (data.results || data.data || []);
                setTerminations(terminations);
            }
        } catch (error) {
            console.error('Error fetching terminations:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchResignations = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employee-resignations/all-resignation-requests/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                const resignations = Array.isArray(data) ? data : (data.results || data.data || []);
                setResignations(resignations);
            }
        } catch (error) {
            console.error('Error fetching resignations:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchInitialData = useCallback(async () => {
        try {
            setLoading(true);
            await Promise.all([fetchApprovals(), fetchTerminations(), fetchResignations()]);
        } catch (error) {
            console.error('Error fetching initial data:', error);
            showAlert('Failed to load data', 'danger');
        } finally {
            setLoading(false);
        }
    }, [fetchApprovals, fetchTerminations, fetchResignations, showAlert]);

    // Effects
    useEffect(() => {
        fetchInitialData();
    }, [fetchInitialData]);

    // CRUD Operations
    const handleCreateWorkflow = async () => {
        if (!createData.employee_resignation_id && !createData.company_termination_id) {
            showAlert('Please select either Employee Resignation or Company Termination', 'danger');
            return;
        }

        setActionLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/termination-approval/create/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(createData),
            });

            if (response.ok) {
                setShowCreateModal(false);
                setCreateData({ employee_resignation_id: '', company_termination_id: '' });
                await fetchApprovals();
                showAlert('Approval workflow created successfully!', 'success');
            } else {
                const errorData = await response.json();
                showAlert(errorData.message || 'Failed to create workflow', 'danger');
            }
        } catch (error) {
            showAlert('Failed to create workflow', 'danger');
        } finally {
            setActionLoading(false);
        }
    };

    const handleApprovalAction = async () => {
        if (!selectedApproval || !actionType) return;

        let endpoint = '';
        switch (actionType) {
            case 'approve':
                endpoint = `${API_BASE_URL}/api/employee/termination-approval/${selectedApproval.id}/approve/`;
                break;
            case 'reject':
                endpoint = `${API_BASE_URL}/api/employee/termination-approval/${selectedApproval.id}/reject/`;
                break;
            case 'reverse':
                endpoint = `${API_BASE_URL}/api/employee/termination-approval/${selectedApproval.id}/reverse/`;
                break;
            default:
                return;
        }

        setActionLoading(true);
        try {
            const response = await fetch(endpoint, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify({ comments: actionComments }),
            });

            if (response.ok) {
                setShowActionModal(false);
                setActionComments('');
                setSelectedApproval(null);
                setActionType('');
                await fetchApprovals();
                showAlert(`Approval ${actionType}d successfully!`, 'success');
            } else {
                const errorData = await response.json();
                showAlert(errorData.message || `Failed to ${actionType} approval`, 'danger');
            }
        } catch (error) {
            showAlert(`Failed to ${actionType} approval`, 'danger');
        } finally {
            setActionLoading(false);
        }
    };

    // Modal Handlers
    const handleActionClick = (approval, action) => {
        setSelectedApproval(approval);
        setActionType(action);
        setActionComments('');
        setShowActionModal(true);
    };

    const handleViewClick = (approval) => {
        setSelectedApproval(approval);
        setShowViewModal(true);
    };

    // Filtering
    const filteredApprovals = useMemo(() => {
        return approvals.filter(approval => {
            const matchesSearch = searchTerm === '' ||
                (approval.employee_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                (approval.employee_id || '').toLowerCase().includes(searchTerm.toLowerCase());

            const matchesStatus = statusFilter === '' || approval.approval_status === statusFilter;
            const matchesType = typeFilter === '' || approval.approval_type === typeFilter;

            return matchesSearch && matchesStatus && matchesType;
        });
    }, [approvals, searchTerm, statusFilter, typeFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredApprovals.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentApprovals = filteredApprovals.slice(startIndex, endIndex);

    const getTypeLabel = (type) => {
        const typeObj = APPROVAL_TYPE_CHOICES.find(t => t.value === type);
        return typeObj ? typeObj.label : type;
    };

    if (loading) {
        return (
            <>
                <PageTitle subName="Employee Management" title="Termination Approvals" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading approvals...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <>
            <PageTitle subName="Employee Management" title="Termination Approvals" />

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

            <Row>
                <Col xl={12}>
                    <Card>
                        <CardHeader className="border-bottom">
                            <div className="d-flex justify-content-between align-items-center mb-3">
                                <CardTitle as={'h4'} className="mb-0">Termination Approvals</CardTitle>
                                <div className="d-flex gap-2 align-items-center">
                                    <Button variant="primary" size="sm" onClick={() => setShowCreateModal(true)}>
                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                        Create Workflow
                                    </Button>
                                    <Badge bg="info" className="fs-12">
                                        Total: {approvals.length}
                                    </Badge>
                                </div>
                            </div>

                            {/* Filters */}
                            <Row className="g-3">
                                <Col md={4}>
                                    <InputGroup>
                                        <InputGroup.Text>
                                            <IconifyIcon icon="solar:magnifer-broken" />
                                        </InputGroup.Text>
                                        <Form.Control
                                            type="text"
                                            placeholder="Search approvals..."
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                        />
                                    </InputGroup>
                                </Col>
                                <Col md={3}>
                                    <Form.Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                                        <option value="">All Status</option>
                                        {APPROVAL_STATUS_CHOICES.map(status => (
                                            <option key={status.value} value={status.value}>{status.label}</option>
                                        ))}
                                    </Form.Select>
                                </Col>
                                <Col md={3}>
                                    <Form.Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
                                        <option value="">All Types</option>
                                        {APPROVAL_TYPE_CHOICES.map(type => (
                                            <option key={type.value} value={type.value}>{type.label}</option>
                                        ))}
                                    </Form.Select>
                                </Col>
                                <Col md={2}>
                                    <Button
                                        variant="outline-secondary"
                                        className="w-100"
                                        onClick={() => {
                                            setSearchTerm('');
                                            setStatusFilter('');
                                            setTypeFilter('');
                                        }}
                                    >
                                        Clear
                                    </Button>
                                </Col>
                            </Row>
                        </CardHeader>

                        <CardBody className="p-0">
                            {currentApprovals.length === 0 ? (
                                <div className="text-center py-5">
                                    <IconifyIcon icon="solar:check-circle-broken" className="fs-48 text-muted mb-3" />
                                    <h5 className="text-muted">No Approvals Found</h5>
                                    <p className="text-muted mb-3">Get started by creating an approval workflow</p>
                                    <Button variant="primary" onClick={() => setShowCreateModal(true)}>
                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                        Create Workflow
                                    </Button>
                                </div>
                            ) : (
                                <div className="table-responsive">
                                    <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                        <thead className="bg-light-subtle">
                                            <tr>
                                                <th style={{ width: '50px' }}>#</th>
                                                <th>Employee</th>
                                                <th>Type</th>
                                                <th>Approval Type</th>
                                                <th>Status</th>
                                                <th>Sequence</th>
                                                <th>Approved By</th>
                                                <th style={{ width: '150px' }}>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {currentApprovals.map((approval, idx) => (
                                                <tr key={approval.id || idx}>
                                                    <td>{startIndex + idx + 1}</td>
                                                    <td>
                                                        <div className="d-flex align-items-center gap-2">
                                                            <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                <IconifyIcon icon="solar:user-broken" className="text-primary fs-18" />
                                                            </div>
                                                            <div>
                                                                <span className="text-dark fw-medium fs-15">
                                                                    {approval.employee_name}
                                                                </span>
                                                                <div className="small text-muted">
                                                                    ID: {approval.employee_id}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <Badge bg="info" className="fs-12">
                                                            {approval.termination_type}
                                                        </Badge>
                                                    </td>
                                                    <td>
                                                        <Badge bg={getTypeBadge(approval.approval_type)} className="fs-12">
                                                            {getTypeLabel(approval.approval_type)}
                                                        </Badge>
                                                    </td>
                                                    <td>
                                                        <Badge bg={getStatusBadge(approval.approval_status)} className="fs-12">
                                                            {approval.approval_status_display || approval.approval_status}
                                                        </Badge>
                                                    </td>
                                                    <td>
                                                        <Badge bg="secondary" className="fs-12">
                                                            {approval.sequence_order}
                                                        </Badge>
                                                    </td>
                                                    <td>
                                                        <span className="text-muted fs-13">
                                                            {approval.approved_by_name || 'N/A'}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        <div className="d-flex gap-1">
                                                            <Button
                                                                variant="light"
                                                                size="sm"
                                                                title="View"
                                                                onClick={() => handleViewClick(approval)}
                                                            >
                                                                <IconifyIcon icon="solar:eye-broken" className="fs-16" />
                                                            </Button>
                                                            {approval.approval_status === 'pending' && (
                                                                <>
                                                                    <Button
                                                                        variant="soft-success"
                                                                        size="sm"
                                                                        title="Approve"
                                                                        onClick={() => handleActionClick(approval, 'approve')}
                                                                    >
                                                                        <IconifyIcon icon="solar:check-circle-broken" className="fs-16" />
                                                                    </Button>
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        title="Reject"
                                                                        onClick={() => handleActionClick(approval, 'reject')}
                                                                    >
                                                                        <IconifyIcon icon="solar:close-circle-broken" className="fs-16" />
                                                                    </Button>
                                                                </>
                                                            )}
                                                            {approval.approval_status !== 'pending' && (
                                                                <Button
                                                                    variant="soft-warning"
                                                                    size="sm"
                                                                    title="Reverse"
                                                                    onClick={() => handleActionClick(approval, 'reverse')}
                                                                >
                                                                    <IconifyIcon icon="solar:refresh-broken" className="fs-16" />
                                                                </Button>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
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
                                    <nav>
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
                                                let pageNum = i + 1;
                                                if (totalPages > 5) {
                                                    if (currentPage <= 3) pageNum = i + 1;
                                                    else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                                                    else pageNum = currentPage - 2 + i;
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

            {/* Create Workflow Modal */}
            <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} size="md" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                        Create Approval Workflow
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form>
                        <Form.Group className="mb-3">
                            <Form.Label>Employee Resignation</Form.Label>
                            <Form.Select
                                value={createData.employee_resignation_id}
                                onChange={(e) => setCreateData({
                                    ...createData,
                                    employee_resignation_id: e.target.value,
                                    company_termination_id: e.target.value ? '' : createData.company_termination_id
                                })}
                            >
                                <option value="">Select Employee Resignation</option>
                                {resignations.map(resignation => (
                                    <option key={resignation.id} value={resignation.id}>
                                        {resignation.employee_name} - {resignation.status}
                                    </option>
                                ))}
                            </Form.Select>
                        </Form.Group>
                        <div className="text-center text-muted my-2">OR</div>
                        <Form.Group className="mb-3">
                            <Form.Label>Company Termination</Form.Label>
                            <Form.Select
                                value={createData.company_termination_id}
                                onChange={(e) => setCreateData({
                                    ...createData,
                                    company_termination_id: e.target.value,
                                    employee_resignation_id: e.target.value ? '' : createData.employee_resignation_id
                                })}
                            >
                                <option value="">Select Company Termination</option>
                                {terminations.map(termination => (
                                    <option key={termination.id} value={termination.id}>
                                        {termination.employee_name} - {termination.status}
                                    </option>
                                ))}
                            </Form.Select>
                        </Form.Group>
                    </Form>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowCreateModal(false)}>Cancel</Button>
                    <Button variant="primary" onClick={handleCreateWorkflow} disabled={actionLoading}>
                        {actionLoading ? (
                            <>
                                <div className="spinner-border spinner-border-sm me-2" role="status">
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                Creating...
                            </>
                        ) : (
                            <>
                                <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                Create Workflow
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Action Modal */}
            <Modal show={showActionModal} onHide={() => setShowActionModal(false)} size="md" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon 
                            icon={actionType === 'approve' ? 'solar:check-circle-broken' : 
                                  actionType === 'reject' ? 'solar:close-circle-broken' : 'solar:refresh-broken'} 
                            className="me-2" 
                        />
                        {actionType === 'approve' ? 'Approve' : actionType === 'reject' ? 'Reject' : 'Reverse'} Approval
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedApproval && (
                        <div>
                            <div className="bg-light rounded p-3 mb-3">
                                <div className="row">
                                    <div className="col-12 mb-2">
                                        <strong>Employee:</strong> {selectedApproval.employee_name}
                                    </div>
                                    <div className="col-6 mb-2">
                                        <strong>Type:</strong> {getTypeLabel(selectedApproval.approval_type)}
                                    </div>
                                    <div className="col-6 mb-2">
                                        <strong>Current Status:</strong> 
                                        <Badge bg={getStatusBadge(selectedApproval.approval_status)} className="ms-1">
                                            {selectedApproval.approval_status}
                                        </Badge>
                                    </div>
                                </div>
                            </div>
                            <Form.Group className="mb-3">
                                <Form.Label>Comments</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    value={actionComments}
                                    onChange={(e) => setActionComments(e.target.value)}
                                    placeholder={`Add comments for ${actionType}...`}
                                />
                            </Form.Group>
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowActionModal(false)}>Cancel</Button>
                    <Button 
                        variant={actionType === 'approve' ? 'success' : actionType === 'reject' ? 'danger' : 'warning'} 
                        onClick={handleApprovalAction} 
                        disabled={actionLoading}
                    >
                        {actionLoading ? (
                            <>
                                <div className="spinner-border spinner-border-sm me-2" role="status">
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                {actionType === 'approve' ? 'Approving...' : actionType === 'reject' ? 'Rejecting...' : 'Reversing...'}
                            </>
                        ) : (
                            <>
                                <IconifyIcon 
                                    icon={actionType === 'approve' ? 'solar:check-circle-broken' : 
                                          actionType === 'reject' ? 'solar:close-circle-broken' : 'solar:refresh-broken'} 
                                    className="me-1" 
                                />
                                {actionType === 'approve' ? 'Approve' : actionType === 'reject' ? 'Reject' : 'Reverse'}
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* View Modal */}
            <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:eye-broken" className="me-2" />
                        Approval Details
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedApproval && (
                        <div>
                            <div className="text-center mb-4">
                                <div className="avatar-xl bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3">
                                    <IconifyIcon icon="solar:check-circle-broken" className="text-primary fs-48" />
                                </div>
                                <h4 className="mb-1">{selectedApproval.employee_name}</h4>
                                <p className="text-muted mb-0">Termination Approval</p>
                            </div>

                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Employee ID</label>
                                        <p className="text-muted mb-0">{selectedApproval.employee_id}</p>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Termination Type</label>
                                        <p className="text-muted mb-0">{selectedApproval.termination_type}</p>
                                    </div>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Approval Type</label>
                                        <p className="mb-0">
                                            <Badge bg={getTypeBadge(selectedApproval.approval_type)}>
                                                {getTypeLabel(selectedApproval.approval_type)}
                                            </Badge>
                                        </p>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Status</label>
                                        <p className="mb-0">
                                            <Badge bg={getStatusBadge(selectedApproval.approval_status)}>
                                                {selectedApproval.approval_status}
                                            </Badge>
                                        </p>
                                    </div>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Sequence Order</label>
                                        <p className="text-muted mb-0">{selectedApproval.sequence_order}</p>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Approved By</label>
                                        <p className="text-muted mb-0">{selectedApproval.approved_by_name || 'N/A'}</p>
                                    </div>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Approval Date</label>
                                        <p className="text-muted mb-0">{formatDate(selectedApproval.approval_date)}</p>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Required</label>
                                        <p className="mb-0">
                                            <Badge bg={selectedApproval.is_required ? 'success' : 'secondary'}>
                                                {selectedApproval.is_required ? 'Yes' : 'No'}
                                            </Badge>
                                        </p>
                                    </div>
                                </Col>
                            </Row>

                            {selectedApproval.comments && (
                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Comments</label>
                                    <p className="text-muted mb-0">{selectedApproval.comments}</p>
                                </div>
                            )}
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowViewModal(false)}>Close</Button>
                </Modal.Footer>
            </Modal>
        </>
    );
};

export default TerminationApprovalPage;