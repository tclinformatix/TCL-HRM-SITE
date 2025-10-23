'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form,
    InputGroup, Alert, Badge, Table, Spinner, Modal
} from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import BaseURL from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const EmployeeInvestmentPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');
    // Permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('employee-investment', ['view', 'create', 'update', 'delete']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);


    const CURRENT_USER = (() => {
        try {
            const userStr = localStorage.getItem('user');
            if (userStr) {
                const user = JSON.parse(userStr);
                return user;
            }
            const username = localStorage.getItem('username');
            return { username: username, employee_id: username };
        } catch (error) {
            const username = localStorage.getItem('username');
            return { username: username, employee_id: username };
        }
    })();

    // State Management
    const [investments, setInvestments] = useState([]);
    const [employees, setEmployees] = useState([]);

    // Loading states
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Filter States
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedStatus, setSelectedStatus] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal States
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [selectedInvestment, setSelectedInvestment] = useState(null);

    // Form States
    const [formData, setFormData] = useState({
        employee_id: CURRENT_USER?.employee_id || CURRENT_USER?.username || '',
        fiscal_year: new Date().getFullYear().toString(),
        investment_type: '',
        investment_amount: '',
        investment_description: '',
        investment_date: '',
        maturity_date: '',
        investment_document: null
    });

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });
    const [modalError, setModalError] = useState(''); // Add this line


    // Options
    const investmentTypes = [
        'Stocks',
        'Bonds',
        'Mutual Funds',
        'Real Estate',
        'Retirement Accounts',
        'Commodities',
        'Savings Account',
        'Fixed Deposit',
        'Other'
    ];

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

    const parseBackendError = (error) => {
        if (typeof error === 'string') return error;

        if (typeof error === 'object' && error !== null) {
            const errorMessages = [];
            for (const [field, messages] of Object.entries(error)) {
                if (Array.isArray(messages)) {
                    errorMessages.push(...messages);
                } else if (typeof messages === 'string') {
                    errorMessages.push(messages);
                }
            }
            return errorMessages.join(', ');
        }

        return 'An error occurred';
    };

    const resetForm = () => {
        setFormData({
            employee_id: CURRENT_USER?.employee_id || CURRENT_USER?.username || '',
            fiscal_year: new Date().getFullYear().toString(),
            investment_type: '',
            investment_amount: '',
            investment_description: '',
            investment_date: '',
            maturity_date: '',
            investment_document: null
        });
    };

    const getStatusBadge = (status) => {
        const statusMap = {
            'pending': 'warning',
            'approved': 'success',
            'rejected': 'danger',
        };
        return statusMap[status?.toLowerCase()] || 'secondary';
    };

    // API Functions
    const fetchInvestments = useCallback(async () => {
        try {
            const endpoint = isSuperUser ? 'fetch-all' : 'my-investments';
            const response = await fetch(`${API_BASE_URL}/api/employee/employee-investments/${endpoint}/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setInvestments(Array.isArray(data) ? data : []);
            } else {
                throw new Error('Failed to fetch investments');
            }
        } catch (error) {
            showAlert('Failed to load investments', 'danger');
            setInvestments([]);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert, isSuperUser]);

    const fetchEmployees = useCallback(async () => {
        if (!isSuperUser) return;

        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setEmployees(Array.isArray(data) ? data : []);
            }
        } catch (error) {
            showAlert('Failed to load employees', 'warning');
        }
    }, [API_BASE_URL, API_TOKEN, showAlert, isSuperUser]);

    const createInvestment = async () => {
        // Auto-set employee if missing
        let finalFormData = { ...formData };
        if (!finalFormData.employee_id && (CURRENT_USER?.employee_id || CURRENT_USER?.username)) {
            finalFormData.employee_id = CURRENT_USER.employee_id || CURRENT_USER.username;
            setFormData(finalFormData);
        }

        if (!finalFormData.employee_id || !finalFormData.investment_type || !finalFormData.investment_amount || !finalFormData.investment_date) {
            showAlert('Please fill all required fields', 'warning');
            return;
        }

        // Validate investment date is not in the future
        const today = new Date().toISOString().split('T')[0];
        if (finalFormData.investment_date > today) {
            showAlert('Investment date cannot be in the future', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const formDataToSend = new FormData();

            Object.keys(formData).forEach(key => {
                if (formData[key] !== null && formData[key] !== '') {
                    if (key === 'investment_document' && formData[key]) {
                        formDataToSend.append(key, formData[key]);
                    } else if (key !== 'investment_document') {
                        formDataToSend.append(key, formData[key]);
                    }
                }
            });

            const response = await fetch(`${API_BASE_URL}/api/employee/employee-investments/create-request/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: formDataToSend
            });

            if (response.ok) {
                showAlert('Investment request created successfully', 'success');
                await fetchInvestments();
                setShowCreateModal(false);
                resetForm();
            } else {
                const error = await response.json();
                showAlert(`Failed to create investment: ${error.error || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            if (error.message) {
                try {
                    const errorData = JSON.parse(error.message);
                    setModalError(parseBackendError(errorData));
                } catch {
                    setModalError(error.message || 'Failed to create investment');
                }
            } else {
                setModalError('Failed to create investment');
            }
        } finally {
            setSubmitting(false);
        }
    };

    const updateInvestment = async () => {
        if (!selectedInvestment || !formData.investment_type || !formData.investment_amount || !formData.investment_date) {
            showAlert('Please fill all required fields', 'warning');
            return;
        }

        // Validate investment date is not in the future
        const today = new Date().toISOString().split('T')[0];
        if (formData.investment_date > today) {
            showAlert('Investment date cannot be in the future', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const formDataToSend = new FormData();

            Object.keys(formData).forEach(key => {
                if (formData[key] !== null && formData[key] !== '') {
                    if (key === 'investment_document' && formData[key]) {
                        formDataToSend.append(key, formData[key]);
                    } else if (key !== 'investment_document') {
                        formDataToSend.append(key, formData[key]);
                    }
                }
            });

            const response = await fetch(`${API_BASE_URL}/api/employee/employee-investments/${selectedInvestment.id}/update-request/`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: formDataToSend
            });

            if (response.ok) {
                showAlert('Investment updated successfully', 'success');
                await fetchInvestments();
                setShowEditModal(false);
                setSelectedInvestment(null);
                resetForm();
            } else {
                const error = await response.json();
                showAlert(`Failed to update investment: ${error.error || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            if (error.message) {
                try {
                    const errorData = JSON.parse(error.message);
                    setModalError(parseBackendError(errorData));
                } catch {
                    setModalError(error.message || 'Failed to update investment');
                }
            } else {
                setModalError('Failed to update investment');
            }
        } finally {
            setSubmitting(false);
        }
    };

    const deleteInvestment = async () => {
        if (!selectedInvestment) return;

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/employee/employee-investments/${selectedInvestment.id}/delete-request/`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                showAlert('Investment deleted successfully', 'success');
                await fetchInvestments();
                setShowDeleteModal(false);
                setSelectedInvestment(null);
            } else {
                const error = await response.json();
                showAlert(`Failed to delete investment: ${error.error || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            if (error.message) {
                try {
                    const errorData = JSON.parse(error.message);
                    setModalError(parseBackendError(errorData));
                } catch {
                    setModalError(error.message || 'Failed to delete investment');
                }
            } else {
                setModalError('Failed to delete investment');
            }
        } finally {
            setSubmitting(false);
        }
    };

    // Modal Handlers
    const handleShowCreateModal = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create investments', 'warning');
            return;
        }
        resetForm();
        setShowCreateModal(true);
        setModalError(''); // Add this
    };

    const handleShowEditModal = (investment) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to edit investments', 'warning');
            return;
        }

        if (investment.declaration_status !== 'Pending') {
            showAlert('Can only edit pending investments', 'warning');
            return;
        }

        setSelectedInvestment(investment);
        setFormData({
            employee_id: investment.employee,
            fiscal_year: investment.fiscal_year,
            investment_type: investment.investment_type,
            investment_amount: investment.investment_amount.toString(),
            investment_description: investment.investment_description || '',
            investment_date: investment.investment_date,
            maturity_date: investment.maturity_date || '',
            investment_document: null
        });
        setShowEditModal(true);
        setModalError(''); // Add this
    };

    const handleShowDeleteModal = (investment) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete investments', 'warning');
            return;
        }

        if (investment.declaration_status !== 'Pending') {
            showAlert('Can only delete pending investments', 'warning');
            return;
        }

        setSelectedInvestment(investment);
        setShowDeleteModal(true);
        setModalError(''); // Add this
    };

    const handleShowViewModal = (investment) => {
        setSelectedInvestment(investment);
        setShowViewModal(true);
    };

    const clearFilters = () => {
        setSearchTerm('');
        setSelectedStatus('');
        setCurrentPage(1);
    };

    // Filtered data
    const filteredInvestments = useMemo(() => {
        let filtered = investments.filter(investment => {
            const matchesSearch = searchTerm === '' ||
                investment.investment_type?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                investment.employee_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                investment.fiscal_year?.includes(searchTerm);

            const matchesStatus = selectedStatus === '' || investment.declaration_status === selectedStatus;

            return matchesSearch && matchesStatus;
        });

        // Sort by declaration date desc
        filtered.sort((a, b) => new Date(b.declaration_date) - new Date(a.declaration_date));

        return filtered;
    }, [investments, searchTerm, selectedStatus]);
    
    // Pagination
    const totalPages = Math.ceil(filteredInvestments.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentInvestments = filteredInvestments.slice(startIndex, endIndex);

    // Effects
    useEffect(() => {
        if (showCreateModal && (!formData.employee_id || formData.employee_id.trim() === '')) {
            const employeeId = CURRENT_USER?.employee_id || CURRENT_USER?.username;
            if (employeeId) {
                setFormData(prev => ({ ...prev, employee_id: employeeId }));
            }
        }
    }, [showCreateModal, CURRENT_USER, formData.employee_id]);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, selectedStatus]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            const loadData = async () => {
                setLoading(true);
                await Promise.all([fetchInvestments(), fetchEmployees()]);
                setLoading(false);
            };
            loadData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchInvestments, fetchEmployees]);

    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Investment Management" title="My Investments" />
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
                <PageTitle subName="Investment Management" title="My Investments" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading investments...</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="employee-investment" requiredAction="view">
            <>
                <PageTitle subName="Investment Management" title="My Investments" />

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

                {/* Main Content */}
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader className="border-bottom">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <CardTitle as={'h4'} className="mb-0">
                                        Investment Management
                                    </CardTitle>
                                    {uiPermissions.canCreate && (
                                        <Button variant="primary" onClick={handleShowCreateModal}>
                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                            Request for Investment
                                        </Button>
                                    )}
                                </div>

                                {/* Filters */}
                                <Row className="g-3">
                                    <Col md={4}>
                                        <Form.Group>
                                            <Form.Label className="small">Search</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search by type, employee, or fiscal year..."
                                                    value={searchTerm}
                                                    onChange={(e) => setSearchTerm(e.target.value)}
                                                />
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>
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
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label className="small">&nbsp;</Form.Label>
                                            <Button
                                                variant="outline-secondary"
                                                className="w-100"
                                                onClick={clearFilters}
                                                disabled={!searchTerm && !selectedStatus}
                                            >
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear
                                            </Button>
                                        </Form.Group>
                                    </Col>
                                </Row>
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentInvestments.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:dollar-minimalistic-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Investments Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredInvestments.length === 0 && investments.length > 0
                                                ? 'Try adjusting your search or filter criteria'
                                                : 'No investments found. Start by creating your first investment request.'
                                            }
                                        </p>
                                        {filteredInvestments.length === 0 && investments.length > 0 && (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        )}
                                        {investments.length === 0 && uiPermissions.canCreate && (
                                            <Button variant="primary" onClick={handleShowCreateModal}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Request for Investment
                                            </Button>
                                        )}
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <Table className="align-middle text-nowrap table-hover mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th>#</th>
                                                    {isSuperUser && <th>Employee</th>}
                                                    <th>Type</th>
                                                    <th>Amount</th>
                                                    <th>Fiscal Year</th>
                                                    <th>Investment Date</th>
                                                    <th>Status</th>
                                                    <th>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentInvestments.map((investment, idx) => (
                                                    <tr key={investment.id}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        {isSuperUser && (
                                                            <td>
                                                                <div className="fw-medium">
                                                                    {investment.employee_name}
                                                                </div>
                                                                <small className="text-muted">
                                                                    ID: {investment.employee_id_display}
                                                                </small>
                                                            </td>
                                                        )}
                                                        <td>
                                                            <Badge bg="info">
                                                                {investment.investment_type}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <div className="fw-medium">
                                                                {new Intl.NumberFormat().format(investment.investment_amount)}
                                                            </div>
                                                        </td>
                                                        <td>{investment.fiscal_year}</td>
                                                        <td>
                                                            {new Date(investment.investment_date).toLocaleDateString()}
                                                        </td>
                                                        <td>
                                                            <Badge bg={getStatusBadge(investment.declaration_status)}>
                                                                {investment.declaration_status}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <Button
                                                                    variant="soft-info"
                                                                    size="sm"
                                                                    onClick={() => handleShowViewModal(investment)}
                                                                    title="View Details"
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" />
                                                                </Button>
                                                                {uiPermissions.canUpdate && investment.declaration_status === 'Pending' && (
                                                                    <Button
                                                                        variant="soft-primary"
                                                                        size="sm"
                                                                        onClick={() => handleShowEditModal(investment)}
                                                                        title="Edit"
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-broken" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canDelete && investment.declaration_status === 'Pending' && (
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        onClick={() => handleShowDeleteModal(investment)}
                                                                        title="Delete"
                                                                    >
                                                                        <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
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

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <CardFooter>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <div className="text-muted">
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredInvestments.length)} of {filteredInvestments.length} investments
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
                                </CardFooter>
                            )}
                        </Card>
                    </Col>
                </Row>

                {/* View Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Investment Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedInvestment && (
                            <div>
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <strong>Investment Type:</strong>
                                            <div>{selectedInvestment.investment_type}</div>
                                        </div>
                                        <div className="mb-3">
                                            <strong>Amount:</strong>
                                            <div>{new Intl.NumberFormat().format(selectedInvestment.investment_amount)}</div>
                                        </div>
                                        <div className="mb-3">
                                            <strong>Fiscal Year:</strong>
                                            <div>{selectedInvestment.fiscal_year}</div>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <strong>Investment Date:</strong>
                                            <div>{new Date(selectedInvestment.investment_date).toLocaleDateString()}</div>
                                        </div>
                                        {selectedInvestment.maturity_date && (
                                            <div className="mb-3">
                                                <strong>Maturity Date:</strong>
                                                <div>{new Date(selectedInvestment.maturity_date).toLocaleDateString()}</div>
                                            </div>
                                        )}
                                        <div className="mb-3">
                                            <strong>Status:</strong>
                                            <div>
                                                <Badge bg={getStatusBadge(selectedInvestment.declaration_status)}>
                                                    {selectedInvestment.declaration_status}
                                                </Badge>
                                            </div>
                                        </div>
                                    </Col>
                                </Row>
                                {selectedInvestment.investment_description && (
                                    <div className="mb-3">
                                        <strong>Description:</strong>
                                        <div className="mt-1 bg-light p-2 rounded">
                                            {selectedInvestment.investment_description}
                                        </div>
                                    </div>
                                )}
                                {selectedInvestment.investment_document_url && (
                                    <div className="mb-3">
                                        <strong>Document:</strong>
                                        <div className="mt-1">
                                            <Button
                                                variant="outline-primary"
                                                size="sm"
                                                href={selectedInvestment.investment_document_url}
                                                target="_blank"
                                            >
                                                <IconifyIcon icon="solar:document-broken" className="me-1" />
                                                View Document
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowViewModal(false)}>
                            Close
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Create/Edit Modal */}
                <Modal show={showCreateModal || showEditModal} onHide={() => {
                    setShowCreateModal(false);
                    setShowEditModal(false);
                    setSelectedInvestment(null);
                    resetForm();
                }} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon={showCreateModal ? "solar:add-circle-broken" : "solar:pen-broken"} className="me-2" />
                            {showCreateModal ? 'Create Investment Request' : 'Edit Investment Request'}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {modalError && (
                            <Alert variant="danger" dismissible onClose={() => setModalError('')}>
                                <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                {modalError}
                            </Alert>
                        )}
                        <Form>
                            {isSuperUser && (
                                <Form.Group className="mb-3">
                                    <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        value={formData.employee_id}
                                        onChange={(e) => setFormData(prev => ({ ...prev, employee_id: e.target.value }))}
                                        disabled={submitting || showEditModal}
                                    >
                                        <option value="">Select Employee</option>
                                        {employees.map(employee => (
                                            <option key={employee.employee_id} value={employee.employee_id}>
                                                {employee.employee_full_name} - {employee.employee_id}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            )}

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Investment Type <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            value={formData.investment_type}
                                            onChange={(e) => setFormData(prev => ({ ...prev, investment_type: e.target.value }))}
                                            disabled={submitting}
                                        >
                                            <option value="">Select Type</option>
                                            {investmentTypes.map(type => (
                                                <option key={type} value={type}>{type}</option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Fiscal Year <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="text"
                                            value={formData.fiscal_year}
                                            onChange={(e) => setFormData(prev => ({ ...prev, fiscal_year: e.target.value }))}
                                            disabled={submitting}
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Investment Amount <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={formData.investment_amount}
                                            onChange={(e) => setFormData(prev => ({ ...prev, investment_amount: e.target.value }))}
                                            disabled={submitting}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Investment Date <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="date"
                                            value={formData.investment_date}
                                            onChange={(e) => setFormData(prev => ({ ...prev, investment_date: e.target.value }))}
                                            max={new Date().toISOString().split('T')[0]} // Prevent future dates
                                            disabled={submitting}
                                        />
                                        <Form.Text className="text-muted">
                                            Investment date cannot be in the future.
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Form.Group className="mb-3">
                                <Form.Label>Maturity Date</Form.Label>
                                <Form.Control
                                    type="date"
                                    value={formData.maturity_date}
                                    onChange={(e) => setFormData(prev => ({ ...prev, maturity_date: e.target.value }))}
                                    disabled={submitting}
                                />
                            </Form.Group>

                            <Form.Group className="mb-3">
                                <Form.Label>Description</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    value={formData.investment_description}
                                    onChange={(e) => setFormData(prev => ({ ...prev, investment_description: e.target.value }))}
                                    disabled={submitting}
                                />
                            </Form.Group>

                            <Form.Group className="mb-3">
                                <Form.Label>Investment Document</Form.Label>
                                <Form.Control
                                    type="file"
                                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                                    onChange={(e) => setFormData(prev => ({ ...prev, investment_document: e.target.files[0] }))}
                                    disabled={submitting}
                                />
                                <Form.Text className="text-muted">
                                    Supported formats: PDF, DOC, DOCX, JPG, PNG. Max size: 10MB
                                </Form.Text>
                            </Form.Group>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => {
                            setShowCreateModal(false);
                            setShowEditModal(false);
                            setSelectedInvestment(null);
                            setModalError(''); // Add this line
                            resetForm();
                        }} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button variant="primary" onClick={showCreateModal ? createInvestment : updateInvestment} disabled={submitting}>
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    {showCreateModal ? 'Creating...' : 'Updating...'}
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon={showCreateModal ? "solar:add-circle-broken" : "solar:pen-broken"} className="me-1" />
                                    {showCreateModal ? 'Create Investment' : 'Update Investment'}
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Delete Confirmation Modal */}
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="me-2" />
                            Delete Investment
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {modalError && (
                            <Alert variant="danger" dismissible onClose={() => setModalError('')} className="mb-3">
                                <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                {modalError}
                            </Alert>
                        )}
                        {selectedInvestment && (
                            <div>
                                <Alert variant="danger">
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                    <strong>Warning:</strong> This action cannot be undone.
                                </Alert>
                                <p>Are you sure you want to delete this investment?</p>
                                <div className="bg-light p-3 rounded">
                                    <div><strong>Type:</strong> {selectedInvestment.investment_type}</div>
                                    <div><strong>Amount:</strong> {new Intl.NumberFormat().format(selectedInvestment.investment_amount)}</div>
                                    <div><strong>Date:</strong> {new Date(selectedInvestment.investment_date).toLocaleDateString()}</div>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowDeleteModal(false)} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button variant="danger" onClick={deleteInvestment} disabled={submitting}>
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="me-1" />
                                    Delete Investment
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};
export default EmployeeInvestmentPage;