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
import { secureTokenManager } from '@/utils/secureTokenManager';

const EmployeeSalaryIncrementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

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
        increment_percentage: ''
    });

    const [calculatedIncrement, setCalculatedIncrement] = useState(0);
    const [approvalLayers, setApprovalLayers] = useState([]);
    const [loadingApprovalLayers, setLoadingApprovalLayers] = useState(false);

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
            const currentUser = JSON.parse(localStorage.getItem('user_data') || '{}');
            const currentEmployeeId = currentUser.username || currentUser.employee_id;

            if (!currentEmployeeId) {
                console.error('Current employee ID not found');
                showAlert('Unable to identify current employee', 'danger');
                setHasActiveSalaryAssignment(false);
                return;
            }

            const response = await fetch(
                `${API_BASE_URL}/api/salary_appraisal/salary-appraisal/fetch-utils/?employee_id=${currentEmployeeId}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                }
            );

            if (response.ok) {
                const data = await response.json();

                // Map the API response to match our needs
                setCurrentSalaryInfo({
                    assignment_id: data.id,
                    employee_id: data.employee.employee_id,
                    employee_name: data.employee_full_name,
                    current_salary: parseFloat(data.base_salary) || 0, // This is the key field
                    custom_base_salary: parseFloat(data.custom_base_salary) || 0,
                    salary_structure: data.structure_name,
                    salary_structure_id: data.salary_structure.id,
                    salary_structure_details: data.salary_structure,
                    company_name: data.company_name,
                    designation: data.employee.employee_status || 'Active',
                    effective_from: data.effective_from,
                    effective_to: data.effective_to,
                    is_active: data.is_active,
                    last_increment_amount: 0,
                    last_increment_date: data.effective_from
                });
                setHasActiveSalaryAssignment(true);
            } else {
                throw new Error('Failed to fetch salary info');
            }
        } catch (error) {
            console.error('Error fetching salary info:', error);
            showAlert('Failed to load current salary information', 'danger');
            setHasActiveSalaryAssignment(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchUtils = useCallback(async () => {
        try {
            const response = await fetch(
                `${API_BASE_URL}/api/salary_appraisal/salary-appraisal/fetch-utils/`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                }
            );

            if (response.ok) {
                const data = await response.json();
                // data will contain: companies, locations, departments, designations, salary_structures
                // Store these in state variables as needed
                return data;
            } else {
                throw new Error('Failed to fetch utilities');
            }
        } catch (error) {
            console.error('Error fetching utils:', error);
            showAlert('Failed to load form utilities', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchApprovalLayers = useCallback(async (requestId) => {
        setLoadingApprovalLayers(true);
        try {
            const response = await fetch(
                `${API_BASE_URL}/api/salary_appraisal/salary-increment-signatory-approval-layer/fetch-all-by-salary-request-id/?salary_increment_request_id=${requestId}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                }
            );

            if (response.ok) {
                const data = await response.json();
                setApprovalLayers(data);
            } else {
                throw new Error('Failed to fetch approval layers');
            }
        } catch (error) {
            console.error('Error fetching approval layers:', error);
            showAlert('Failed to load approval layers', 'danger');
        } finally {
            setLoadingApprovalLayers(false);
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
                    increment_percentage: formData.increment_percentage
                }),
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
    const handleViewDetails = async (request) => {
        setSelectedRequest(request);
        setShowDetailsModal(true);
        await fetchApprovalLayers(request.id);
    };

    const handleOpenModal = (mode, request = null) => {
        setModalMode(mode);
        setSelectedRequest(request);
        clearModalError();

        if (mode === 'edit' && request) {
            setFormData({
                increment_percentage: request.increment_percentage || ''
            });
            setCalculatedIncrement(calculateIncrement(request.increment_percentage, request.current_salary));
        } else {
            setFormData({
                increment_percentage: ''
            });
            setCalculatedIncrement(0);
        }
        setShowModal(true);
    };

    const handlePercentageChange = (e) => {
        const value = e.target.value;
        const decimalPlaces = value.includes('.') ? value.split('.')[1].length : 0;

        if (decimalPlaces > 2) {
            showModalError('Increment percentage cannot have more than 2 decimal places');
            return;
        }

        clearModalError();
        setFormData({ increment_percentage: value });

        if (currentSalaryInfo && value) {
            const increment = calculateIncrement(value, currentSalaryInfo.current_salary);
            setCalculatedIncrement(increment);
        } else {
            setCalculatedIncrement(0);
        }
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

    const calculateIncrement = useCallback((percentage, currentSalary) => {
        if (!percentage || !currentSalary) return 0;
        return (parseFloat(currentSalary) * parseFloat(percentage)) / 100;
    }, []);

    const calculateFinalSalary = useCallback((percentage, currentSalary) => {
        if (!percentage || !currentSalary) return currentSalary;
        const increment = calculateIncrement(percentage, currentSalary);
        return parseFloat(currentSalary) + increment;
    }, [calculateIncrement]);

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
        if (uiPermissions.canView && !permissionsLoading) {
            const loadData = async () => {
                setLoading(true);
                await fetchCurrentSalaryInfo();
                await fetchMyIncrementRequests();
                setLoading(false);
            };
            loadData();
        }
    }, [uiPermissions.canView, permissionsLoading, fetchCurrentSalaryInfo, fetchMyIncrementRequests]);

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
                                            onClick={() => handleOpenModal('create')}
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
                                                onClick={() => handleOpenModal('create')}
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
                                                            <div>
                                                                <strong>{request.increment_percentage}%</strong>
                                                                <small className="text-success d-block">
                                                                    +৳{formatCurrency(calculateIncrement(request.increment_percentage, request.current_salary))}
                                                                </small>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="fw-medium text-primary">
                                                                ৳{formatCurrency(calculateFinalSalary(request.increment_percentage, request.current_salary))}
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
                                                                    onClick={() => fetchRequestDetails(request.id)}
                                                                    title="View Details"
                                                                >
                                                                    <IconifyIcon icon="bi-eye" />
                                                                </Button>
                                                                {uiPermissions.canUpdate && request.status === 'Pending' && (
                                                                    <Button
                                                                        variant="soft-primary"
                                                                        onClick={() => handleOpenModal('edit', request)}
                                                                        disabled={submitting}
                                                                        title="Edit Request"
                                                                    >
                                                                        <IconifyIcon icon="bi-pencil" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canDelete && request.status === 'Pending' && (
                                                                    <Button
                                                                        variant="soft-danger"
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

                        {/* Current Salary Info Card */}
                        <Card className="mb-3 bg-light">
                            <CardBody>
                                <h6 className="mb-3">Current Salary Information</h6>
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-2">
                                            <small className="text-muted">Current Salary</small>
                                            <div><strong>৳{currentSalaryInfo ? formatCurrency(currentSalaryInfo.current_salary) : '0.00'}</strong></div>
                                        </div>
                                        <div className="mb-2">
                                            <small className="text-muted">Salary Structure</small>
                                            <div>{currentSalaryInfo?.salary_structure || 'N/A'}</div>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-2">
                                            <small className="text-muted">Designation</small>
                                            <div>{currentSalaryInfo?.designation || 'Active'}</div>
                                        </div>
                                        <div className="mb-2">
                                            <small className="text-muted">Last Increment</small>
                                            <div>
                                                {currentSalaryInfo?.last_increment_amount
                                                    ? `৳${formatCurrency(currentSalaryInfo.last_increment_amount)} (${currentSalaryInfo.last_increment_date})`
                                                    : `৳0.00 (${currentSalaryInfo?.last_increment_date || 'N/A'})`
                                                }
                                            </div>
                                        </div>
                                    </Col>
                                </Row>
                            </CardBody>
                        </Card>

                        <Form onSubmit={handleSubmit}>
                            <Form.Group className="mb-3">
                                <Form.Label>Increment Percentage (%)</Form.Label>
                                <InputGroup hasValidation>
                                    <Form.Control
                                        type="number"
                                        placeholder="Enter percentage"
                                        value={formData.increment_percentage}
                                        onChange={handlePercentageChange}
                                        onBlur={(e) => {
                                            const value = parseFloat(e.target.value);
                                            if (!isNaN(value)) {
                                                setFormData({ increment_percentage: value.toFixed(2) });
                                                if (currentSalaryInfo) {
                                                    const increment = calculateIncrement(value.toFixed(2), currentSalaryInfo.current_salary);
                                                    setCalculatedIncrement(increment);
                                                }
                                            }
                                        }}
                                        step="0.01"
                                        required
                                        disabled={submitting || !currentSalaryInfo}
                                        isInvalid={modalError.show}
                                    />
                                    <InputGroup.Text>%</InputGroup.Text>
                                    {modalError.show && (
                                        <Form.Control.Feedback type="invalid">
                                            {modalError.message}
                                        </Form.Control.Feedback>
                                    )}
                                </InputGroup>
                                <Form.Text className="text-muted">
                                    Enter the percentage of salary increment you&apos;re requesting
                                </Form.Text>
                            </Form.Group>

                            {/* Show Calculated Increment Amount */}
                            {currentSalaryInfo && formData.increment_percentage && (
                                <Alert variant="info" className="mb-3">
                                    <Row>
                                        <Col md={6}>
                                            <small className="text-muted d-block">Current Salary</small>
                                            <strong>৳{formatCurrency(currentSalaryInfo.current_salary)}</strong>
                                        </Col>
                                        <Col md={6}>
                                            <small className="text-muted d-block">Increment Amount</small>
                                            <strong className="text-success">
                                                +৳{formatCurrency(calculatedIncrement)}
                                            </strong>
                                        </Col>
                                    </Row>
                                    <hr className="my-2" />
                                    <Row>
                                        <Col>
                                            <small className="text-muted d-block">Expected Final Salary</small>
                                            <h5 className="mb-0 text-primary">
                                                ৳{formatCurrency(calculateFinalSalary(formData.increment_percentage, currentSalaryInfo.current_salary))}
                                            </h5>
                                        </Col>
                                    </Row>
                                </Alert>
                            )}

                            <Alert variant="light" className="d-flex align-items-start">
                                <IconifyIcon icon="bi-info-circle" className="me-2 mt-1" />
                                <div>
                                    <strong>Note:</strong> Your salary increment request will be sent to the approval authority.
                                    You will be notified once a decision has been made.
                                </div>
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
                            disabled={submitting || !formData.increment_percentage || parseFloat(formData.increment_percentage) <= 0 || modalError.show}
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
                <Modal show={showDetailsModal} onHide={() => setShowDetailsModal(false)} size="xl" scrollable>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="bi-file-earmark-text" className="me-2" />
                            Increment Request Details {selectedRequest ? `- #${selectedRequest.id}` : ''}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedRequest && (
                            <div>
                                {/* Employee Information */}
                                <Card className="mb-3">
                                    <CardBody>
                                        <h6 className="mb-3">
                                            <IconifyIcon icon="bi-person-badge" className="me-2" />
                                            Employee Information
                                        </h6>
                                        <Row>
                                            <Col md={4}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Employee ID</small>
                                                    <strong>{selectedRequest.employee}</strong>
                                                </div>
                                            </Col>
                                            <Col md={4}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Employee Name</small>
                                                    <strong>{selectedRequest.employee_name}</strong>
                                                </div>
                                            </Col>
                                            <Col md={4}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Current Salary</small>
                                                    <strong className="text-primary">৳{formatCurrency(selectedRequest.current_salary)}</strong>
                                                </div>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>

                                {/* Request Summary Card */}
                                <Card className="mb-3">
                                    <CardHeader>
                                        <h6 className="mb-0">Request Summary</h6>
                                    </CardHeader>
                                    <CardBody>
                                        <Row className="mb-3">
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <small className="text-muted">Request ID:</small>
                                                    <div><strong>#{selectedRequest.id}</strong></div>
                                                </div>
                                                <div className="mb-2">
                                                    <small className="text-muted">Status:</small>
                                                    <div>
                                                        <Badge bg={getStatusBadge(selectedRequest.status)}>
                                                            {selectedRequest.status}
                                                        </Badge>
                                                    </div>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <small className="text-muted">Requested On:</small>
                                                    <div>{new Date(selectedRequest.created_at).toLocaleDateString()}</div>
                                                </div>
                                                <div className="mb-2">
                                                    <small className="text-muted">Last Updated:</small>
                                                    <div>{new Date(selectedRequest.updated_at).toLocaleDateString()}</div>
                                                </div>
                                            </Col>
                                        </Row>

                                        {/* Salary Information */}
                                        <Row className="g-3">
                                            <Col md={3}>
                                                <div className="text-center p-3 border rounded">
                                                    <small className="text-muted d-block mb-2">Current Salary</small>
                                                    <h5 className="mb-0">৳{formatCurrency(selectedRequest.current_salary)}</h5>
                                                </div>
                                            </Col>
                                            <Col md={3}>
                                                <div className="text-center p-3 border rounded bg-light">
                                                    <small className="text-muted d-block mb-2">Requested Percentage</small>
                                                    <h5 className="mb-0 text-primary">{parseFloat(selectedRequest.increment_percentage).toFixed(2)}%</h5>
                                                    <small className="text-success">
                                                        (+৳{formatCurrency(calculateIncrement(selectedRequest.increment_percentage, selectedRequest.current_salary))})
                                                    </small>
                                                </div>
                                            </Col>
                                            <Col md={3}>
                                                <div className="text-center p-3 border rounded">
                                                    <small className="text-muted d-block mb-2">Expected Salary</small>
                                                    <h5 className="mb-0 text-primary">
                                                        ৳{formatCurrency(calculateFinalSalary(selectedRequest.increment_percentage, selectedRequest.current_salary))}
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

                                {/* Approval Hierarchy */}
                                <Card className="mb-3">
                                    <CardBody>
                                        <h6 className="mb-3">
                                            <IconifyIcon icon="bi-diagram-3" className="me-2" />
                                            Approval Hierarchy
                                        </h6>
                                        {selectedRequest.approved_layers && selectedRequest.approved_layers.length > 0 ? (
                                            <div>
                                                {/* Progress Indicator */}
                                                <div className="mb-4">
                                                    <div className="d-flex justify-content-between mb-2">
                                                        {selectedRequest.approved_layers
                                                            .sort((a, b) => a.layer - b.layer)
                                                            .map((layer, index) => (
                                                                <div key={index} className="text-center" style={{ flex: 1 }}>
                                                                    <small className="text-muted">Layer {layer.layer}</small>
                                                                </div>
                                                            ))}
                                                        <div className="text-center" style={{ flex: 1 }}>
                                                            <small className="text-muted">HR</small>
                                                        </div>
                                                    </div>
                                                    <ProgressBar className="mb-2" style={{ height: '8px' }}>
                                                        {selectedRequest.approved_layers
                                                            .filter(l => l.status === 'Approved')
                                                            .map((_, index) => (
                                                                <ProgressBar
                                                                    key={index}
                                                                    variant="success"
                                                                    now={100 / (selectedRequest.approved_layers.length + 1)}
                                                                />
                                                            ))}
                                                        {selectedRequest.hr_approved && (
                                                            <ProgressBar
                                                                variant="success"
                                                                now={100 / (selectedRequest.approved_layers.length + 1)}
                                                            />
                                                        )}
                                                    </ProgressBar>
                                                </div>

                                                {/* Layer Details */}
                                                {selectedRequest.approved_layers
                                                    .sort((a, b) => a.layer - b.layer)
                                                    .map((layer, index) => (
                                                        <Card key={index} className="mb-2 border">
                                                            <CardBody className="p-3">
                                                                <div className="d-flex justify-content-between align-items-start">
                                                                    <div className="flex-grow-1">
                                                                        <div className="d-flex align-items-center mb-2">
                                                                            <h6 className="mb-0 me-3">Layer {layer.layer}</h6>
                                                                            <Badge bg={getStatusBadge(layer.status)}>
                                                                                {layer.status}
                                                                            </Badge>
                                                                        </div>

                                                                        <div className="mb-2">
                                                                            <small className="text-muted d-block">Approver(s):</small>
                                                                            <div>
                                                                                {Array.isArray(layer.name)
                                                                                    ? layer.name.join(', ')
                                                                                    : layer.name}
                                                                            </div>
                                                                        </div>

                                                                        <Row>
                                                                            <Col md={6}>
                                                                                <small className="text-muted d-block">Approved Percentage:</small>
                                                                                <strong className="text-info">
                                                                                    {layer.approved_percentage || 0}%
                                                                                </strong>
                                                                            </Col>
                                                                            <Col md={6}>
                                                                                <small className="text-muted d-block">Action By:</small>
                                                                                <strong>
                                                                                    {layer.action_by?.name || 'Pending'}
                                                                                </strong>
                                                                            </Col>
                                                                        </Row>

                                                                        {/* Comments */}
                                                                        {layer.comments && Object.keys(layer.comments).length > 0 && (
                                                                            <div className="mt-2">
                                                                                <small className="text-muted d-block mb-1">Comments:</small>
                                                                                <div className="bg-light p-2 rounded">
                                                                                    {Object.entries(layer.comments).map(([timestamp, comment], idx) => (
                                                                                        <div key={idx} className="mb-1">
                                                                                            <small className="text-muted">{timestamp}:</small>
                                                                                            <div><small>{comment}</small></div>
                                                                                        </div>
                                                                                    ))}
                                                                                </div>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </CardBody>
                                                        </Card>
                                                    ))}
                                            </div>
                                        ) : (
                                            <Alert variant="info">No approval layers configured</Alert>
                                        )}
                                    </CardBody>
                                </Card>

                                {/* Status & Application */}
                                <Card className="mb-3">
                                    <CardBody>
                                        <h6 className="mb-3">
                                            <IconifyIcon icon="bi-clipboard-check" className="me-2" />
                                            Status & Application
                                        </h6>
                                        <Row>
                                            <Col md={3}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Overall Status</small>
                                                    <Badge bg={getStatusBadge(selectedRequest.status)} className="fs-6">
                                                        {selectedRequest.status}
                                                    </Badge>
                                                </div>
                                            </Col>
                                            <Col md={3}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">HR Approved</small>
                                                    <div>
                                                        {selectedRequest.hr_approved ? (
                                                            <Badge bg="success">
                                                                <IconifyIcon icon="bi-check-circle" className="me-1" />
                                                                Yes
                                                            </Badge>
                                                        ) : (
                                                            <Badge bg="secondary">
                                                                <IconifyIcon icon="bi-x-circle" className="me-1" />
                                                                No
                                                            </Badge>
                                                        )}
                                                    </div>
                                                </div>
                                            </Col>
                                            <Col md={3}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Applied to System</small>
                                                    <div>
                                                        {selectedRequest.is_applied ? (
                                                            <Badge bg="success">
                                                                <IconifyIcon icon="bi-check-circle" className="me-1" />
                                                                Yes
                                                            </Badge>
                                                        ) : (
                                                            <Badge bg="warning" text="dark">
                                                                <IconifyIcon icon="bi-clock" className="me-1" />
                                                                Not Applied
                                                            </Badge>
                                                        )}
                                                    </div>
                                                </div>
                                            </Col>
                                            <Col md={3}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Applied Date</small>
                                                    <strong>
                                                        {selectedRequest.applied_at
                                                            ? new Date(selectedRequest.applied_at).toLocaleString()
                                                            : 'Not Applied'}
                                                    </strong>
                                                </div>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>

                                {/* Timeline */}
                                <Card className="mb-3">
                                    <CardBody>
                                        <h6 className="mb-3">
                                            <IconifyIcon icon="bi-clock-history" className="me-2" />
                                            Timeline
                                        </h6>
                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Created At</small>
                                                    <strong>{new Date(selectedRequest.created_at).toLocaleString()}</strong>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Last Updated</small>
                                                    <strong>{new Date(selectedRequest.updated_at).toLocaleString()}</strong>
                                                </div>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>

                                {/* Status Alerts */}
                                {selectedRequest.status === 'Approved' && selectedRequest.final_salary && (
                                    <Alert variant="success">
                                        <h6 className="alert-heading">
                                            <IconifyIcon icon="bi-check-circle-fill" className="me-2" />
                                            Request Approved
                                        </h6>
                                        <hr />
                                        <p className="mb-0">
                                            Your salary increment request has been approved!
                                            Final approved salary: <strong>৳{formatCurrency(selectedRequest.final_salary)}</strong>
                                        </p>
                                        {selectedRequest.final_salary !== calculateFinalSalary(selectedRequest.increment_percentage, selectedRequest.current_salary) && (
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
                                    <div><strong>Requested Increment:</strong> ৳{formatCurrency(calculateIncrement(selectedRequest.increment_percentage, selectedRequest.current_salary))}</div>
                                    <div><strong>Expected Salary:</strong> ৳{formatCurrency(calculateFinalSalary(selectedRequest.increment_percentage, selectedRequest.current_salary))}</div>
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