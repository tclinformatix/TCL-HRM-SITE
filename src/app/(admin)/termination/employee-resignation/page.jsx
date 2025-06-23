'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';

const EmployeeResignationPage = () => {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000';
    const API_TOKEN = localStorage.getItem('access_token') || '';
    const CURRENT_USER = JSON.parse(localStorage.getItem('user') || '{}');
    const IS_AUTHENTICATED = !!API_TOKEN;

    // States
    const [resignations, setResignations] = useState([]);
    const [currentEmployee, setCurrentEmployee] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submitLoading, setSubmitLoading] = useState(false);

    // Modal states
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [selectedResignation, setSelectedResignation] = useState(null);

    // Form states
    const [formData, setFormData] = useState({
        employee: IS_AUTHENTICATED ? (CURRENT_USER.employee_id || '') : '',
        resignation_reason: '',
        reason_details: '',
        notice_period_type: 'standard',
        standard_notice_period_days: 30,
        actual_notice_period_days: '',
        notice_period_start_date: '',
        submission_date: new Date().toISOString().split('T')[0],
        payment_in_lieu_amount: '',
        employee_comments: ''
    });
    const [formErrors, setFormErrors] = useState({});
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Filter states
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [reasonFilter, setReasonFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Options
    const RESIGNATION_REASONS = [
        { value: 'better_opportunity', label: 'Better Opportunity' },
        { value: 'personal_reasons', label: 'Personal Reasons' },
        { value: 'family_reasons', label: 'Family Reasons' },
        { value: 'health_issues', label: 'Health Issues' },
        { value: 'relocation', label: 'Relocation' },
        { value: 'career_change', label: 'Career Change' },
        { value: 'work_environment', label: 'Work Environment' },
        { value: 'compensation_issues', label: 'Compensation Issues' },
        { value: 'work_life_balance', label: 'Work-Life Balance' },
        { value: 'retirement', label: 'Retirement' },
        { value: 'other', label: 'Other' }
    ];

    const STATUS_CHOICES = [
        { value: 'initiated', label: 'Initiated' },
        { value: 'pending_approval', label: 'Pending Approval' },
        { value: 'approved', label: 'Approved' },
        { value: 'rejected', label: 'Rejected' },
        { value: 'completed', label: 'Completed' },
        { value: 'cancelled', label: 'Cancelled' }
    ];

    const NOTICE_PERIOD_TYPES = [
        { value: 'standard', label: 'Standard Notice Period' },
        { value: 'payment_in_lieu', label: 'Payment in Lieu of Notice' },
        { value: 'immediate', label: 'Immediate Termination' },
        { value: 'extended', label: 'Extended Notice Period' },
        { value: 'negotiated', label: 'Negotiated Notice Period' }
    ];

    // Helper functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    const getStatusBadge = (status) => {
        const statusConfig = {
            'initiated': 'primary',
            'pending_approval': 'warning',
            'approved': 'success',
            'rejected': 'danger',
            'completed': 'success',
            'cancelled': 'secondary'
        };
        return statusConfig[status] || 'secondary';
    };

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

    // API Functions
    const fetchCurrentEmployee = useCallback(async () => {
        if (!IS_AUTHENTICATED || !CURRENT_USER.employee_id) return null;
        
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employees/${CURRENT_USER.employee_id}/detail/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                const employee = data.data || data;
                setCurrentEmployee(employee);
                return employee;
            } else if (response.status === 404) {
                console.warn(`Employee ${CURRENT_USER.employee_id} not found`);
                return null;
            }
        } catch (error) {
            console.error('Error fetching current employee:', error);
        }
        return null;
    }, [API_BASE_URL, API_TOKEN, IS_AUTHENTICATED, CURRENT_USER.employee_id]);

    const fetchResignations = useCallback(async () => {
        try {
            // Always use the regular endpoint - this will show only current user's requests
            const response = await fetch(`${API_BASE_URL}/api/employee/employee-resignations/all-resignation-requests/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                
                if (data.success) {
                    const resignations = data.data || [];
                    setResignations(resignations);
                } else {
                    throw new Error(data.message || 'Failed to fetch resignations');
                }
            } else {
                throw new Error('Failed to fetch resignations');
            }
        } catch (error) {
            console.error('Error fetching resignations:', error);
            showAlert(error.message || 'Failed to fetch resignations', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchInitialData = useCallback(async () => {
        try {
            setLoading(true);
            
            const promises = [];
            
            // Fetch current employee if authenticated
            if (IS_AUTHENTICATED) {
                promises.push(fetchCurrentEmployee());
            }
            
            // Fetch resignations (only current user's requests)
            promises.push(fetchResignations());
            
            await Promise.all(promises);
            
        } catch (error) {
            console.error('Error fetching initial data:', error);
            showAlert('Failed to load data', 'danger');
        } finally {
            setLoading(false);
        }
    }, [IS_AUTHENTICATED, fetchCurrentEmployee, fetchResignations, showAlert]);

    // Effects - Run initial data fetch only once
    useEffect(() => {
        fetchInitialData();
    }, []); // Empty dependency array to run only once

    // Separate effect for setting employee field when current employee loads
    useEffect(() => {
        if (IS_AUTHENTICATED && currentEmployee && currentEmployee.employee_id) {
            setFormData(prev => ({
                ...prev,
                employee: currentEmployee.employee_id
            }));
        }
    }, [IS_AUTHENTICATED, currentEmployee]);

    // Refresh function for after CRUD operations
    const refreshResignations = useCallback(async () => {
        try {
            await fetchResignations();
        } catch (error) {
            console.error('Error refreshing resignations:', error);
        }
    }, [fetchResignations]);

    // Form Functions
    const resetForm = () => {
        const employeeId = IS_AUTHENTICATED ? (currentEmployee?.employee_id || CURRENT_USER.employee_id || '') : '';
        
        setFormData({
            employee: employeeId,
            resignation_reason: '',
            reason_details: '',
            notice_period_type: 'standard',
            standard_notice_period_days: 30,
            actual_notice_period_days: '',
            notice_period_start_date: '',
            submission_date: new Date().toISOString().split('T')[0],
            payment_in_lieu_amount: '',
            employee_comments: ''
        });
        setFormErrors({});
        setSelectedResignation(null);
    };

    const validateForm = () => {
        const errors = {};
        
        // For employee page, employee info should always be available
        if (IS_AUTHENTICATED && !formData.employee && !CURRENT_USER.employee_id && !currentEmployee?.employee_id) {
            errors.employee = 'Employee information not found. Please contact support.';
        }
        
        if (!formData.resignation_reason) errors.resignation_reason = 'Resignation reason is required';
        if (formData.standard_notice_period_days < 0) errors.standard_notice_period_days = 'Notice period cannot be negative';
        
        // Validate payment in lieu requirement
        if (formData.notice_period_type === 'payment_in_lieu' && !formData.payment_in_lieu_amount) {
            errors.payment_in_lieu_amount = 'Payment amount is required for payment in lieu notice type';
        }
        
        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleInputChange = (e) => {
        const { name, value, type } = e.target;
        let processedValue = value;
        
        // Handle numeric fields - convert empty strings to null for API
        if (type === 'number' && value === '') {
            processedValue = '';
        } else if (type === 'number') {
            processedValue = parseFloat(value) || 0;
        }
        
        setFormData({
            ...formData,
            [name]: processedValue
        });

        // Clear payment amount when notice type changes from payment_in_lieu
        if (name === 'notice_period_type' && value !== 'payment_in_lieu') {
            setFormData(prev => ({ ...prev, [name]: processedValue, payment_in_lieu_amount: '' }));
        }

        if (formErrors[name]) {
            setFormErrors(prev => ({ ...prev, [name]: '' }));
        }
    };

    // Prepare data for API submission
    const prepareFormData = (data) => {
        const prepared = { ...data };
        
        // Ensure employee is set for authenticated users
        if (IS_AUTHENTICATED && CURRENT_USER.employee_id) {
            prepared.employee = CURRENT_USER.employee_id;
        }
        
        // Convert empty strings to null for optional numeric fields
        if (prepared.actual_notice_period_days === '') prepared.actual_notice_period_days = null;
        if (prepared.payment_in_lieu_amount === '') prepared.payment_in_lieu_amount = null;
        
        // Convert empty strings to null for optional text fields
        if (prepared.reason_details === '') prepared.reason_details = null;
        if (prepared.employee_comments === '') prepared.employee_comments = null;
        if (prepared.notice_period_start_date === '') prepared.notice_period_start_date = null;
        
        return prepared;
    };

    // CRUD Operations
    const handleCreate = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            const preparedData = prepareFormData(formData);
            
            const response = await fetch(`${API_BASE_URL}/api/employee/employee-resignations/create/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(preparedData),
            });

            const responseData = await response.json();

            if (response.ok && responseData.success) {
                setShowCreateModal(false);
                resetForm();
                await refreshResignations();
                showAlert(responseData.message || 'Resignation request created successfully!', 'success');
            } else {
                // Handle validation errors
                if (responseData.errors) {
                    setFormErrors(responseData.errors);
                    showAlert('Please check the form for validation errors', 'danger');
                } else {
                    showAlert(responseData.message || 'Failed to create resignation', 'danger');
                }
            }
        } catch (error) {
            console.error('Create error:', error);
            showAlert('Failed to create resignation', 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleEdit = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            const preparedData = prepareFormData(formData);
            const response = await fetch(`${API_BASE_URL}/api/employee/employee-resignations/${selectedResignation.id}/update/`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(preparedData),
            });

            const responseData = await response.json();

            if (response.ok && responseData.success) {
                setShowEditModal(false);
                resetForm();
                await refreshResignations();
                showAlert(responseData.message || 'Resignation request updated successfully!', 'success');
            } else {
                showAlert(responseData.message || 'Failed to update resignation', 'danger');
            }
        } catch (error) {
            showAlert('Failed to update resignation', 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Are you sure you want to cancel this resignation request?')) return;

        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employee-resignations/${id}/delete/`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            const responseData = await response.json();

            if (response.ok && responseData.success) {
                await refreshResignations();
                showAlert(responseData.message || 'Resignation request cancelled successfully!', 'success');
            } else {
                showAlert(responseData.message || 'Failed to cancel resignation', 'danger');
            }
        } catch (error) {
            showAlert('Failed to cancel resignation', 'danger');
        }
    };

    // Modal Handlers
    const handleCreateClick = () => {
        resetForm();
        setShowCreateModal(true);
    };

    const handleEditClick = (resignation) => {
        setSelectedResignation(resignation);
        setFormData({
            employee: resignation.employee || '',
            resignation_reason: resignation.resignation_reason || '',
            reason_details: resignation.reason_details || '',
            notice_period_type: resignation.notice_period_type || 'standard',
            standard_notice_period_days: resignation.standard_notice_period_days || 30,
            actual_notice_period_days: resignation.actual_notice_period_days || '',
            notice_period_start_date: resignation.notice_period_start_date || '',
            submission_date: resignation.submission_date || new Date().toISOString().split('T')[0],
            payment_in_lieu_amount: resignation.payment_in_lieu_amount || '',
            employee_comments: resignation.employee_comments || ''
        });
        setShowEditModal(true);
    };

    const handleViewClick = (resignation) => {
        setSelectedResignation(resignation);
        setShowViewModal(true);
    };

    // Filtering (client-side filtering for search, status, and reason)
    const filteredResignations = useMemo(() => {
        // Backend already filters to show only current user's requests
        return resignations.filter(resignation => {
            const matchesSearch = searchTerm === '' ||
                (resignation.employee_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                (resignation.employee || '').toLowerCase().includes(searchTerm.toLowerCase());

            const matchesStatus = statusFilter === '' || resignation.status === statusFilter;
            const matchesReason = reasonFilter === '' || resignation.resignation_reason === reasonFilter;

            return matchesSearch && matchesStatus && matchesReason;
        });
    }, [resignations, searchTerm, statusFilter, reasonFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredResignations.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentResignations = filteredResignations.slice(startIndex, endIndex);

    // Get helper functions
    const getEmployeeName = (employeeId) => {
        if (IS_AUTHENTICATED && currentEmployee) {
            return `${currentEmployee.employee_first_name || ''} ${currentEmployee.employee_last_name || ''}`.trim();
        }
        return employeeId;
    };

    const getReasonLabel = (reason) => {
        const reasonObj = RESIGNATION_REASONS.find(r => r.value === reason);
        return reasonObj ? reasonObj.label : reason;
    };

    // Check if user can create new resignation
    const canCreateResignation = () => {
        // Users can only create if they don't have pending requests
        return !resignations.some(r => 
            r.employee === CURRENT_USER.employee_id && 
            ['initiated', 'pending_approval'].includes(r.status)
        );
    };

    if (loading) {
        return (
            <>
                <PageTitle subName="Employee Management" title="My Resignation Requests" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading resignation data...</span>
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
            <PageTitle subName="Employee Management" title="My Resignation Requests" />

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
                                <CardTitle as={'h4'} className="mb-0">
                                    My Resignation Requests
                                </CardTitle>
                                <div className="d-flex gap-2 align-items-center">
                                    <Button 
                                        variant="primary" 
                                        size="sm" 
                                        onClick={handleCreateClick}
                                        disabled={!canCreateResignation()}
                                    >
                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                        Submit Resignation
                                    </Button>
                                    <Badge bg="info" className="fs-12">
                                        Total: {resignations.length}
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
                                            placeholder="Search resignations..."
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                        />
                                    </InputGroup>
                                </Col>
                                <Col md={3}>
                                    <Form.Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                                        <option value="">All Status</option>
                                        {STATUS_CHOICES.map(status => (
                                            <option key={status.value} value={status.value}>{status.label}</option>
                                        ))}
                                    </Form.Select>
                                </Col>
                                <Col md={3}>
                                    <Form.Select value={reasonFilter} onChange={(e) => setReasonFilter(e.target.value)}>
                                        <option value="">All Reasons</option>
                                        {RESIGNATION_REASONS.map(reason => (
                                            <option key={reason.value} value={reason.value}>{reason.label}</option>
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
                                            setReasonFilter('');
                                        }}
                                    >
                                        Clear
                                    </Button>
                                </Col>
                            </Row>
                        </CardHeader>

                        <CardBody className="p-0">
                            {currentResignations.length === 0 ? (
                                <div className="text-center py-5">
                                    <IconifyIcon icon="solar:document-text-broken" className="fs-48 text-muted mb-3" />
                                    <h5 className="text-muted">No Resignation Requests Found</h5>
                                    <p className="text-muted mb-3">
                                        {filteredResignations.length === 0 && resignations.length > 0 
                                            ? "No requests match your current filters" 
                                            : "Get started by creating a resignation request"
                                        }
                                    </p>
                                    {filteredResignations.length === 0 && resignations.length > 0 ? (
                                        <Button variant="outline-primary" onClick={() => {
                                            setSearchTerm('');
                                            setStatusFilter('');
                                            setReasonFilter('');
                                        }}>
                                            Clear Filters
                                        </Button>
                                    ) : (
                                        <Button variant="primary" onClick={handleCreateClick} disabled={!canCreateResignation()}>
                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                            Submit Resignation
                                        </Button>
                                    )}
                                </div>
                            ) : (
                                <div className="table-responsive">
                                    <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                        <thead className="bg-light-subtle">
                                            <tr>
                                                <th style={{ width: '50px' }}>#</th>
                                                <th>Employee</th>
                                                <th>Reason</th>
                                                <th>Status</th>
                                                <th>Submission Date</th>
                                                <th>Last Working Day</th>
                                                <th>Notice Period</th>
                                                <th style={{ width: '120px' }}>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {currentResignations.map((resignation, idx) => (
                                                <tr key={resignation.id || idx}>
                                                    <td>{startIndex + idx + 1}</td>
                                                    <td>
                                                        <div className="d-flex align-items-center gap-2">
                                                            <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                <IconifyIcon icon="solar:user-broken" className="text-primary fs-18" />
                                                            </div>
                                                            <div>
                                                                <span className="text-dark fw-medium fs-15">
                                                                    {resignation.employee_name || getEmployeeName(resignation.employee)}
                                                                </span>
                                                                <div className="small text-muted">
                                                                    ID: {resignation.employee}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <Badge bg="info" className="fs-12">
                                                            {getReasonLabel(resignation.resignation_reason)}
                                                        </Badge>
                                                    </td>
                                                    <td>
                                                        <Badge bg={getStatusBadge(resignation.status)} className="fs-12">
                                                            {resignation.status_display || resignation.status}
                                                        </Badge>
                                                    </td>
                                                    <td>{formatDate(resignation.submission_date)}</td>
                                                    <td>{formatDate(resignation.last_working_day)}</td>
                                                    <td>
                                                        <small className="text-muted">
                                                            {resignation.notice_period_type_display || resignation.notice_period_type}
                                                        </small>
                                                    </td>
                                                    <td>
                                                        <div className="d-flex gap-1">
                                                            <Button
                                                                variant="light"
                                                                size="sm"
                                                                title="View"
                                                                onClick={() => handleViewClick(resignation)}
                                                            >
                                                                <IconifyIcon icon="solar:eye-broken" className="fs-16" />
                                                            </Button>
                                                            <Button
                                                                variant="soft-primary"
                                                                size="sm"
                                                                title="Edit"
                                                                onClick={() => handleEditClick(resignation)}
                                                                disabled={['completed', 'cancelled', 'approved'].includes(resignation.status)}
                                                            >
                                                                <IconifyIcon icon="solar:pen-2-broken" className="fs-16" />
                                                            </Button>
                                                            <Button
                                                                variant="soft-danger"
                                                                size="sm"
                                                                title="Cancel"
                                                                onClick={() => handleDelete(resignation.id)}
                                                                disabled={['completed'].includes(resignation.status)}
                                                            >
                                                                <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-16" />
                                                            </Button>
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
                                        Showing {startIndex + 1} to {Math.min(endIndex, filteredResignations.length)} of {filteredResignations.length} resignations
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

            {/* Create Modal */}
            <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} size="lg" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                        Submit My Resignation Request
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form>
                        <Row>
                            {IS_AUTHENTICATED && currentEmployee && (
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Employee</Form.Label>
                                        <Form.Control
                                            type="text"
                                            value={`${currentEmployee.employee_first_name || ''} ${currentEmployee.employee_last_name || ''}`.trim()}
                                            disabled
                                            className="bg-light"
                                        />
                                        <Form.Text className="text-muted">Your employee information</Form.Text>
                                    </Form.Group>
                                </Col>
                            )}
                            <Col md={currentEmployee ? 6 : 12}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Resignation Reason <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="resignation_reason"
                                        value={formData.resignation_reason}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.resignation_reason}
                                    >
                                        <option value="">Select Reason</option>
                                        {RESIGNATION_REASONS.map(reason => (
                                            <option key={reason.value} value={reason.value}>{reason.label}</option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">{formErrors.resignation_reason}</Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Submission Date <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="date"
                                        name="submission_date"
                                        value={formData.submission_date}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.submission_date}
                                    />
                                    <Form.Control.Feedback type="invalid">{formErrors.submission_date}</Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Notice Period Type</Form.Label>
                                    <Form.Select
                                        name="notice_period_type"
                                        value={formData.notice_period_type}
                                        onChange={handleInputChange}
                                    >
                                        {NOTICE_PERIOD_TYPES.map(type => (
                                            <option key={type.value} value={type.value}>{type.label}</option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                        </Row>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Standard Notice Period (Days)</Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="standard_notice_period_days"
                                        value={formData.standard_notice_period_days}
                                        onChange={handleInputChange}
                                        min="0"
                                        isInvalid={!!formErrors.standard_notice_period_days}
                                    />
                                    <Form.Control.Feedback type="invalid">{formErrors.standard_notice_period_days}</Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Notice Period Start Date</Form.Label>
                                    <Form.Control
                                        type="date"
                                        name="notice_period_start_date"
                                        value={formData.notice_period_start_date}
                                        onChange={handleInputChange}
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Actual Notice Period (Days)</Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="actual_notice_period_days"
                                        value={formData.actual_notice_period_days}
                                        onChange={handleInputChange}
                                        min="0"
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>
                                        Payment in Lieu Amount
                                        {formData.notice_period_type === 'payment_in_lieu' && <span className="text-danger"> *</span>}
                                    </Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="payment_in_lieu_amount"
                                        value={formData.payment_in_lieu_amount}
                                        onChange={handleInputChange}
                                        min="0"
                                        step="0.01"
                                        isInvalid={!!formErrors.payment_in_lieu_amount}
                                        disabled={formData.notice_period_type !== 'payment_in_lieu'}
                                    />
                                    <Form.Control.Feedback type="invalid">{formErrors.payment_in_lieu_amount}</Form.Control.Feedback>
                                    {formData.notice_period_type === 'payment_in_lieu' && (
                                        <Form.Text className="text-info">Required for payment in lieu notice type</Form.Text>
                                    )}
                                </Form.Group>
                            </Col>
                        </Row>
                        <Form.Group className="mb-3">
                            <Form.Label>Reason Details</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                name="reason_details"
                                value={formData.reason_details}
                                onChange={handleInputChange}
                                placeholder="Provide additional details about the resignation..."
                            />
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>Employee Comments</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={2}
                                name="employee_comments"
                                value={formData.employee_comments}
                                onChange={handleInputChange}
                                placeholder="Any additional comments..."
                            />
                        </Form.Group>
                    </Form>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowCreateModal(false)}>Cancel</Button>
                    <Button variant="primary" onClick={handleCreate} disabled={submitLoading}>
                        {submitLoading ? (
                            <>
                                <div className="spinner-border spinner-border-sm me-2" role="status">
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                Creating...
                            </>
                        ) : (
                            <>
                                <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                Submit Resignation
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Edit Modal */}
            <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                        Edit Resignation Request
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Employee</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={getEmployeeName(formData.employee)}
                                        disabled
                                        className="bg-light"
                                    />
                                    <Form.Text className="text-muted">Employee cannot be changed</Form.Text>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Resignation Reason <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="resignation_reason"
                                        value={formData.resignation_reason}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.resignation_reason}
                                    >
                                        <option value="">Select Reason</option>
                                        {RESIGNATION_REASONS.map(reason => (
                                            <option key={reason.value} value={reason.value}>{reason.label}</option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">{formErrors.resignation_reason}</Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Submission Date <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="date"
                                        name="submission_date"
                                        value={formData.submission_date}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.submission_date}
                                    />
                                    <Form.Control.Feedback type="invalid">{formErrors.submission_date}</Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Notice Period Type</Form.Label>
                                    <Form.Select
                                        name="notice_period_type"
                                        value={formData.notice_period_type}
                                        onChange={handleInputChange}
                                    >
                                        {NOTICE_PERIOD_TYPES.map(type => (
                                            <option key={type.value} value={type.value}>{type.label}</option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                        </Row>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Standard Notice Period (Days)</Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="standard_notice_period_days"
                                        value={formData.standard_notice_period_days}
                                        onChange={handleInputChange}
                                        min="0"
                                        isInvalid={!!formErrors.standard_notice_period_days}
                                    />
                                    <Form.Control.Feedback type="invalid">{formErrors.standard_notice_period_days}</Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Notice Period Start Date</Form.Label>
                                    <Form.Control
                                        type="date"
                                        name="notice_period_start_date"
                                        value={formData.notice_period_start_date}
                                        onChange={handleInputChange}
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Actual Notice Period (Days)</Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="actual_notice_period_days"
                                        value={formData.actual_notice_period_days}
                                        onChange={handleInputChange}
                                        min="0"
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>
                                        Payment in Lieu Amount
                                        {formData.notice_period_type === 'payment_in_lieu' && <span className="text-danger"> *</span>}
                                    </Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="payment_in_lieu_amount"
                                        value={formData.payment_in_lieu_amount}
                                        onChange={handleInputChange}
                                        min="0"
                                        step="0.01"
                                        isInvalid={!!formErrors.payment_in_lieu_amount}
                                        disabled={formData.notice_period_type !== 'payment_in_lieu'}
                                    />
                                    <Form.Control.Feedback type="invalid">{formErrors.payment_in_lieu_amount}</Form.Control.Feedback>
                                    {formData.notice_period_type === 'payment_in_lieu' && (
                                        <Form.Text className="text-info">Required for payment in lieu notice type</Form.Text>
                                    )}
                                </Form.Group>
                            </Col>
                        </Row>
                        <Form.Group className="mb-3">
                            <Form.Label>Reason Details</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                name="reason_details"
                                value={formData.reason_details}
                                onChange={handleInputChange}
                                placeholder="Provide additional details about the resignation..."
                            />
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>Employee Comments</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={2}
                                name="employee_comments"
                                value={formData.employee_comments}
                                onChange={handleInputChange}
                                placeholder="Any additional comments..."
                            />
                        </Form.Group>
                    </Form>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowEditModal(false)}>Cancel</Button>
                    <Button variant="primary" onClick={handleEdit} disabled={submitLoading}>
                        {submitLoading ? (
                            <>
                                <div className="spinner-border spinner-border-sm me-2" role="status">
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                Updating...
                            </>
                        ) : (
                            <>
                                <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                Update Resignation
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
                        Resignation Details
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedResignation && (
                        <div>
                            <div className="text-center mb-4">
                                <div className="avatar-xl bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3">
                                    <IconifyIcon icon="solar:document-text-broken" className="text-primary fs-48" />
                                </div>
                                <h4 className="mb-1">{selectedResignation.employee_name || getEmployeeName(selectedResignation.employee)}</h4>
                                <p className="text-muted mb-0">Resignation Request</p>
                            </div>

                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Employee ID</label>
                                        <p className="text-muted mb-0">{selectedResignation.employee}</p>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Status</label>
                                        <p className="mb-0">
                                            <Badge bg={getStatusBadge(selectedResignation.status)}>
                                                {selectedResignation.status_display || selectedResignation.status}
                                            </Badge>
                                        </p>
                                    </div>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Resignation Reason</label>
                                        <p className="text-muted mb-0">{getReasonLabel(selectedResignation.resignation_reason)}</p>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Submission Date</label>
                                        <p className="text-muted mb-0">{formatDate(selectedResignation.submission_date)}</p>
                                    </div>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Notice Period Type</label>
                                        <p className="text-muted mb-0">{selectedResignation.notice_period_type_display || selectedResignation.notice_period_type}</p>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Last Working Day</label>
                                        <p className="text-muted mb-0">{formatDate(selectedResignation.last_working_day)}</p>
                                    </div>
                                </Col>
                            </Row>

                            {selectedResignation.reason_details && (
                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Reason Details</label>
                                    <p className="text-muted mb-0">{selectedResignation.reason_details}</p>
                                </div>
                            )}

                            {selectedResignation.employee_comments && (
                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Employee Comments</label>
                                    <p className="text-muted mb-0">{selectedResignation.employee_comments}</p>
                                </div>
                            )}
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowViewModal(false)}>Close</Button>
                    <Button
                        variant="primary"
                        onClick={() => {
                            setShowViewModal(false);
                            handleEditClick(selectedResignation);
                        }}
                        disabled={['completed', 'cancelled', 'approved'].includes(selectedResignation?.status)}
                    >
                        <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                        Edit
                    </Button>
                </Modal.Footer>
            </Modal>
        </>
    );
};

export default EmployeeResignationPage;