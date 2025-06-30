'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';

const ItemAssignmentManagementPage = () => {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000';
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // States
    const [assignments, setAssignments] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitLoading, setSubmitLoading] = useState(false);

    // Modal states
    const [showViewModal, setShowViewModal] = useState(false);
    const [showReturnModal, setShowReturnModal] = useState(false);
    const [selectedAssignment, setSelectedAssignment] = useState(null);

    // Form states
    const [returnFormData, setReturnFormData] = useState({
        quantity_to_return: '',
        condition: 'good',
        reason: ''
    });
    const [formErrors, setFormErrors] = useState({});
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Filter states
    const [searchTerm, setSearchTerm] = useState('');
    const [employeeFilter, setEmployeeFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [dateFromFilter, setDateFromFilter] = useState('');
    const [dateToFilter, setDateToFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [assignmentsPerPage] = useState(10);

    // Statistics
    const [statistics, setStatistics] = useState({
        total: 0,
        assigned: 0,
        returned: 0,
        overdue: 0
    });

    // Constants
    const STATUS_OPTIONS = [
        { value: 'assigned', label: 'Assigned' },
        { value: 'returned', label: 'Returned' },
        { value: 'lost', label: 'Lost' },
        { value: 'damaged', label: 'Damaged' }
    ];

    const CONDITION_OPTIONS = [
        { value: 'good', label: 'Good' },
        { value: 'damaged', label: 'Damaged' },
        { value: 'lost', label: 'Lost' },
        { value: 'needs_repair', label: 'Needs Repair' }
    ];

    // Helper functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    const getStatusBadge = (status) => {
        switch (status) {
            case 'assigned': return 'primary';
            case 'returned': return 'success';
            case 'lost': return 'danger';
            case 'damaged': return 'warning';
            default: return 'secondary';
        }
    };

    const getConditionBadge = (condition) => {
        switch (condition) {
            case 'good': return 'success';
            case 'damaged': return 'warning';
            case 'lost': return 'danger';
            case 'needs_repair': return 'info';
            default: return 'secondary';
        }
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
    
    const getEmployeeDisplayName = (employee) => {
        if (!employee) return 'Unknown Employee';
        
        if (employee.employee_first_name && employee.employee_last_name) {
            return `${employee.employee_first_name} ${employee.employee_last_name}`;
        }
        if (employee.full_name) return employee.full_name;
        if (employee.name) return employee.name;
        if (employee.employee_first_name) return employee.employee_first_name;
        if (employee.username) return employee.username;
        if (employee.email) return employee.email;
        
        return `Employee #${employee.id || 'Unknown'}`;
    };

    // API Functions
    const fetchAssignments = useCallback(async () => {
        try {
            const params = new URLSearchParams();
            if (employeeFilter) params.append('employee_id', employeeFilter);
            if (statusFilter) params.append('status', statusFilter);
            if (searchTerm) params.append('search', searchTerm);
            if (dateFromFilter) params.append('date_from', dateFromFilter);
            if (dateToFilter) params.append('date_to', dateToFilter);

            const url = `${API_BASE_URL}/api/service_inventory/item-assignments/get-all-assignments/${params.toString() ? '?' + params.toString() : ''}`;

            const response = await fetch(url, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                const assignmentList = data.assignments || [];
                setAssignments(assignmentList);
                
                // Calculate statistics
                const stats = {
                    total: assignmentList.length,
                    assigned: assignmentList.filter(a => a.status === 'assigned').length,
                    returned: assignmentList.filter(a => a.status === 'returned').length,
                    overdue: assignmentList.filter(a => a.status === 'assigned' && new Date(a.assigned_date) < new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)).length
                };
                setStatistics(stats);
            } else {
                throw new Error('Failed to fetch assignments');
            }
        } catch (error) {
            console.error('Error fetching assignments:', error);
            showAlert('Failed to fetch assignments', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, employeeFilter, statusFilter, searchTerm, dateFromFilter, dateToFilter, showAlert]);

    const fetchEmployees = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                const employees = Array.isArray(data) ? data : (data.employees || data.results || data.data || []);
                const activeEmployees = employees.filter(emp => emp.is_active !== false);
                setEmployees(activeEmployees);
            } else {
                console.error('Failed to fetch employees');
                setEmployees([]);
            }
        } catch (error) {
            console.error('Error fetching employees:', error);
            setEmployees([]);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchInitialData = useCallback(async () => {
        try {
            setLoading(true);
            await Promise.all([fetchEmployees(), fetchAssignments()]);
        } catch (error) {
            console.error('Error fetching initial data:', error);
            showAlert('Failed to load data', 'danger');
        } finally {
            setLoading(false);
        }
    }, [fetchEmployees, fetchAssignments, showAlert]);

    // Effects 
    useEffect(() => {
        fetchInitialData();
    }, [fetchInitialData]);

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (!loading) {
                fetchAssignments();
            }
        }, 500);
        return () => clearTimeout(timeoutId);
    }, [employeeFilter, statusFilter, searchTerm, dateFromFilter, dateToFilter, fetchAssignments, loading]);

    // Form Functions
    const resetReturnForm = () => {
        setReturnFormData({
            quantity_to_return: '',
            condition: 'good',
            reason: ''
        });
        setFormErrors({});
        setSelectedAssignment(null);
    };

    const validateReturnForm = () => {
        const errors = {};
        
        if (!returnFormData.quantity_to_return || returnFormData.quantity_to_return <= 0) {
            errors.quantity_to_return = 'Valid return quantity is required';
        }
        
        if (selectedAssignment) {
            const outstanding = selectedAssignment.quantity_assigned - selectedAssignment.quantity_returned;
            if (parseInt(returnFormData.quantity_to_return) > outstanding) {
                errors.quantity_to_return = `Cannot return more than ${outstanding} items`;
            }
        }
        
        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleReturnInputChange = (e) => {
        const { name, value } = e.target;
        setReturnFormData({
            ...returnFormData,
            [name]: value
        });

        if (formErrors[name]) {
            setFormErrors(prev => ({ ...prev, [name]: '' }));
        }
    };

    // CRUD Operations
    const handleReturnItems = async () => {
        if (!validateReturnForm()) return;

        setSubmitLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_inventory/item-assignments/${selectedAssignment.id}/return-items/`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify({
                    quantity_to_return: parseInt(returnFormData.quantity_to_return),
                    condition: returnFormData.condition,
                    reason: returnFormData.reason.trim() || null
                }),
            });

            const data = await response.json();

            if (response.ok && data.success) {
                setShowReturnModal(false);
                resetReturnForm();
                await fetchAssignments();
                showAlert(data.message || 'Items returned successfully!', 'success');
            } else {
                showAlert(data.error || 'Failed to return items', 'danger');
            }
        } catch (error) {
            console.error('Return items error:', error);
            showAlert('Failed to return items', 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    // Modal Handlers
    const handleViewClick = (assignment) => {
        setSelectedAssignment(assignment);
        setShowViewModal(true);
    };

    const handleReturnClick = (assignment) => {
        setSelectedAssignment(assignment);
        const outstanding = assignment.quantity_assigned - assignment.quantity_returned;
        setReturnFormData({
            quantity_to_return: outstanding.toString(),
            condition: 'good',
            reason: ''
        });
        setShowReturnModal(true);
    };

    // Helper functions for display
    const getEmployeeId = (employee) => {
        if (employee.id !== undefined) return employee.id;
        if (employee.employee_id !== undefined) return employee.employee_id;
        if (employee.pk !== undefined) return employee.pk;
        if (employee.user_id !== undefined) return employee.user_id;
        return `emp_${Math.random().toString(36).substr(2, 9)}`;
    };

    // Filtering
    const filteredAssignments = useMemo(() => {
        return assignments.filter(assignment => {
            const matchesSearch = searchTerm === '' ||
                getEmployeeDisplayName(assignment.employee).toLowerCase().includes(searchTerm.toLowerCase()) ||
                (assignment.item?.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                (assignment.notes || '').toLowerCase().includes(searchTerm.toLowerCase());

            return matchesSearch;
        });
    }, [assignments, searchTerm]);

    // Pagination
    const totalPages = Math.ceil(filteredAssignments.length / assignmentsPerPage);
    const startIndex = (currentPage - 1) * assignmentsPerPage;
    const endIndex = startIndex + assignmentsPerPage;
    const currentAssignments = filteredAssignments.slice(startIndex, endIndex);

    if (loading) {
        return (
            <>
                <PageTitle subName="Inventory Management" title="Item Assignment Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading assignment data...</span>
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
            <PageTitle subName="Inventory Management" title="Item Assignment Management" />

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

            {/* Statistics Cards */}
            <Row className="mb-4">
                <Col md={3}>
                    <Card className="border-0 bg-primary bg-opacity-10">
                        <CardBody>
                            <div className="d-flex align-items-center">
                                <div className="avatar-md bg-primary rounded-circle d-flex align-items-center justify-content-center">
                                    <IconifyIcon icon="solar:box-broken" className="text-white fs-24" />
                                </div>
                                <div className="ms-3">
                                    <h5 className="mb-0">{statistics.total}</h5>
                                    <p className="text-muted mb-0">Total Assignments</p>
                                </div>
                            </div>
                        </CardBody>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="border-0 bg-info bg-opacity-10">
                        <CardBody>
                            <div className="d-flex align-items-center">
                                <div className="avatar-md bg-info rounded-circle d-flex align-items-center justify-content-center">
                                    <IconifyIcon icon="solar:hand-shake-broken" className="text-white fs-24" />
                                </div>
                                <div className="ms-3">
                                    <h5 className="mb-0">{statistics.assigned}</h5>
                                    <p className="text-muted mb-0">Currently Assigned</p>
                                </div>
                            </div>
                        </CardBody>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="border-0 bg-success bg-opacity-10">
                        <CardBody>
                            <div className="d-flex align-items-center">
                                <div className="avatar-md bg-success rounded-circle d-flex align-items-center justify-content-center">
                                    <IconifyIcon icon="solar:check-circle-broken" className="text-white fs-24" />
                                </div>
                                <div className="ms-3">
                                    <h5 className="mb-0">{statistics.returned}</h5>
                                    <p className="text-muted mb-0">Returned Items</p>
                                </div>
                            </div>
                        </CardBody>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="border-0 bg-warning bg-opacity-10">
                        <CardBody>
                            <div className="d-flex align-items-center">
                                <div className="avatar-md bg-warning rounded-circle d-flex align-items-center justify-content-center">
                                    <IconifyIcon icon="solar:clock-circle-broken" className="text-white fs-24" />
                                </div>
                                <div className="ms-3">
                                    <h5 className="mb-0">{statistics.overdue}</h5>
                                    <p className="text-muted mb-0">Overdue (30+ days)</p>
                                </div>
                            </div>
                        </CardBody>
                    </Card>
                </Col>
            </Row>

            <Row>
                <Col xl={12}>
                    <Card>
                        <CardHeader className="border-bottom">
                            <div className="d-flex justify-content-between align-items-center mb-3">
                                <CardTitle as={'h4'} className="mb-0">Item Assignment Management</CardTitle>
                                <div className="d-flex gap-2 align-items-center">
                                    <Badge bg="info" className="fs-12">
                                        Total: {assignments.length}
                                    </Badge>
                                    <Button
                                        variant="outline-info"
                                        size="sm"
                                        onClick={() => fetchAssignments()}
                                        title="Refresh Assignments"
                                    >
                                        <IconifyIcon icon="solar:refresh-broken" />
                                    </Button>
                                </div>
                            </div>

                            {/* Filters */}
                            <Row className="g-3">
                                <Col md={2}>
                                    <Form.Label className="form-label">Search</Form.Label>
                                    <InputGroup>
                                        <InputGroup.Text>
                                            <IconifyIcon icon="solar:magnifer-broken" />
                                        </InputGroup.Text>
                                        <Form.Control
                                            type="text"
                                            placeholder="Search..."
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                        />
                                    </InputGroup>
                                </Col>
                                <Col md={2}>
                                    <Form.Label className="form-label">Employee</Form.Label>
                                    <Form.Select 
                                        value={employeeFilter} 
                                        onChange={(e) => setEmployeeFilter(e.target.value)}
                                    >
                                        <option value="">All Employees</option>
                                        {employees.map((employee, index) => {
                                            const empId = getEmployeeId(employee);
                                            return (
                                                <option key={`emp-filter-${empId}-${index}`} value={empId}>
                                                    {getEmployeeDisplayName(employee)}
                                                </option>
                                            );
                                        })}
                                    </Form.Select>
                                </Col>
                                <Col md={2}>
                                    <Form.Label className="form-label">Status</Form.Label>
                                    <Form.Select 
                                        value={statusFilter} 
                                        onChange={(e) => setStatusFilter(e.target.value)}
                                    >
                                        <option value="">All Status</option>
                                        {STATUS_OPTIONS.map(status => (
                                            <option key={status.value} value={status.value}>
                                                {status.label}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Col>
                                <Col md={2}>
                                    <Form.Label className="form-label">Date From</Form.Label>
                                    <Form.Control
                                        type="date"
                                        value={dateFromFilter}
                                        onChange={(e) => setDateFromFilter(e.target.value)}
                                    />
                                </Col>
                                <Col md={2}>
                                    <Form.Label className="form-label">Date To</Form.Label>
                                    <Form.Control
                                        type="date"
                                        value={dateToFilter}
                                        onChange={(e) => setDateToFilter(e.target.value)}
                                    />
                                </Col>
                                <Col md={2}>
                                    <Form.Label className="form-label">&nbsp;</Form.Label>
                                    <Button
                                        variant="outline-secondary"
                                        className="w-100"
                                        onClick={() => {
                                            setSearchTerm('');
                                            setEmployeeFilter('');
                                            setStatusFilter('');
                                            setDateFromFilter('');
                                            setDateToFilter('');
                                            setCurrentPage(1);
                                        }}
                                    >
                                        Clear
                                    </Button>
                                </Col>
                            </Row>
                        </CardHeader>

                        <CardBody className="p-0">
                            {currentAssignments.length === 0 ? (
                                <div className="text-center py-5">
                                    <IconifyIcon icon="solar:box-broken" className="fs-48 text-muted mb-3" />
                                    <h5 className="text-muted">No Assignments Found</h5>
                                    <p className="text-muted mb-3">
                                        {searchTerm || employeeFilter || statusFilter ? 
                                            'No assignments match your search criteria' : 
                                            'No item assignments have been made yet'
                                        }
                                    </p>
                                </div>
                            ) : (
                                <div className="table-responsive">
                                    <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                        <thead className="bg-light-subtle">
                                            <tr>
                                                <th style={{ width: '50px' }}>#</th>
                                                <th>Employee & Item</th>
                                                <th>Quantities</th>
                                                <th>Status</th>
                                                <th>Dates</th>
                                                <th>Condition</th>
                                                <th style={{ width: '150px' }}>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {currentAssignments.map((assignment, idx) => (
                                                <tr key={assignment.id || idx}>
                                                    <td>{startIndex + idx + 1}</td>
                                                    <td>
                                                        <div className="d-flex align-items-center gap-2">
                                                            <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                <IconifyIcon icon="solar:user-broken" className="text-primary fs-18" />
                                                            </div>
                                                            <div>
                                                                <span className="text-dark fw-medium fs-15">
                                                                    {getEmployeeDisplayName(assignment.employee)}
                                                                </span>
                                                                <div className="small text-muted">
                                                                    Item: {assignment.item?.name || 'N/A'}
                                                                </div>
                                                                {assignment.notes && (
                                                                    <div className="small text-muted">
                                                                        Notes: {assignment.notes}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <div>
                                                            <span className="fw-medium">Assigned: {assignment.quantity_assigned}</span>
                                                            <div className="small text-muted">
                                                                Returned: {assignment.quantity_returned || 0}
                                                            </div>
                                                            <div className="small text-warning">
                                                                Outstanding: {assignment.quantity_assigned - (assignment.quantity_returned || 0)}
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <Badge bg={getStatusBadge(assignment.status)} className="fs-12">
                                                            {assignment.status?.charAt(0).toUpperCase() + assignment.status?.slice(1)}
                                                        </Badge>
                                                    </td>
                                                    <td>
                                                        <div>
                                                            <div className="small">
                                                                <strong>Assigned:</strong> {formatDate(assignment.assigned_date)}
                                                            </div>
                                                            {assignment.return_date && (
                                                                <div className="small text-muted">
                                                                    <strong>Returned:</strong> {formatDate(assignment.return_date)}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td>
                                                        {assignment.return_condition ? (
                                                            <Badge bg={getConditionBadge(assignment.return_condition)} className="fs-12">
                                                                {assignment.return_condition}
                                                            </Badge>
                                                        ) : (
                                                            <span className="text-muted">-</span>
                                                        )}
                                                    </td>
                                                    <td>
                                                        <div className="d-flex gap-1">
                                                            <Button
                                                                variant="light"
                                                                size="sm"
                                                                title="View"
                                                                onClick={() => handleViewClick(assignment)}
                                                            >
                                                                <IconifyIcon icon="solar:eye-broken" className="fs-16" />
                                                            </Button>
                                                            {assignment.status === 'assigned' && (assignment.quantity_assigned - (assignment.quantity_returned || 0)) > 0 && (
                                                                <Button
                                                                    variant="soft-warning"
                                                                    size="sm"
                                                                    title="Return Items"
                                                                    onClick={() => handleReturnClick(assignment)}
                                                                >
                                                                    <IconifyIcon icon="solar:undo-left-broken" className="fs-16" />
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
                                        Showing {startIndex + 1} to {Math.min(endIndex, filteredAssignments.length)} of {filteredAssignments.length} assignments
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
                                                    <li key={`page-${pageNum}`} className={`page-item ${currentPage === pageNum ? 'active' : ''}`}>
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

            {/* View Assignment Modal */}
            <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:eye-broken" className="me-2" />
                        Assignment Details
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedAssignment && (
                        <div>
                            <div className="text-center mb-4">
                                <div className="avatar-xl bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3">
                                    <IconifyIcon icon="solar:box-broken" className="text-primary fs-48" />
                                </div>
                                <h4 className="mb-1">Assignment #{selectedAssignment.id}</h4>
                                <Badge bg={getStatusBadge(selectedAssignment.status)} className="fs-14">
                                    {selectedAssignment.status?.charAt(0).toUpperCase() + selectedAssignment.status?.slice(1)}
                                </Badge>
                            </div>

                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Employee</label>
                                        <p className="text-muted mb-0">{getEmployeeDisplayName(selectedAssignment.employee)}</p>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Item</label>
                                        <p className="text-muted mb-0">{selectedAssignment.item?.name || 'N/A'}</p>
                                    </div>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={4}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Quantity Assigned</label>
                                        <p className="text-muted mb-0">{selectedAssignment.quantity_assigned}</p>
                                    </div>
                                </Col>
                                <Col md={4}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Quantity Returned</label>
                                        <p className="text-muted mb-0">{selectedAssignment.quantity_returned || 0}</p>
                                    </div>
                                </Col>
                                <Col md={4}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Outstanding</label>
                                        <p className="text-warning mb-0 fw-medium">
                                            {selectedAssignment.quantity_assigned - (selectedAssignment.quantity_returned || 0)}
                                        </p>
                                    </div>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Assigned Date</label>
                                        <p className="text-muted mb-0">{formatDate(selectedAssignment.assigned_date)}</p>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Return Date</label>
                                        <p className="text-muted mb-0">{formatDate(selectedAssignment.return_date)}</p>
                                    </div>
                                </Col>
                            </Row>

                            {selectedAssignment.return_condition && (
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Return Condition</label>
                                            <p className="mb-0">
                                                <Badge bg={getConditionBadge(selectedAssignment.return_condition)}>
                                                    {selectedAssignment.return_condition}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Return Reason</label>
                                            <p className="text-muted mb-0">{selectedAssignment.return_reason || 'N/A'}</p>
                                        </div>
                                    </Col>
                                </Row>
                            )}

                            {selectedAssignment.notes && (
                                <Row>
                                    <Col md={12}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Notes</label>
                                            <p className="text-muted mb-0">{selectedAssignment.notes}</p>
                                        </div>
                                    </Col>
                                </Row>
                            )}
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowViewModal(false)}>Close</Button>
                </Modal.Footer>
            </Modal>

            {/* Return Items Modal */}
            <Modal show={showReturnModal} onHide={() => setShowReturnModal(false)} size="md" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:undo-left-broken" className="me-2 text-warning" />
                        Return Items
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedAssignment && (
                        <div>
                            <div className="text-center mb-3">
                                <div className="bg-light rounded p-3">
                                    <div className="row">
                                        <div className="col-6">
                                            <strong>Employee:</strong><br />
                                            {getEmployeeDisplayName(selectedAssignment.employee)}
                                        </div>
                                        <div className="col-6">
                                            <strong>Item:</strong><br />
                                            {selectedAssignment.item?.name || 'N/A'}
                                        </div>
                                    </div>
                                    <div className="row mt-2">
                                        <div className="col-6">
                                            <strong>Assigned:</strong> {selectedAssignment.quantity_assigned}
                                        </div>
                                        <div className="col-6">
                                            <strong>Outstanding:</strong> {selectedAssignment.quantity_assigned - (selectedAssignment.quantity_returned || 0)}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <Form>
                                <Form.Group className="mb-3">
                                    <Form.Label>Quantity to Return <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="quantity_to_return"
                                        value={returnFormData.quantity_to_return}
                                        onChange={handleReturnInputChange}
                                        min="1"
                                        max={selectedAssignment.quantity_assigned - (selectedAssignment.quantity_returned || 0)}
                                        isInvalid={!!formErrors.quantity_to_return}
                                        placeholder="Enter quantity to return"
                                    />
                                    <Form.Control.Feedback type="invalid">{formErrors.quantity_to_return}</Form.Control.Feedback>
                                </Form.Group>

                                <Form.Group className="mb-3">
                                    <Form.Label>Condition <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="condition"
                                        value={returnFormData.condition}
                                        onChange={handleReturnInputChange}
                                    >
                                        {CONDITION_OPTIONS.map(condition => (
                                            <option key={condition.value} value={condition.value}>
                                                {condition.label}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>

                                <Form.Group className="mb-3">
                                    <Form.Label>Return Reason</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={3}
                                        name="reason"
                                        value={returnFormData.reason}
                                        onChange={handleReturnInputChange}
                                        placeholder="Enter reason for return (optional)"
                                    />
                                </Form.Group>

                                <Alert variant="info">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    Items returned in 'Good' condition will be added back to available inventory.
                                </Alert>
                            </Form>
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowReturnModal(false)} disabled={submitLoading}>
                        Cancel
                    </Button>
                    <Button variant="warning" onClick={handleReturnItems} disabled={submitLoading}>
                        {submitLoading ? (
                            <>
                                <div className="spinner-border spinner-border-sm me-2" role="status">
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                Processing...
                            </>
                        ) : (
                            <>
                                <IconifyIcon icon="solar:undo-left-broken" className="me-1" />
                                Return Items
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>
        </>
    );
};

export default ItemAssignmentManagementPage;