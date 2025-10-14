'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import {
    Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form,
    InputGroup, Alert, Badge, Table, Spinner, Modal, Nav, ProgressBar
} from 'react-bootstrap';

import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import BaseURL from '@/components/BaseURL';


const EmployeeSalaryIncrementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // ✅ PERMISSIONS
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('employee-salary-increment-request', ['view', 'create', 'update', 'delete']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    const [hasActiveSalaryAssignment, setHasActiveSalaryAssignment] = useState(false);

    // State Management
    const [activeTab, setActiveTab] = useState('requests');
    const [incrementRequests, setIncrementRequests] = useState([]);
    const [filteredRequests, setFilteredRequests] = useState([]);
    const [currentSalaryInfo, setCurrentSalaryInfo] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Filter States
    const [selectedStatus, setSelectedStatus] = useState('');
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
    const [searchTerm, setSearchTerm] = useState('');

    // Modal States
    const [showModal, setShowModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [modalMode, setModalMode] = useState('create');
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [modalError, setModalError] = useState({ show: false, message: '' });
    const [deleteModalError, setDeleteModalError] = useState({ show: false, message: '' });

    // Form States
    const [formData, setFormData] = useState({
        increment_amount: ''
    });

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Helper Functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    const showModalError = useCallback((message) => {
        setModalError({ show: true, message });
    }, []);

    const clearModalError = useCallback(() => {
        setModalError({ show: false, message: '' });
    }, []);

    const showDeleteModalError = useCallback((message) => {
        setDeleteModalError({ show: true, message });
    }, []);

    const clearDeleteModalError = useCallback(() => {
        setDeleteModalError({ show: false, message: '' });
    }, []);

    const formatCurrency = (amount) => {
        if (!amount) return '0.00';
        return new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

    // Status options
    const statusOptions = [
        { value: '', label: 'All Status' },
        { value: 'Pending', label: 'Pending' },
        { value: 'Approved', label: 'Approved' },
        { value: 'Rejected', label: 'Rejected' },
        { value: 'Cancelled', label: 'Cancelled' }
    ];

    // Year options
    const yearOptions = useMemo(() => {
        const currentYear = new Date().getFullYear();
        const years = [];
        for (let i = currentYear - 2; i <= currentYear + 1; i++) {
            years.push({ value: i.toString(), label: i.toString() });
        }
        return years;
    }, []);

    // API Functions
    const fetchMyIncrementRequests = useCallback(async () => {
        try {
            const params = new URLSearchParams();
            if (selectedStatus) params.append('status', selectedStatus);
            
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/salary-appraisal/my-salary-increment-requests/?${params}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            
            if (response.ok) {
                const data = await response.json();
                setIncrementRequests(data);
            } else {
                throw new Error('Failed to fetch increment requests');
            }
        } catch (error) {
            console.error('Error fetching increment requests:', error);
            showAlert('Failed to load increment requests', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, selectedStatus, showAlert]);

    const fetchCurrentSalaryInfo = useCallback(async () => {
        try {
            // Get current user's employee ID from localStorage or user profile
            const currentUser = JSON.parse(localStorage.getItem('user_data') || '{}');
            const currentEmployeeId = currentUser.username || currentUser.employee_id;
            
            if (!currentEmployeeId) {
                console.error('Current employee ID not found');
                showAlert('Unable to identify current employee', 'danger');
                setHasActiveSalaryAssignment(false);
                return;
            }
            
            // Fetch employee's current salary structure assignment using the new endpoint
            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/employee-salary-structures/fetch-current-assignment/?employee_id=${currentEmployeeId}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                }
            );
            
            if (response.ok) {
                const data = await response.json();
                
                // Set current salary info from the response
                setCurrentSalaryInfo({
                    employee_id: data.employee.employee_id,
                    employee_name: data.employee.full_name,
                    current_salary: parseFloat(data.base_salary),
                    custom_base_salary: data.custom_base_salary ? parseFloat(data.custom_base_salary) : null,
                    salary_structure: data.structure_name,
                    salary_structure_id: data.salary_structure.id,
                    salary_structure_details: data.salary_structure,
                    company_name: data.company_name,
                    designation: data.employee.employee_status || 'N/A',
                    effective_from: data.effective_from,
                    effective_to: data.effective_to,
                    last_increment_date: data.effective_from,
                    last_increment_amount: 0, // Calculate from history if needed
                    assignment_id: data.id,
                    is_active: data.is_active
                });
                setHasActiveSalaryAssignment(true); // ✅ Set to true on success
            } else if (response.status === 404) {
                console.warn('No active salary structure found for current employee');
                showAlert('No salary structure assigned to your account', 'warning');
                setHasActiveSalaryAssignment(false); // ✅ Set to false on 404
            } else {
                throw new Error('Failed to fetch salary structure assignment');
            }
        } catch (error) {
            console.error('Error fetching salary info:', error);
            showAlert('Failed to load salary information', 'danger');
            setHasActiveSalaryAssignment(false); // ✅ Set to false on error
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const createIncrementRequest = async () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create increment requests', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            clearModalError();
            
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/salary-appraisal/create-salary-increment/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    increment_amount: formData.increment_amount
                })
            });

            if (response.ok) {
                showAlert('Salary increment request submitted successfully', 'success');
                fetchMyIncrementRequests();
                fetchCurrentSalaryInfo();
                handleCloseModal();
            } else {
                const error = await response.json();
                showModalError(error.error || 'Failed to submit increment request');
            }
        } catch (error) {
            console.error('Error creating request:', error);
            showModalError('Failed to submit increment request');
        } finally {
            setSubmitting(false);
        }
    };

    const updateIncrementRequest = async () => {
        if (!uiPermissions.canUpdate) {
            showModalError('You do not have permission to update increment requests');
            return;
        }

        try {
            setSubmitting(true);
            clearModalError();
            
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/salary-appraisal/${selectedRequest.id}/update-salary-increment/`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    increment_amount: formData.increment_amount
                })
            });

            if (response.ok) {
                showAlert('Increment request updated successfully', 'success');
                fetchMyIncrementRequests();
                handleCloseModal();
            } else {
                const error = await response.json();
                showModalError(error.error || 'Failed to update increment request');
            }
        } catch (error) {
            console.error('Error updating request:', error);
            showModalError('Failed to update increment request');
        } finally {
            setSubmitting(false);
        }
    };

    const deleteIncrementRequest = async () => {
        if (!uiPermissions.canDelete) {
            showDeleteModalError('You do not have permission to delete increment requests');
            return;
        }

        try {
            setSubmitting(true);
            clearDeleteModalError();
            
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/salary-appraisal/${selectedRequest.id}/delete-salary-increment/`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                showAlert('Increment request deleted successfully', 'success');
                fetchMyIncrementRequests();
                handleCloseDeleteModal();
            } else {
                const error = await response.json();
                showDeleteModalError(error.error || 'Failed to delete increment request');
            }
        } catch (error) {
            console.error('Error deleting request:', error);
            showDeleteModalError('Failed to delete increment request');
        } finally {
            setSubmitting(false);
        }
    };

    const fetchRequestDetails = async (requestId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/salary-appraisal/${requestId}/fetch-salary-increment-request/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            
            if (response.ok) {
                const data = await response.json();
                setSelectedRequest(data);
                setShowDetailsModal(true);
            } else {
                throw new Error('Failed to fetch request details');
            }
        } catch (error) {
            console.error('Error fetching request details:', error);
            showAlert('Failed to load request details', 'danger');
        }
    };

    // Modal Handlers
    const handleShowModal = (mode, request = null) => {
        if (mode === 'create' && !uiPermissions.canCreate) {
            showAlert('You do not have permission to create increment requests', 'warning');
            return;
        }
        if (mode === 'edit' && !uiPermissions.canUpdate) {
            showAlert('You do not have permission to update increment requests', 'warning');
            return;
        }

        setModalMode(mode);
        setSelectedRequest(request);

        if (mode === 'create') {
            setFormData({
                increment_amount: ''
            });
        } else if (request) {
            setFormData({
                increment_amount: request.increment_by
            });
        }

        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setSelectedRequest(null);
        setFormData({
            increment_amount: ''
        });
        clearModalError();
    };

    const handleShowDeleteModal = (request) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete increment requests', 'warning');
            return;
        }
        setSelectedRequest(request);
        setShowDeleteModal(true);
    };

    const handleCloseDeleteModal = () => {
        setShowDeleteModal(false);
        setSelectedRequest(null);
        clearDeleteModalError();
    };

    const handleSubmit = () => {
        if (modalMode === 'create') {
            createIncrementRequest();
        } else if (modalMode === 'edit') {
            updateIncrementRequest();
        }
    };

    const getStatusBadge = (status) => {
        const statusMap = {
            'Pending': 'warning',
            'Approved': 'success',
            'Rejected': 'danger',
            'Cancelled': 'secondary'
        };
        return statusMap[status] || 'secondary';
    };

    const calculateFinalSalary = useCallback(() => {
        if (currentSalaryInfo && formData.increment_amount) {
            return parseFloat(currentSalaryInfo.current_salary) + parseFloat(formData.increment_amount);
        }
        return currentSalaryInfo ? currentSalaryInfo.current_salary : 0;
    }, [currentSalaryInfo, formData.increment_amount]);

    const calculateIncrementPercentage = useCallback(() => {
        if (currentSalaryInfo && formData.increment_amount) {
            return ((parseFloat(formData.increment_amount) / parseFloat(currentSalaryInfo.current_salary)) * 100).toFixed(2);
        }
        return 0;
    }, [currentSalaryInfo, formData.increment_amount]);

    // Initial data loading
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            const loadData = async () => {
                setLoading(true);
                await Promise.all([
                    fetchMyIncrementRequests(),
                    fetchCurrentSalaryInfo()
                ]);
                setLoading(false);
            };
            loadData();
        }
    }, [permissionsLoading, uiPermissions.canView, fetchMyIncrementRequests, fetchCurrentSalaryInfo]);

    // Refresh data when filters change
    useEffect(() => {
        if (uiPermissions.canView) {
            fetchMyIncrementRequests();
        }
    }, [selectedStatus, uiPermissions.canView, fetchMyIncrementRequests]);

    // Filter requests
    useEffect(() => {
        let filtered = incrementRequests;

        if (selectedYear) {
            filtered = filtered.filter(request => {
                const requestYear = new Date(request.created_at).getFullYear().toString();
                return requestYear === selectedYear;
            });
        }

        if (searchTerm.trim()) {
            const searchLower = searchTerm.toLowerCase();
            filtered = filtered.filter(request =>
                request.employee_name?.toLowerCase().includes(searchLower) ||
                request.status?.toLowerCase().includes(searchLower) ||
                request.id.toString().includes(searchLower)
            );
        }

        setFilteredRequests(filtered);
    }, [incrementRequests, searchTerm, selectedYear]);

    if (loading) {
        return (
            <>
                <PageTitle subName="Salary Appraisal" title="My Salary Increment Requests" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading your salary information...</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="employee-salary-increment-request" requiredAction="view">
            <>
                <PageTitle subName="Salary Appraisal" title="My Salary Increment Requests" />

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

                {/* Current Salary Info Card */}
                {currentSalaryInfo && (
                    <Row className="mb-4">
                        <Col xl={12}>
                            <Card className="border-0 bg-gradient" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
                                <CardBody className="">
                                    <Row className="align-items-center">
                                        <Col md={3}>
                                            <div className="text-center">
                                                <h6 className=" mb-2">Current Salary</h6>
                                                <h2 className="mb-0">৳{formatCurrency(currentSalaryInfo.current_salary)}</h2>
                                                <small className="">{currentSalaryInfo.designation}</small>
                                            </div>
                                        </Col>
                                        <Col md={3}>
                                            <div className="text-center">
                                                <h6 className=" mb-2">Salary Structure</h6>
                                                <h5 className="mb-0">{currentSalaryInfo.salary_structure}</h5>
                                            </div>
                                        </Col>
                                        <Col md={3}>
                                            <div className="text-center">
                                                <h6 className=" mb-2">Last Increment</h6>
                                                <h5 className="mb-0">৳{formatCurrency(currentSalaryInfo.last_increment_amount)}</h5>
                                                <small className="">
                                                    {new Date(currentSalaryInfo.last_increment_date).toLocaleDateString()}
                                                </small>
                                            </div>
                                        </Col>
                                        <Col md={3}>
                                            <div className="text-center">
                                                <h6 className=" mb-2">Employee ID</h6>
                                                <h5 className="mb-0">{currentSalaryInfo.employee_id}</h5>
                                                <small className="">{currentSalaryInfo.employee_name}</small>
                                            </div>
                                        </Col>
                                    </Row>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* Quick Stats */}
                <Row className="mb-4">
                    <Col md={3}>
                        <Card className="border-0 bg-primary bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="bi-file-text" className="text-primary fs-24 mb-2" />
                                <h4 className="mb-1 text-primary">{incrementRequests.length}</h4>
                                <small className="text-muted">Total Requests</small>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-warning bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="bi-clock" className="text-warning fs-24 mb-2" />
                                <h4 className="mb-1 text-warning">
                                    {incrementRequests.filter(r => r.status === 'Pending').length}
                                </h4>
                                <small className="text-muted">Pending</small>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-success bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="bi-check-circle" className="text-success fs-24 mb-2" />
                                <h4 className="mb-1 text-success">
                                    {incrementRequests.filter(r => r.status === 'Approved').length}
                                </h4>
                                <small className="text-muted">Approved</small>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-danger bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="bi-x-circle" className="text-danger fs-24 mb-2" />
                                <h4 className="mb-1 text-danger">
                                    {incrementRequests.filter(r => r.status === 'Rejected').length}
                                </h4>
                                <small className="text-muted">Rejected</small>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* Main Content */}
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader className="border-bottom">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <CardTitle as={'h4'} className="mb-0">
                                        My Increment Requests
                                    </CardTitle>
                                    {uiPermissions.canCreate && hasActiveSalaryAssignment && (
                                        <Button
                                            variant="primary"
                                            onClick={() => handleShowModal('create')}
                                            disabled={submitting}
                                        >
                                            <IconifyIcon icon="bi-plus-circle" className="me-1" />
                                            Request Increment
                                        </Button>
                                    )}
                                </div>

                                {/* Filters */}
                                <Row className="g-3">
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label className="small">Status</Form.Label>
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
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label className="small">Year</Form.Label>
                                            <Form.Select
                                                value={selectedYear}
                                                onChange={(e) => setSelectedYear(e.target.value)}
                                            >
                                                {yearOptions.map(year => (
                                                    <option key={year.value} value={year.value}>
                                                        {year.label}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group>
                                            <Form.Label className="small">Search</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="bi-search" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search by ID or status..."
                                                    value={searchTerm}
                                                    onChange={(e) => setSearchTerm(e.target.value)}
                                                />
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>
                                </Row>
                            </CardHeader>

                            <CardBody className="p-0">
                                {filteredRequests.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="bi-file-text" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Increment Requests Found</h5>
                                        <p className="text-muted">
                                            {incrementRequests.length === 0
                                                ? 'You haven\'t submitted any salary increment requests yet.'
                                                : 'No requests match your current search criteria.'
                                            }
                                        </p>
                                        {uiPermissions.canCreate && hasActiveSalaryAssignment && incrementRequests.length === 0 && (
                                            <Button
                                                variant="primary"
                                                onClick={() => handleShowModal('create')}
                                            >
                                                <IconifyIcon icon="bi-plus-circle" className="me-1" />
                                                Submit Your First Request
                                            </Button>
                                        )}
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <Table className="align-middle text-nowrap table-hover mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th>#</th>
                                                    <th>Request ID</th>
                                                    <th>Current Salary</th>
                                                    <th>Requested Increment</th>
                                                    <th>Expected Salary</th>
                                                    <th>Final Salary</th>
                                                    <th>Status</th>
                                                    <th>Date</th>
                                                    <th style={{ width: '150px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {filteredRequests.map((request, idx) => (
                                                    <tr key={request.id}>
                                                        <td>{idx + 1}</td>
                                                        <td>
                                                            <Badge bg="info">#{request.id}</Badge>
                                                        </td>
                                                        <td>
                                                            <div className="fw-medium">৳{formatCurrency(request.current_salary)}</div>
                                                        </td>
                                                        <td>
                                                            <div className="text-success fw-medium">
                                                                +৳{formatCurrency(request.increment_by)}
                                                            </div>
                                                            <small className="text-muted">
                                                                ({((request.increment_by / request.current_salary) * 100).toFixed(2)}%)
                                                            </small>
                                                        </td>
                                                        <td>
                                                            <div className="fw-medium text-primary">
                                                                ৳{formatCurrency(request.employee_requested_final_salary)}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            {request.final_salary ? (
                                                                <div className="fw-medium text-success">
                                                                    ৳{formatCurrency(request.final_salary)}
                                                                </div>
                                                            ) : (
                                                                <small className="text-muted">Pending</small>
                                                            )}
                                                        </td>
                                                        <td>
                                                            <Badge bg={getStatusBadge(request.status)}>
                                                                {request.status}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <small className="text-muted">
                                                                {new Date(request.created_at).toLocaleDateString()}
                                                            </small>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <Button
                                                                    variant="soft-info"
                                                                    size="sm"
                                                                    onClick={() => fetchRequestDetails(request.id)}
                                                                    title="View Details"
                                                                >
                                                                    <IconifyIcon icon="bi-eye" />
                                                                </Button>
                                                                {uiPermissions.canUpdate && request.status === 'Pending' && (
                                                                    <Button
                                                                        variant="soft-primary"
                                                                        size="sm"
                                                                        onClick={() => handleShowModal('edit', request)}
                                                                        disabled={submitting}
                                                                        title="Edit Request"
                                                                    >
                                                                        <IconifyIcon icon="bi-pencil" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canDelete && request.status === 'Pending' && (
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        onClick={() => handleShowDeleteModal(request)}
                                                                        disabled={submitting}
                                                                        title="Delete Request"
                                                                    >
                                                                        <IconifyIcon icon="bi-trash" />
                                                                    </Button>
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

                            <CardFooter>
                                <div className="d-flex justify-content-between align-items-center">
                                    <span className="text-muted">
                                        Showing {filteredRequests.length} of {incrementRequests.length} requests
                                    </span>
                                </div>
                            </CardFooter>
                        </Card>
                    </Col>
                </Row>

                {/* Create/Edit Modal */}
                <Modal show={showModal} onHide={handleCloseModal} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="bi-file-text" className="me-2" />
                            {modalMode === 'create' ? 'Request Salary Increment' : 'Edit Increment Request'}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {modalError.show && (
                            <Alert variant="danger" dismissible onClose={clearModalError} className="mb-3">
                                {modalError.message}
                            </Alert>
                        )}

                        {/* Current Salary Info */}
                        {currentSalaryInfo && (
                            <Card className="mb-4 border bg-light">
                                <CardBody>
                                    <h6 className="mb-3">Current Salary Information</h6>
                                    <Row>
                                        <Col md={6}>
                                            <div className="mb-2">
                                                <small className="text-muted">Current Salary</small>
                                                <div className="fw-bold fs-5">৳{formatCurrency(currentSalaryInfo.current_salary)}</div>
                                            </div>
                                        </Col>
                                        <Col md={6}>
                                            <div className="mb-2">
                                                <small className="text-muted">Designation</small>
                                                <div className="fw-medium">{currentSalaryInfo.designation}</div>
                                            </div>
                                        </Col>
                                        <Col md={6}>
                                            <div className="mb-2">
                                                <small className="text-muted">Salary Structure</small>
                                                <div className="fw-medium">{currentSalaryInfo.salary_structure}</div>
                                            </div>
                                        </Col>
                                        <Col md={6}>
                                            <div className="mb-2">
                                                <small className="text-muted">Last Increment</small>
                                                <div className="fw-medium">
                                                    ৳{formatCurrency(currentSalaryInfo.last_increment_amount)} 
                                                    <small className="text-muted ms-2">
                                                        ({new Date(currentSalaryInfo.last_increment_date).toLocaleDateString()})
                                                    </small>
                                                </div>
                                            </div>
                                        </Col>
                                    </Row>
                                </CardBody>
                            </Card>
                        )}

                        <Form>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Requested Increment Amount (৳) <span className="text-danger">*</span>
                                </Form.Label>
                                <InputGroup>
                                    <InputGroup.Text>৳</InputGroup.Text>
                                    <Form.Control
                                        type="number"
                                        value={formData.increment_amount}
                                        onChange={(e) => setFormData({ ...formData, increment_amount: e.target.value })}
                                        disabled={submitting}
                                        placeholder="Enter increment amount"
                                        min="0"
                                        step="0.01"
                                        required
                                    />
                                </InputGroup>
                                <Form.Text className="text-muted">
                                    Enter the amount you would like to request as a salary increment
                                </Form.Text>
                            </Form.Group>

                            {/* Calculation Preview */}
                            {formData.increment_amount && currentSalaryInfo && (
                                <Card className="border-success mb-3">
                                    <CardBody className="bg-success bg-opacity-10">
                                        <h6 className="mb-3 text-success">Increment Calculation</h6>
                                        <Row>
                                            <Col md={4}>
                                                <div className="text-center p-3 bg-white rounded">
                                                    <small className="text-muted d-block mb-1">Current Salary</small>
                                                    <h5 className="mb-0">৳{formatCurrency(currentSalaryInfo.current_salary)}</h5>
                                                </div>
                                            </Col>
                                            <Col md={4}>
                                                <div className="text-center p-3 bg-white rounded">
                                                    <small className="text-muted d-block mb-1">Increment Amount</small>
                                                    <h5 className="mb-0 text-success">
                                                        +৳{formatCurrency(formData.increment_amount)}
                                                    </h5>
                                                    <small className="text-muted">({calculateIncrementPercentage()}% increase)</small>
                                                </div>
                                            </Col>
                                            <Col md={4}>
                                                <div className="text-center p-3 bg-white rounded">
                                                    <small className="text-muted d-block mb-1">Expected New Salary</small>
                                                    <h5 className="mb-0 text-primary">৳{formatCurrency(calculateFinalSalary())}</h5>
                                                </div>
                                            </Col>
                                        </Row>

                                        {/* Visual Progress */}
                                        {/* <div className="mt-3">
                                            <div className="d-flex justify-content-between mb-1">
                                                <small>Salary Progression</small>
                                                <small className="text-success">+{calculateIncrementPercentage()}%</small>
                                            </div>
                                            <ProgressBar 
                                                now={100} 
                                                variant="success"
                                                style={{ height: '8px' }}
                                            />
                                            <div className="d-flex justify-content-between mt-1">
                                                <small className="text-muted">
                                                    ৳{formatCurrency(currentSalaryInfo.current_salary)}
                                                </small>
                                                <small className="text-success fw-bold">
                                                    ৳{formatCurrency(calculateFinalSalary())}
                                                </small>
                                            </div>
                                        </div> */}
                                    </CardBody>
                                </Card>
                            )}

                            <Alert variant="info" className="mb-0">
                                <small>
                                    <IconifyIcon icon="bi-info-circle" className="me-1" />
                                    <strong>Note:</strong> Your salary increment request will be sent to the approval authority. 
                                    You will be notified once a decision has been made.
                                </small>
                            </Alert>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleCloseModal} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleSubmit}
                            disabled={submitting || !formData.increment_amount || parseFloat(formData.increment_amount) <= 0}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    {modalMode === 'create' ? 'Submitting...' : 'Updating...'}
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="bi-check-circle" className="me-1" />
                                    {modalMode === 'create' ? 'Submit Request' : 'Update Request'}
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Details Modal */}
                <Modal show={showDetailsModal} onHide={() => setShowDetailsModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="bi-file-text" className="me-2" />
                            Increment Request Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedRequest && (
                            <div>
                                <Row className="mb-4">
                                    <Col md={6}>
                                        <h6>Request Information</h6>
                                        <div className="mb-3">
                                            <strong>Request ID:</strong> #{selectedRequest.id}<br />
                                            <strong>Status:</strong>{' '}
                                            <Badge bg={getStatusBadge(selectedRequest.status)}>
                                                {selectedRequest.status}
                                            </Badge><br />
                                            <strong>Employee:</strong> {selectedRequest.employee_name} ({selectedRequest.employee})
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <h6>Timeline</h6>
                                        <div className="mb-3">
                                            <strong>Submitted:</strong>{' '}
                                            {new Date(selectedRequest.created_at).toLocaleString()}<br />
                                            <strong>Last Updated:</strong>{' '}
                                            {new Date(selectedRequest.updated_at).toLocaleString()}
                                        </div>
                                    </Col>
                                </Row>

                                <Card className="border mb-3">
                                    <CardBody>
                                        <h6 className="mb-3">Salary Details</h6>
                                        <Row>
                                            <Col md={3}>
                                                <div className="text-center p-3 border rounded">
                                                    <small className="text-muted d-block mb-2">Current Salary</small>
                                                    <h5 className="mb-0">৳{formatCurrency(selectedRequest.current_salary)}</h5>
                                                </div>
                                            </Col>
                                            <Col md={3}>
                                                <div className="text-center p-3 border rounded">
                                                    <small className="text-muted d-block mb-2">Requested Increment</small>
                                                    <h5 className="mb-0 text-success">
                                                        +৳{formatCurrency(selectedRequest.increment_by)}
                                                    </h5>
                                                    <small className="text-muted">
                                                        ({((selectedRequest.increment_by / selectedRequest.current_salary) * 100).toFixed(2)}%)
                                                    </small>
                                                </div>
                                            </Col>
                                            <Col md={3}>
                                                <div className="text-center p-3 border rounded">
                                                    <small className="text-muted d-block mb-2">Expected Salary</small>
                                                    <h5 className="mb-0 text-primary">
                                                        ৳{formatCurrency(selectedRequest.employee_requested_final_salary)}
                                                    </h5>
                                                </div>
                                            </Col>
                                            <Col md={3}>
                                                <div className="text-center p-3 border rounded">
                                                    <small className="text-muted d-block mb-2">
                                                        {selectedRequest.status === 'Approved' ? 'Approved' : 'Final'} Salary
                                                    </small>
                                                    <h5 className="mb-0 text-success">
                                                        {selectedRequest.final_salary 
                                                            ? `৳${formatCurrency(selectedRequest.final_salary)}`
                                                            : 'Pending'}
                                                    </h5>
                                                </div>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>

                                {selectedRequest.status === 'Approved' && selectedRequest.final_increment && (
                                    <Alert variant="success">
                                        <h6 className="alert-heading">
                                            <IconifyIcon icon="bi-check-circle-fill" className="me-2" />
                                            Request Approved
                                        </h6>
                                        <hr />
                                        <p className="mb-0">
                                            Your salary increment request has been approved! 
                                            Final approved increment: <strong>৳{formatCurrency(selectedRequest.final_increment)}</strong>
                                        </p>
                                        {selectedRequest.final_salary !== selectedRequest.employee_requested_final_salary && (
                                            <p className="mb-0 mt-2">
                                                <small className="text-muted">
                                                    Note: The approved amount differs from your requested amount.
                                                </small>
                                            </p>
                                        )}
                                    </Alert>
                                )}

                                {selectedRequest.status === 'Rejected' && (
                                    <Alert variant="danger">
                                        <h6 className="alert-heading">
                                            <IconifyIcon icon="bi-x-circle-fill" className="me-2" />
                                            Request Rejected
                                        </h6>
                                        <p className="mb-0">
                                            Unfortunately, your salary increment request has been rejected.
                                        </p>
                                    </Alert>
                                )}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowDetailsModal(false)}>
                            Close
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Delete Confirmation Modal */}
                <Modal show={showDeleteModal} onHide={handleCloseDeleteModal} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="bi-exclamation-triangle" className="me-2" />
                            Delete Increment Request
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {deleteModalError.show && (
                            <Alert variant="danger" dismissible onClose={clearDeleteModalError} className="mb-3">
                                {deleteModalError.message}
                            </Alert>
                        )}
                        {selectedRequest && (
                            <div>
                                <Alert variant="warning" className="d-flex align-items-center">
                                    <IconifyIcon icon="bi-info-circle" className="me-2" />
                                    <div>
                                        <strong>Warning:</strong> This action cannot be undone.
                                    </div>
                                </Alert>

                                <h6>Request Details:</h6>
                                <div className="bg-light p-3 rounded mb-3">
                                    <div><strong>Request ID:</strong> #{selectedRequest.id}</div>
                                    <div><strong>Requested Increment:</strong> ৳{formatCurrency(selectedRequest.increment_by)}</div>
                                    <div><strong>Expected Salary:</strong> ৳{formatCurrency(selectedRequest.employee_requested_final_salary)}</div>
                                    <div>
                                        <strong>Status:</strong>{' '}
                                        <Badge bg={getStatusBadge(selectedRequest.status)}>
                                            {selectedRequest.status}
                                        </Badge>
                                    </div>
                                </div>

                                <p className="mb-0">
                                    Are you sure you want to delete this increment request?
                                </p>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleCloseDeleteModal} disabled={submitting}>
                            <IconifyIcon icon="bi-x-circle" className="me-1" />
                            Cancel
                        </Button>
                        <Button
                            variant="danger"
                            onClick={deleteIncrementRequest}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="bi-trash" className="me-1" />
                                    Yes, Delete Request
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                <style jsx>{`
                    .fs-24 {
                        font-size: 1.5rem;
                    }
                    .fs-48 {
                        font-size: 3rem;
                    }
                    .table-hover tbody tr:hover {
                        background-color: rgba(0, 0, 0, 0.02);
                    }
                    .cursor-pointer {
                        cursor: pointer;
                    }
                `}</style>
            </>
        </PageAccessGuard>
    );
};

export default EmployeeSalaryIncrementPage;