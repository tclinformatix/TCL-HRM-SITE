// leave-approval/components/LeaveApprovalComponent.jsx
// leave-approval/components/LeaveApprovalComponent.jsx
'use client';

import { Button, Card, Col, Row, Form, Modal, InputGroup, Alert, Badge, Table, Tabs, Tab } from 'react-bootstrap';
import { useState, useEffect, useMemo } from 'react';

const LeaveApprovalComponent = () => {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000';
    
    // State management
    const [API_TOKEN, setApiToken] = useState('');
    const [approvals, setApprovals] = useState([]);
    const [pendingApprovals, setPendingApprovals] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('all');
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [employeeFilter, setEmployeeFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal states
    const [showApproveModal, setShowApproveModal] = useState(false);
    const [showRejectModal, setShowRejectModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);

    // Form states
    const [selectedApproval, setSelectedApproval] = useState(null);
    const [comments, setComments] = useState('');
    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Initialize API token on client side
    useEffect(() => {
        const initializeToken = () => {
            if (typeof window !== 'undefined') {
                try {
                    const token = localStorage.getItem('access_token') || '';
                    setApiToken(token);
                } catch (error) {
                    console.error('Error accessing localStorage:', error);
                    setApiToken('');
                }
            }
        };

        const timeout = setTimeout(initializeToken, 50);
        return () => clearTimeout(timeout);
    }, []);

    // Fetch data when token is available
    useEffect(() => {
        if (API_TOKEN) {
            fetchApprovals();
            fetchPendingApprovals();
            fetchEmployees();
        } else {
            setLoading(false);
        }
    }, [API_TOKEN]);

    // API Functions
    const fetchApprovals = async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/approvals/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                const approvalList = Array.isArray(data) ? data : (data.results || data.data || []);
                setApprovals(approvalList);
            } else {
                console.error('Failed to fetch leave approvals:', response.status);
                setApprovals([]);
                if (response.status !== 401) {
                    showAlert('Failed to fetch leave approvals', 'danger');
                }
            }
        } catch (error) {
            console.error('Error fetching leave approvals:', error);
            setApprovals([]);
            showAlert('Error connecting to server', 'danger');
        } finally {
            setLoading(false);
        }
    };

    const fetchPendingApprovals = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/approvals/pending-approvals/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                const pendingList = Array.isArray(data) ? data : (data.results || data.data || []);
                setPendingApprovals(pendingList);
            } else {
                console.error('Failed to fetch pending approvals:', response.status);
                setPendingApprovals([]);
            }
        } catch (error) {
            console.error('Error fetching pending approvals:', error);
            setPendingApprovals([]);
        }
    };

    const fetchEmployees = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                let employees = [];
                if (Array.isArray(data)) {
                    employees = data;
                } else if (data.results && Array.isArray(data.results)) {
                    employees = data.results;
                } else if (data.data && Array.isArray(data.data)) {
                    employees = data.data;
                } else if (data.employees && Array.isArray(data.employees)) {
                    employees = data.employees;
                } else if (data.employee_list && Array.isArray(data.employee_list)) {
                    employees = data.employee_list;
                }
                setEmployees(employees);
            } else {
                console.error('Failed to fetch employees:', response.status);
                setEmployees([]);
            }
        } catch (error) {
            console.error('Error fetching employees:', error);
            setEmployees([]);
        }
    };

    const approveRequest = async (approvalId, comments) => {
        const response = await fetch(`${API_BASE_URL}/api/service_leave_management/approvals/${approvalId}/approve/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify({ comments: comments || 'Approved' }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            let errorData;
            try {
                errorData = JSON.parse(errorText);
            } catch {
                errorData = { error: errorText };
            }
            throw new Error(errorData.error || errorData.detail || `Failed to approve request (${response.status})`);
        }

        return response.json();
    };
    
    const rejectRequest = async (approvalId, comments) => {
        const response = await fetch(`${API_BASE_URL}/api/service_leave_management/approvals/${approvalId}/reject/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify({ comments }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            let errorData;
            try {
                errorData = JSON.parse(errorText);
            } catch {
                errorData = { error: errorText };
            }
            throw new Error(errorData.error || errorData.detail || `Failed to reject request (${response.status})`);
        }

        return response.json();
    };

    // Helper Functions
    const showAlert = (message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    };

    const resetForm = () => {
        setComments('');
        setFormErrors({});
        setSelectedApproval(null);
    };

    const validateRejectForm = () => {
        const errors = {};
        if (!comments.trim()) {
            errors.comments = 'Rejection reason is required';
        }
        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // Helper function to safely get nested values
    const safeGet = (obj, path, defaultValue = 'N/A') => {
        try {
            const value = path.split('.').reduce((current, key) => current?.[key], obj);
            return value !== null && value !== undefined ? value : defaultValue;
        } catch {
            return defaultValue;
        }
    };

    // Modal Handlers
    const handleApproveClick = (approval) => {
        setSelectedApproval(approval);
        setComments('');
        setFormErrors({});
        setShowApproveModal(true);
    };

    const handleRejectClick = (approval) => {
        setSelectedApproval(approval);
        setComments('');
        setFormErrors({});
        setShowRejectModal(true);
    };
    
    const handleViewClick = (approval) => {
        setSelectedApproval(approval);
        setShowViewModal(true);
    };

    // Form Handlers
    const handleApproveSubmit = async () => {
        setSubmitLoading(true);
        try {
            await approveRequest(selectedApproval.id, comments);
            setShowApproveModal(false);
            resetForm();
            await fetchApprovals();
            await fetchPendingApprovals();
            showAlert('Leave request approved successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleRejectSubmit = async () => {
        if (!validateRejectForm()) return;

        setSubmitLoading(true);
        try {
            await rejectRequest(selectedApproval.id, comments);
            setShowRejectModal(false);
            resetForm();
            await fetchApprovals();
            await fetchPendingApprovals();
            showAlert('Leave request rejected successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    // Get current data based on active tab
    const getCurrentData = () => {
        return activeTab === 'pending' ? pendingApprovals : approvals;
    };

    // Filter and search
    const filteredApprovals = useMemo(() => {
        const currentData = getCurrentData();
        return currentData.filter(approval => {
            const employeeFirstName = safeGet(approval, 'leave_request.employee.employee_first_name', '').toLowerCase();
            const employeeLastName = safeGet(approval, 'leave_request.employee.employee_last_name', '').toLowerCase();
            const employeeId = safeGet(approval, 'leave_request.employee.employee_id', '').toLowerCase();
            const leaveType = safeGet(approval, 'leave_request.leave_policy.leave_type', '').toLowerCase();
            const comments = safeGet(approval, 'comments', '').toLowerCase();
            
            const matchesSearch = searchTerm === '' ||
                employeeFirstName.includes(searchTerm.toLowerCase()) ||
                employeeLastName.includes(searchTerm.toLowerCase()) ||
                leaveType.includes(searchTerm.toLowerCase()) ||
                comments.includes(searchTerm.toLowerCase());

            const matchesStatus = statusFilter === '' || approval.status === statusFilter;
            
            const matchesEmployee = employeeFilter === '' || 
                employeeId === employeeFilter ||
                `${employeeFirstName} ${employeeLastName}`.toLowerCase().includes(employeeFilter.toLowerCase());

            return matchesSearch && matchesStatus && matchesEmployee;
        });
    }, [approvals, pendingApprovals, activeTab, searchTerm, statusFilter, employeeFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredApprovals.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentApprovals = filteredApprovals.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, statusFilter, activeTab, employeeFilter]);

    // Clear all filters
    const clearFilters = () => {
        setSearchTerm('');
        setStatusFilter('');
        setEmployeeFilter('');
        setCurrentPage(1);
    };

    // Get status badge variant
    const getStatusBadge = (status) => {
        switch (status) {
            case 'Approved':
                return 'success';
            case 'Rejected':
                return 'danger';
            case 'Pending':
                return 'warning';
            default:
                return 'secondary';
        }
    };

    // Format date
    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        try {
            return new Date(dateString).toLocaleDateString('en-US', {
                day: '2-digit',
                month: 'short',
                year: 'numeric'
            });
        } catch {
            return 'Invalid Date';
        }
    };

    // Loading state
    if (loading) {
        return (
            <Card>
                <Card.Body className="text-center py-5">
                    <div className="d-flex justify-content-center align-items-center">
                        <div className="spinner-border text-primary" role="status">
                            <span className="visually-hidden">Loading...</span>
                        </div>
                        <span className="ms-2">Loading leave approvals...</span>
                    </div>
                </Card.Body>
            </Card>
        );
    }

    return (
        <div>
            {/* Alert */}
            {alert.show && (
                <Alert variant={alert.type} dismissible onClose={() => setAlert({ show: false, message: '', type: '' })} className="mb-4">
                    {alert.message}
                </Alert>
            )}

            <Card>
                <Card.Header className="border-bottom">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                        <h4 className="mb-0">Leave Approval Management</h4>
                        <div className="d-flex gap-2 align-items-center">
                            <Button
                                variant="outline-primary"
                                size="sm"
                                onClick={() => {
                                    fetchApprovals();
                                    fetchPendingApprovals();
                                    fetchEmployees();
                                }}
                                disabled={loading}
                            >
                                <i className="bi bi-arrow-clockwise me-1"></i>
                                Refresh
                            </Button>
                            <Badge bg="info">
                                Total: {approvals.length}
                            </Badge>
                            <Badge bg="warning">
                                Pending: {pendingApprovals.length}
                            </Badge>
                        </div>
                    </div>

                    {/* Tabs */}
                    <Tabs
                        activeKey={activeTab}
                        onSelect={(k) => setActiveTab(k)}
                        className="mb-3"
                    >
                        <Tab eventKey="all" title={`All Approvals (${approvals.length})`} />
                        <Tab eventKey="pending" title={`My Pending (${pendingApprovals.length})`} />
                    </Tabs>

                    {/* Search and Filters */}
                    <Row className="g-3">
                        <Col md={4}>
                            <InputGroup>
                                <InputGroup.Text>
                                    <i className="bi bi-search"></i>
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
                        <Col md={3}>
                            <Form.Select
                                value={employeeFilter}
                                onChange={(e) => setEmployeeFilter(e.target.value)}
                            >
                                <option value="">All Employees</option>
                                {employees.map((employee) => (
                                    <option 
                                        key={employee.employee_id || employee.id} 
                                        value={employee.employee_id || employee.id}
                                    >
                                        {employee.employee_first_name} {employee.employee_last_name}
                                        {employee.employee_id && ` (${employee.employee_id})`}
                                    </option>
                                ))}
                            </Form.Select>
                        </Col>
                        <Col md={2}>
                            <Button
                                variant="outline-secondary"
                                className="w-100"
                                onClick={clearFilters}
                                disabled={!searchTerm && !statusFilter && !employeeFilter}
                            >
                                <i className="bi bi-arrow-clockwise me-1"></i>
                                Clear
                            </Button>
                        </Col>
                    </Row>

                    {/* Filter Summary */}
                    {(searchTerm || statusFilter || employeeFilter) && (
                        <div className="mt-3">
                            <small className="text-muted">
                                Showing {filteredApprovals.length} of {getCurrentData().length} approvals
                                {searchTerm && <span className="ms-1">• Search: "{searchTerm}"</span>}
                                {statusFilter && <span className="ms-1">• Status: {statusFilter}</span>}
                                {employeeFilter && <span className="ms-1">• Employee: {
                                    employees.find(emp => (emp.employee_id || emp.id) === employeeFilter)?.employee_first_name || 'Unknown'
                                }</span>}
                            </small>
                        </div>
                    )}
                </Card.Header>

                <Card.Body className="p-0">
                    {currentApprovals.length === 0 ? (
                        <div className="text-center py-5">
                            <i className="bi bi-clipboard-check display-1 text-muted mb-3"></i>
                            <h5 className="text-muted">No Leave Approvals Found</h5>
                            <p className="text-muted mb-3">
                                {!API_TOKEN ? (
                                    "Please ensure you're logged in to view leave approvals"
                                ) : filteredApprovals.length === 0 && getCurrentData().length > 0 ? (
                                    "Try adjusting your search or filter criteria"
                                ) : activeTab === 'pending' ? (
                                    "No pending approvals require your attention"
                                ) : (
                                    "No leave approvals found in the system"
                                )}
                            </p>
                            <div className="d-flex gap-2 justify-content-center">
                                {API_TOKEN && filteredApprovals.length === 0 && getCurrentData().length > 0 && (
                                    <Button variant="outline-primary" onClick={clearFilters}>
                                        <i className="bi bi-arrow-clockwise me-1"></i>
                                        Clear Filters
                                    </Button>
                                )}
                                <Button 
                                    variant="primary" 
                                    onClick={() => {
                                        fetchApprovals();
                                        fetchPendingApprovals();
                                        fetchEmployees();
                                    }}
                                >
                                    <i className="bi bi-arrow-clockwise me-1"></i>
                                    Retry Loading
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <div className="table-responsive">
                            <Table hover className="mb-0">
                                <thead className="bg-light">
                                    <tr>
                                        <th style={{ width: '50px' }}>#</th>
                                        <th>Employee</th>
                                        <th>Leave Type</th>
                                        <th>Leave Days</th>
                                        <th>Leave Dates</th>
                                        <th>Layer</th>
                                        <th>Status</th>
                                        <th>Date</th>
                                        <th style={{ width: '140px' }}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {currentApprovals.map((approval, idx) => {
                                        const employeeFirstName = safeGet(approval, 'leave_request.employee.employee_first_name', '');
                                        const employeeLastName = safeGet(approval, 'leave_request.employee.employee_last_name', '');
                                        const employeeId = safeGet(approval, 'leave_request.employee.employee_id', '');
                                        const leaveType = safeGet(approval, 'leave_request.leave_policy.leave_type', 'N/A');
                                        const leaveDays = safeGet(approval, 'leave_request.leave_days', 0);
                                        const startDate = safeGet(approval, 'leave_request.leave_start_date', null);
                                        const endDate = safeGet(approval, 'leave_request.leave_end_date', null);
                                        const signatoryLayer = safeGet(approval, 'signatory.signatory_layer', 'N/A');
                                        const status = approval?.status || 'Unknown';
                                        const updatedAt = approval?.updated_at || null;

                                        return (
                                            <tr key={approval.id || idx}>
                                                <td>{startIndex + idx + 1}</td>
                                                <td>
                                                    <div>
                                                        <span className="text-dark fw-medium">
                                                            {employeeFirstName || employeeLastName ? 
                                                                `${employeeFirstName} ${employeeLastName}`.trim() : 
                                                                'N/A'
                                                            }
                                                        </span>
                                                        {employeeId && (
                                                            <div className="small text-muted">
                                                                ID: {employeeId}
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>
                                                <td>
                                                    <span className="text-dark">
                                                        {leaveType}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span className="text-dark fw-medium">
                                                        {leaveDays} days
                                                    </span>
                                                </td>
                                                <td>
                                                    <div className="small">
                                                        <div>{formatDate(startDate)}</div>
                                                        <div className="text-muted">to {formatDate(endDate)}</div>
                                                    </div>
                                                </td>
                                                <td>
                                                    <Badge bg="primary">
                                                        Layer {signatoryLayer}
                                                    </Badge>
                                                </td>
                                                <td>
                                                    <Badge bg={getStatusBadge(status)}>
                                                        {status}
                                                    </Badge>
                                                </td>
                                                <td>
                                                    <small className="text-muted">
                                                        {formatDate(updatedAt)}
                                                    </small>
                                                </td>
                                                <td>
                                                    <div className="d-flex gap-1">
                                                        <Button
                                                            variant="light"
                                                            size="sm"
                                                            title="View Details"
                                                            onClick={() => handleViewClick(approval)}
                                                        >
                                                            <i className="bi bi-eye"></i>
                                                        </Button>
                                                    
                                                        {status === 'Pending' && (
                                                            <>
                                                                <Button
                                                                    variant="success"
                                                                    size="sm"
                                                                    title="Approve"
                                                                    onClick={() => handleApproveClick(approval)}
                                                                >
                                                                    <i className="bi bi-check-circle"></i>
                                                                </Button>
                                                                <Button
                                                                    variant="danger"
                                                                    size="sm"
                                                                    title="Reject"
                                                                    onClick={() => handleRejectClick(approval)}
                                                                >
                                                                    <i className="bi bi-x-circle"></i>
                                                                </Button>
                                                            </>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </Table>
                        </div>
                    )}
                </Card.Body>

                {/* Pagination */}
                {totalPages > 1 && (
                    <Card.Footer>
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
                    </Card.Footer>
                )}
            </Card>

            {/* Approve Modal */}
            <Modal show={showApproveModal} onHide={() => setShowApproveModal(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title className="text-success">
                        <i className="bi bi-check-circle me-2"></i>
                        Approve Leave Request
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedApproval && (
                        <div>
                            <div className="bg-light p-3 rounded mb-3">
                                <div className="d-flex align-items-center gap-3">
                                    <div className="avatar-md bg-success bg-opacity-10 rounded d-flex align-items-center justify-content-center">
                                        <i className="bi bi-person text-success fs-4"></i>
                                    </div>
                                    <div>
                                        <h6 className="mb-1">
                                            {safeGet(selectedApproval, 'leave_request.employee.employee_first_name', '')} {safeGet(selectedApproval, 'leave_request.employee.employee_last_name', '')}
                                        </h6>
                                        <p className="text-muted mb-0">
                                            {safeGet(selectedApproval, 'leave_request.leave_policy.leave_type', 'N/A')} • {safeGet(selectedApproval, 'leave_request.leave_days', 0)} days
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <Form.Group className="mb-3">
                                <Form.Label>Comments (Optional)</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    value={comments}
                                    onChange={(e) => setComments(e.target.value)}
                                    placeholder="Add any comments for approval..."
                                />
                            </Form.Group>
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowApproveModal(false)}>
                        Cancel
                    </Button>
                    <Button
                        variant="success"
                        onClick={handleApproveSubmit}
                        disabled={submitLoading}
                    >
                        {submitLoading ? (
                            <>
                                <div className="spinner-border spinner-border-sm me-2" role="status">
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                Approving...
                            </>
                        ) : (
                            <>
                                <i className="bi bi-check-circle me-1"></i>
                                Approve Request
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Reject Modal */}
           {/* Reject Modal */}
            <Modal show={showRejectModal} onHide={() => setShowRejectModal(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title className="text-danger">
                        <i className="bi bi-x-circle me-2"></i>
                        Reject Leave Request
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedApproval && (
                        <div>
                            <div className="bg-light p-3 rounded mb-3">
                                <div className="d-flex align-items-center gap-3">
                                    <div className="avatar-md bg-danger bg-opacity-10 rounded d-flex align-items-center justify-content-center">
                                        <i className="bi bi-person text-danger fs-4"></i>
                                    </div>
                                    <div>
                                        <h6 className="mb-1">
                                            {safeGet(selectedApproval, 'leave_request.employee.employee_first_name', '')} {safeGet(selectedApproval, 'leave_request.employee.employee_last_name', '')}
                                        </h6>
                                        <p className="text-muted mb-0">
                                            {safeGet(selectedApproval, 'leave_request.leave_policy.leave_type', 'N/A')} • {safeGet(selectedApproval, 'leave_request.leave_days', 0)} days
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <Form.Group className="mb-3">
                                <Form.Label>Rejection Reason <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    value={comments}
                                    onChange={(e) => setComments(e.target.value)}
                                    placeholder="Please provide a reason for rejection..."
                                    isInvalid={!!formErrors.comments}
                                />
                                <Form.Control.Feedback type="invalid">
                                    {formErrors.comments}
                                </Form.Control.Feedback>
                            </Form.Group>
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowRejectModal(false)}>
                        Cancel
                    </Button>
                    <Button
                        variant="danger"
                        onClick={handleRejectSubmit}
                        disabled={submitLoading}
                    >
                        {submitLoading ? (
                            <>
                                <div className="spinner-border spinner-border-sm me-2" role="status">
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                Rejecting...
                            </>
                        ) : (
                            <>
                                <i className="bi bi-x-circle me-1"></i>
                                Reject Request
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* View Modal */}
            <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <i className="bi bi-eye me-2"></i>
                        Leave Request Details
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                    {selectedApproval && (
                        <div>
                            <div className="text-center mb-4">
                                <div className="avatar-xl bg-info bg-opacity-10 rounded-circle d-inline-flex align-items-center justify-content-center">
                                    <i className="bi bi-clipboard-check text-info display-6"></i>
                                </div>
                            </div>

                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Employee</label>
                                        <p className="text-muted mb-0">
                                            {safeGet(selectedApproval, 'leave_request.employee.employee_first_name', '')} {safeGet(selectedApproval, 'leave_request.employee.employee_last_name', '')}
                                            {safeGet(selectedApproval, 'leave_request.employee.employee_id', '') && 
                                                ` (${safeGet(selectedApproval, 'leave_request.employee.employee_id', '')})`
                                            }
                                        </p>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Leave Type</label>
                                        <p className="text-muted mb-0">
                                            {safeGet(selectedApproval, 'leave_request.leave_policy.leave_type', 'N/A')}
                                        </p>
                                    </div>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Leave Days</label>
                                        <p className="text-muted mb-0">{safeGet(selectedApproval, 'leave_request.leave_days', 0)} days</p>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Approval Layer</label>
                                        <p className="mb-0">
                                            <Badge bg="primary">Layer {safeGet(selectedApproval, 'signatory.signatory_layer', 'N/A')}</Badge>
                                        </p>
                                    </div>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Start Date</label>
                                        <p className="text-muted mb-0">{formatDate(safeGet(selectedApproval, 'leave_request.leave_start_date', null))}</p>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">End Date</label>
                                        <p className="text-muted mb-0">{formatDate(safeGet(selectedApproval, 'leave_request.leave_end_date', null))}</p>
                                    </div>
                                </Col>
                            </Row>

                            <div className="mb-3">
                                <label className="form-label fw-semibold">Approval Status</label>
                                <p className="mb-0">
                                    <Badge bg={getStatusBadge(selectedApproval.status)} className="fs-6">
                                        {selectedApproval.status}
                                    </Badge>
                                </p>
                            </div>

                            {safeGet(selectedApproval, 'leave_request.leave_reason', '') && (
                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Leave Reason</label>
                                    <div className="bg-light p-3 rounded">
                                        <p className="text-muted mb-0">{safeGet(selectedApproval, 'leave_request.leave_reason', '')}</p>
                                    </div>
                                </div>
                            )}

                            {selectedApproval.comments && (
                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Approval Comments</label>
                                    <div className="bg-light p-3 rounded">
                                        <p className="text-muted mb-0">{selectedApproval.comments}</p>
                                    </div>
                                </div>
                            )}

                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Request Submitted</label>
                                        <p className="text-muted mb-0">{formatDate(selectedApproval.created_at)}</p>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Last Action</label>
                                        <p className="text-muted mb-0">{formatDate(selectedApproval.updated_at)}</p>
                                    </div>
                                </Col>
                            </Row>
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowViewModal(false)}>
                        Close
                    </Button>
                    {selectedApproval?.status === 'Pending' && (
                        <div className="d-flex gap-2">
                            <Button
                                variant="success"
                                onClick={() => {
                                    setShowViewModal(false);
                                    handleApproveClick(selectedApproval);
                                }}
                            >
                                <i className="bi bi-check-circle me-1"></i>
                                Approve
                            </Button>
                            <Button
                                variant="danger"
                                onClick={() => {
                                    setShowViewModal(false);
                                    handleRejectClick(selectedApproval);
                                }}
                            >
                                <i className="bi bi-x-circle me-1"></i>
                                Reject
                            </Button>
                        </div>
                    )}
                </Modal.Footer>
            </Modal>
        </div>
    );
};

export default LeaveApprovalComponent;