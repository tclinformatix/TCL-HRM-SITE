// leave-balance/components/LeaveBalanceComponent.jsx
'use client';

import { Button, Card, Col, Row, Form, Modal, InputGroup, Alert, Badge, Table, Tabs, Tab } from 'react-bootstrap';
import { useState, useEffect, useMemo } from 'react';

const LeaveBalanceComponent = () => {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000';
    
    // State management
    const [API_TOKEN, setApiToken] = useState('');
    const [balances, setBalances] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [yearFilter, setYearFilter] = useState(new Date().getFullYear().toString());
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal states
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showCarryForwardModal, setShowCarryForwardModal] = useState(false);
    const [showBulkCarryForwardModal, setShowBulkCarryForwardModal] = useState(false);

    // Form states
    const [selectedBalance, setSelectedBalance] = useState(null);
    const [formData, setFormData] = useState({
        employee: '',
        leave_policy: '',
        year: new Date().getFullYear(),
        total_used_days: 0,
        carry_forward_balance: 0
    });
    const [bulkCarryForwardData, setBulkCarryForwardData] = useState({
        company_id: '',
        year: new Date().getFullYear()
    });
    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Initialize API token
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
            fetchBalances();
        } else {
            setLoading(false);
        }
    }, [API_TOKEN, yearFilter]);

    // API Functions
    const fetchBalances = async () => {
        try {
            setLoading(true);
            const url = new URL(`${API_BASE_URL}/api/service_leave_management/balances/fetch-all/`);
            if (yearFilter) {
                url.searchParams.append('year', yearFilter);
            }

            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                const balanceList = Array.isArray(data) ? data : (data.results || data.data || []);
                setBalances(balanceList);
            } else {
                console.error('Failed to fetch leave balances:', response.status);
                setBalances([]);
                if (response.status !== 401) {
                    showAlert('Failed to fetch leave balances', 'danger');
                }
            }
        } catch (error) {
            console.error('Error fetching leave balances:', error);
            setBalances([]);
            showAlert('Error connecting to server', 'danger');
        } finally {
            setLoading(false);
        }
    };

    const createBalance = async (data) => {
        const response = await fetch(`${API_BASE_URL}/api/service_leave_management/balances/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(data),
        });

        if (!response.ok) {
            const errorText = await response.text();
            let errorData;
            try {
                errorData = JSON.parse(errorText);
            } catch {
                errorData = { error: errorText };
            }
            throw new Error(errorData.error || errorData.detail || `Failed to create balance (${response.status})`);
        }

        return response.json();
    };

    const updateBalance = async (id, data) => {
        const response = await fetch(`${API_BASE_URL}/api/service_leave_management/balances/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(data),
        });

        if (!response.ok) {
            const errorText = await response.text();
            let errorData;
            try {
                errorData = JSON.parse(errorText);
            } catch {
                errorData = { error: errorText };
            }
            throw new Error(errorData.error || errorData.detail || `Failed to update balance (${response.status})`);
        }

        return response.json();
    };

    const carryForwardBalance = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/service_leave_management/balances/${id}/carry-forward/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorText = await response.text();
            let errorData;
            try {
                errorData = JSON.parse(errorText);
            } catch {
                errorData = { error: errorText };
            }
            throw new Error(errorData.error || errorData.detail || `Failed to carry forward balance (${response.status})`);
        }

        return response.json();
    };

    const bulkCarryForward = async (data) => {
        const response = await fetch(`${API_BASE_URL}/api/service_leave_management/balances/bulk-carry-forward/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(data),
        });

        if (!response.ok) {
            const errorText = await response.text();
            let errorData;
            try {
                errorData = JSON.parse(errorText);
            } catch {
                errorData = { error: errorText };
            }
            throw new Error(errorData.error || errorData.detail || `Failed to bulk carry forward (${response.status})`);
        }

        return response.json();
    };

    // Helper Functions
    const showAlert = (message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    };

    const resetForm = () => {
        setFormData({
            employee: '',
            leave_policy: '',
            year: new Date().getFullYear(),
            total_used_days: 0,
            carry_forward_balance: 0
        });
        setFormErrors({});
        setSelectedBalance(null);
    };

    const resetBulkCarryForwardForm = () => {
        setBulkCarryForwardData({
            company_id: '',
            year: new Date().getFullYear()
        });
    };

    const validateForm = () => {
        const errors = {};
        if (!formData.employee) errors.employee = 'Employee is required';
        if (!formData.leave_policy) errors.leave_policy = 'Leave policy is required';
        if (!formData.year) errors.year = 'Year is required';
        if (formData.total_used_days < 0) errors.total_used_days = 'Used days cannot be negative';
        if (formData.carry_forward_balance < 0) errors.carry_forward_balance = 'Carry forward balance cannot be negative';
        
        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const validateBulkCarryForwardForm = () => {
        const errors = {};
        if (!bulkCarryForwardData.company_id) errors.company_id = 'Company is required';
        if (!bulkCarryForwardData.year) errors.year = 'Year is required';
        
        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const safeGet = (obj, path, defaultValue = 'N/A') => {
        try {
            const value = path.split('.').reduce((current, key) => current?.[key], obj);
            return value !== null && value !== undefined ? value : defaultValue;
        } catch {
            return defaultValue;
        }
    };

    // Modal Handlers
    const handleCreateClick = () => {
        resetForm();
        setShowCreateModal(true);
    };

    const handleEditClick = (balance) => {
        setSelectedBalance(balance);
        setFormData({
            employee: balance.employee?.id || '',
            leave_policy: balance.leave_policy?.id || '',
            year: balance.year,
            total_used_days: balance.total_used_days,
            carry_forward_balance: balance.carry_forward_balance
        });
        setFormErrors({});
        setShowEditModal(true);
    };

    const handleCarryForwardClick = (balance) => {
        setSelectedBalance(balance);
        setShowCarryForwardModal(true);
    };

    const handleBulkCarryForwardClick = () => {
        resetBulkCarryForwardForm();
        setShowBulkCarryForwardModal(true);
    };

    // Form Handlers
    const handleCreateSubmit = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await createBalance(formData);
            setShowCreateModal(false);
            resetForm();
            await fetchBalances();
            showAlert('Leave balance created successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleEditSubmit = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await updateBalance(selectedBalance.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchBalances();
            showAlert('Leave balance updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleCarryForwardSubmit = async () => {
        setSubmitLoading(true);
        try {
            await carryForwardBalance(selectedBalance.id);
            setShowCarryForwardModal(false);
            setSelectedBalance(null);
            await fetchBalances();
            showAlert('Leave balance carried forward successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleBulkCarryForwardSubmit = async () => {
        if (!validateBulkCarryForwardForm()) return;

        setSubmitLoading(true);
        try {
            const result = await bulkCarryForward(bulkCarryForwardData);
            setShowBulkCarryForwardModal(false);
            resetBulkCarryForwardForm();
            await fetchBalances();
            showAlert(result.message || 'Bulk carry forward completed successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    // Filter and search
    const filteredBalances = useMemo(() => {
        return balances.filter(balance => {
            const employeeFirstName = safeGet(balance, 'employee.employee_first_name', '').toLowerCase();
            const employeeLastName = safeGet(balance, 'employee.employee_last_name', '').toLowerCase();
            const employeeId = safeGet(balance, 'employee.employee_id', '').toLowerCase();
            const leaveType = safeGet(balance, 'leave_policy.leave_type', '').toLowerCase();
            
            const matchesSearch = searchTerm === '' ||
                employeeFirstName.includes(searchTerm.toLowerCase()) ||
                employeeLastName.includes(searchTerm.toLowerCase()) ||
                employeeId.includes(searchTerm.toLowerCase()) ||
                leaveType.includes(searchTerm.toLowerCase());

            return matchesSearch;
        });
    }, [balances, searchTerm]);

    // Pagination
    const totalPages = Math.ceil(filteredBalances.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentBalances = filteredBalances.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, yearFilter]);

    // Clear all filters
    const clearFilters = () => {
        setSearchTerm('');
        setYearFilter(new Date().getFullYear().toString());
        setCurrentPage(1);
    };

    // Generate year options
    const generateYearOptions = () => {
        const currentYear = new Date().getFullYear();
        const years = [];
        for (let i = currentYear - 5; i <= currentYear + 2; i++) {
            years.push(i);
        }
        return years;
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
                        <span className="ms-2">Loading leave balances...</span>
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
                        <h4 className="mb-0">Leave Balance Management</h4>
                        <div className="d-flex gap-2 align-items-center">
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={handleCreateClick}
                            >
                                <i className="bi bi-plus-lg me-1"></i>
                                Add Balance
                            </Button>
                            <Button
                                variant="outline-success"
                                size="sm"
                                onClick={handleBulkCarryForwardClick}
                            >
                                <i className="bi bi-arrow-right-circle me-1"></i>
                                Bulk Carry Forward
                            </Button>
                            <Button
                                variant="outline-primary"
                                size="sm"
                                onClick={fetchBalances}
                                disabled={loading}
                            >
                                <i className="bi bi-arrow-clockwise me-1"></i>
                                Refresh
                            </Button>
                            <Badge bg="info">
                                Total: {balances.length}
                            </Badge>
                        </div>
                    </div>

                    {/* Search and Filters */}
                    <Row className="g-3">
                        <Col md={4}>
                            <InputGroup>
                                <InputGroup.Text>
                                    <i className="bi bi-search"></i>
                                </InputGroup.Text>
                                <Form.Control
                                    type="text"
                                    placeholder="Search by employee or leave type..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </InputGroup>
                        </Col>
                        <Col md={3}>
                            <Form.Select
                                value={yearFilter}
                                onChange={(e) => setYearFilter(e.target.value)}
                            >
                                <option value="">All Years</option>
                                {generateYearOptions().map(year => (
                                    <option key={year} value={year}>{year}</option>
                                ))}
                            </Form.Select>
                        </Col>
                        <Col md={3}>
                            <Button
                                variant="outline-secondary"
                                className="w-100"
                                onClick={clearFilters}
                                disabled={!searchTerm && !yearFilter}
                            >
                                <i className="bi bi-arrow-clockwise me-1"></i>
                                Clear Filters
                            </Button>
                        </Col>
                    </Row>

                    {/* Filter Summary */}
                    {(searchTerm || yearFilter) && (
                        <div className="mt-3">
                            <small className="text-muted">
                                Showing {filteredBalances.length} of {balances.length} balances
                                {searchTerm && <span className="ms-1">• Search: "{searchTerm}"</span>}
                                {yearFilter && <span className="ms-1">• Year: {yearFilter}</span>}
                            </small>
                        </div>
                    )}
                </Card.Header>

                <Card.Body className="p-0">
                    {currentBalances.length === 0 ? (
                        <div className="text-center py-5">
                            <i className="bi bi-calendar-check display-1 text-muted mb-3"></i>
                            <h5 className="text-muted">No Leave Balances Found</h5>
                            <p className="text-muted mb-3">
                                {!API_TOKEN ? (
                                    "Please ensure you're logged in to view leave balances"
                                ) : filteredBalances.length === 0 && balances.length > 0 ? (
                                    "Try adjusting your search or filter criteria"
                                ) : (
                                    "No leave balances found in the system"
                                )}
                            </p>
                            <div className="d-flex gap-2 justify-content-center">
                                {API_TOKEN && filteredBalances.length === 0 && balances.length > 0 && (
                                    <Button variant="outline-primary" onClick={clearFilters}>
                                        <i className="bi bi-arrow-clockwise me-1"></i>
                                        Clear Filters
                                    </Button>
                                )}
                                <Button variant="primary" onClick={handleCreateClick}>
                                    <i className="bi bi-plus-lg me-1"></i>
                                    Add First Balance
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
                                        <th>Year</th>
                                        <th>Allocated</th>
                                        <th>Used</th>
                                        <th>Available</th>
                                        <th>Carry Forward</th>
                                        <th>Updated</th>
                                        <th style={{ width: '140px' }}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {currentBalances.map((balance, idx) => {
                                        const employeeFirstName = safeGet(balance, 'employee.employee_first_name', '');
                                        const employeeLastName = safeGet(balance, 'employee.employee_last_name', '');
                                        const employeeId = safeGet(balance, 'employee.employee_id', '');
                                        const leaveType = safeGet(balance, 'leave_policy.leave_type', 'N/A');
                                        const allocatedDays = safeGet(balance, 'leave_policy.leave_days_per_year', 0);
                                        
                                        return (
                                            <tr key={balance.id || idx}>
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
                                                    <Badge bg="secondary">
                                                        {balance.year}
                                                    </Badge>
                                                </td>
                                                <td>
                                                    <span className="text-dark fw-medium">
                                                        {allocatedDays} days
                                                    </span>
                                                </td>
                                                <td>
                                                    <span className="text-danger fw-medium">
                                                        {balance.total_used_days} days
                                                    </span>
                                                </td>
                                                <td>
                                                    <span className="text-success fw-medium">
                                                        {balance.leave_balance} days
                                                    </span>
                                                </td>
                                                <td>
                                                    <span className="text-info fw-medium">
                                                        {balance.carry_forward_balance} days
                                                    </span>
                                                </td>
                                                <td>
                                                    <small className="text-muted">
                                                        {formatDate(balance.updated_at)}
                                                    </small>
                                                </td>
                                                <td>
                                                    <div className="d-flex gap-1">
                                                        <Button
                                                            variant="outline-primary"
                                                            size="sm"
                                                            title="Edit"
                                                            onClick={() => handleEditClick(balance)}
                                                        >
                                                            <i className="bi bi-pencil"></i>
                                                        </Button>
                                                        <Button
                                                            variant="outline-success"
                                                            size="sm"
                                                            title="Carry Forward"
                                                            onClick={() => handleCarryForwardClick(balance)}
                                                        >
                                                            <i className="bi bi-arrow-right"></i>
                                                        </Button>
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
                                Showing {startIndex + 1} to {Math.min(endIndex, filteredBalances.length)} of {filteredBalances.length} balances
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

            {/* Create Modal */}
            <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title className="text-primary">
                        <i className="bi bi-plus-circle me-2"></i>
                        Create Leave Balance
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Employee ID <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={formData.employee}
                                        onChange={(e) => setFormData({...formData, employee: e.target.value})}
                                        placeholder="Enter employee ID"
                                        isInvalid={!!formErrors.employee}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.employee}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Leave Policy ID <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={formData.leave_policy}
                                        onChange={(e) => setFormData({...formData, leave_policy: e.target.value})}
                                        placeholder="Enter leave policy ID"
                                        isInvalid={!!formErrors.leave_policy}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.leave_policy}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Year <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        value={formData.year}
                                        onChange={(e) => setFormData({...formData, year: parseInt(e.target.value)})}
                                        isInvalid={!!formErrors.year}
                                    >
                                        {generateYearOptions().map(year => (
                                            <option key={year} value={year}>{year}</option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.year}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Total Used Days</Form.Label>
                                    <Form.Control
                                        type="number"
                                        min="0"
                                        value={formData.total_used_days}
                                        onChange={(e) => setFormData({...formData, total_used_days: parseInt(e.target.value) || 0})}
                                        isInvalid={!!formErrors.total_used_days}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.total_used_days}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>
                        <Form.Group className="mb-3">
                            <Form.Label>Carry Forward Balance</Form.Label>
                            <Form.Control
                                type="number"
                                min="0"
                                value={formData.carry_forward_balance}
                                onChange={(e) => setFormData({...formData, carry_forward_balance: parseInt(e.target.value) || 0})}
                                isInvalid={!!formErrors.carry_forward_balance}
                            />
                            <Form.Control.Feedback type="invalid">
                                {formErrors.carry_forward_balance}
                            </Form.Control.Feedback>
                        </Form.Group>
                    </Form>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowCreateModal(false)}>
                        Cancel
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleCreateSubmit}
                        disabled={submitLoading}
                    >
                        {submitLoading ? (
                            <>
                                <div className="spinner-border spinner-border-sm me-2" role="status">
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                Creating...
                            </>
                        ) : (
                            <>
                                <i className="bi bi-plus-circle me-1"></i>
                                Create Balance
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Edit Modal */}
            <Modal show={showEditModal} onHide={() => setShowEditModal(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title className="text-primary">
                        <i className="bi bi-pencil me-2"></i>
                        Edit Leave Balance
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Employee ID <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={formData.employee}
                                        onChange={(e) => setFormData({...formData, employee: e.target.value})}
                                        placeholder="Enter employee ID"
                                        isInvalid={!!formErrors.employee}
                                        disabled
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.employee}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Leave Policy ID <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={formData.leave_policy}
                                        onChange={(e) => setFormData({...formData, leave_policy: e.target.value})}
                                        placeholder="Enter leave policy ID"
                                        isInvalid={!!formErrors.leave_policy}
                                        disabled
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.leave_policy}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Year <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        value={formData.year}
                                        onChange={(e) => setFormData({...formData, year: parseInt(e.target.value)})}
                                        isInvalid={!!formErrors.year}
                                        disabled
                                    >
                                        {generateYearOptions().map(year => (
                                            <option key={year} value={year}>{year}</option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.year}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Total Used Days</Form.Label>
                                    <Form.Control
                                        type="number"
                                        min="0"
                                        value={formData.total_used_days}
                                        onChange={(e) => setFormData({...formData, total_used_days: parseInt(e.target.value) || 0})}
                                        isInvalid={!!formErrors.total_used_days}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.total_used_days}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>
                        <Form.Group className="mb-3">
                            <Form.Label>Carry Forward Balance</Form.Label>
                            <Form.Control
                                type="number"
                                min="0"
                                value={formData.carry_forward_balance}
                                onChange={(e) => setFormData({...formData, carry_forward_balance: parseInt(e.target.value) || 0})}
                                isInvalid={!!formErrors.carry_forward_balance}
                            />
                            <Form.Control.Feedback type="invalid">
                                {formErrors.carry_forward_balance}
                            </Form.Control.Feedback>
                        </Form.Group>
                    </Form>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowEditModal(false)}>
                        Cancel
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleEditSubmit}
                        disabled={submitLoading}
                    >
                        {submitLoading ? (
                            <>
                                <div className="spinner-border spinner-border-sm me-2" role="status">
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                Updating...
                            </>
                        ) : (
                            <>
                                <i className="bi bi-check me-1"></i>
                                Update Balance
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Carry Forward Modal */}
            <Modal show={showCarryForwardModal} onHide={() => setShowCarryForwardModal(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title className="text-success">
                        <i className="bi bi-arrow-right-circle me-2"></i>
                        Carry Forward Leave Balance
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedBalance && (
                        <div>
                            <div className="bg-light p-3 rounded mb-3">
                                <div className="text-center">
                                    <h6 className="mb-1">
                                        {safeGet(selectedBalance, 'employee.employee_first_name', '')} {safeGet(selectedBalance, 'employee.employee_last_name', '')}
                                    </h6>
                                    <p className="text-muted mb-0">
                                        {safeGet(selectedBalance, 'leave_policy.leave_type', 'N/A')} • {selectedBalance.year}
                                    </p>
                                    <p className="mb-0">
                                        <strong>Available Balance: {selectedBalance.leave_balance} days</strong>
                                    </p>
                                </div>
                            </div>
                            <p className="text-muted">
                                This will carry forward the unused leave balance to the next year according to the policy's carry forward limits.
                            </p>
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowCarryForwardModal(false)}>
                        Cancel
                    </Button>
                    <Button
                        variant="success"
                        onClick={handleCarryForwardSubmit}
                        disabled={submitLoading}
                    >
                        {submitLoading ? (
                            <>
                                <div className="spinner-border spinner-border-sm me-2" role="status">
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                Processing...
                            </>
                        ) : (
                            <>
                                <i className="bi bi-arrow-right-circle me-1"></i>
                                Carry Forward
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Bulk Carry Forward Modal */}
            <Modal show={showBulkCarryForwardModal} onHide={() => setShowBulkCarryForwardModal(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title className="text-success">
                        <i className="bi bi-arrow-right-circle me-2"></i>
                        Bulk Carry Forward
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form>
                        <Form.Group className="mb-3">
                            <Form.Label>Company ID <span className="text-danger">*</span></Form.Label>
                            <Form.Control
                                type="text"
                                value={bulkCarryForwardData.company_id}
                                onChange={(e) => setBulkCarryForwardData({...bulkCarryForwardData, company_id: e.target.value})}
                                placeholder="Enter company ID"
                                isInvalid={!!formErrors.company_id}
                            />
                            <Form.Control.Feedback type="invalid">
                                {formErrors.company_id}
                            </Form.Control.Feedback>
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>Year <span className="text-danger">*</span></Form.Label>
                            <Form.Select
                                value={bulkCarryForwardData.year}
                                onChange={(e) => setBulkCarryForwardData({...bulkCarryForwardData, year: parseInt(e.target.value)})}
                                isInvalid={!!formErrors.year}
                            >
                                {generateYearOptions().map(year => (
                                    <option key={year} value={year}>{year}</option>
                                ))}
                            </Form.Select>
                            <Form.Control.Feedback type="invalid">
                                {formErrors.year}
                            </Form.Control.Feedback>
                        </Form.Group>
                        <div className="alert alert-info">
                            <i className="bi bi-info-circle me-2"></i>
                            This will carry forward all leave balances for all employees in the selected company from the specified year to the next year.
                        </div>
                    </Form>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowBulkCarryForwardModal(false)}>
                        Cancel
                    </Button>
                    <Button
                        variant="success"
                        onClick={handleBulkCarryForwardSubmit}
                        disabled={submitLoading}
                    >
                        {submitLoading ? (
                            <>
                                <div className="spinner-border spinner-border-sm me-2" role="status">
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                Processing...
                            </>
                        ) : (
                            <>
                                <i className="bi bi-arrow-right-circle me-1"></i>
                                Bulk Carry Forward
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>
        </div>
    );
};

export default LeaveBalanceComponent;