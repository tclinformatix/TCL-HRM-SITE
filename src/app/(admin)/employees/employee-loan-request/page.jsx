'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Spinner, ProgressBar, Nav } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import { secureTokenManager } from '@/utils/secureTokenManager';

const MyLoanRequestPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // States
    const [myLoans, setMyLoans] = useState([]);
    const [pendingRequests, setPendingRequests] = useState([]);
    const [loanTypes, setLoanTypes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);
    const [activeTab, setActiveTab] = useState('all-loans');

    const [requestModalError, setRequestModalError] = useState('');
    const [editModalError, setEditModalError] = useState('');
    const [cancelModalError, setCancelModalError] = useState('');

    // Add this new state after the existing states
    const [employeeSpecificLoanAmounts, setEmployeeSpecificLoanAmounts] = useState({});
    const [eligibilityLoading, setEligibilityLoading] = useState(false);

    const [loanDetailsData, setLoanDetailsData] = useState(null);
    const [loanDetailsLoading, setLoanDetailsLoading] = useState(false);

    // Modal states
    const [showRequestModal, setShowRequestModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showCancelModal, setShowCancelModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);

    // Form states
    const [selectedLoan, setSelectedLoan] = useState(null);
    const [selectedLoanType, setSelectedLoanType] = useState(null);
    const [formData, setFormData] = useState({
        loan_type: '',
        loan_amount: '',
        loan_date: new Date().toISOString().split('T')[0],
        total_installments: '',
    });

    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // ✅ PERMISSIONS
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('employee-loan-request', [
        'view', 'create', 'update', 'delete'
    ]);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 4000);
    }, []);

    // ==================== API FUNCTIONS ====================

    const fetchMyLoans = useCallback(async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-loans/employee-loan-request/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setMyLoans(data);
            } else {
                throw new Error('Failed to fetch my loans');
            }
        } catch (error) {
            console.error('Error fetching my loans:', error);
            showAlert('Failed to fetch your loans', 'danger');
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchPendingRequests = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-loans/my-pending-requests/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setPendingRequests(data);
            } else {
                throw new Error('Failed to fetch pending requests');
            }
        } catch (error) {
            console.error('Error fetching pending requests:', error);
            showAlert('Failed to fetch pending requests', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchAvailableLoanTypes = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-loans/available-loan-types/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setLoanTypes(data);
            }
        } catch (error) {
            console.error('Error fetching available loan types:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    // Add this function after the existing API functions
    const fetchLoanTypeEligibility = useCallback(async (loanTypeId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-loans/loan-type-eligibility/?loan_type_id=${loanTypeId}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                return data;
            }
            return null;
        } catch (error) {
            console.error('Error fetching loan type eligibility:', error);
            return null;
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchLoanDetailsTable = useCallback(async () => {
        try {
            setLoanDetailsLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-loans/loan-details-table/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setLoanDetailsData(data);
            } else {
                throw new Error('Failed to fetch loan details');
            }
        } catch (error) {
            console.error('Error fetching loan details:', error);
            showAlert('Failed to fetch loan details', 'danger');
        } finally {
            setLoanDetailsLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchAllLoanEligibility = useCallback(async () => {
        if (loanTypes.length === 0) return;

        setEligibilityLoading(true);
        try {
            const eligibilityData = {};

            // Fetch eligibility for each loan type
            for (const loanType of loanTypes) {
                const eligibility = await fetchLoanTypeEligibility(loanType.id);
                if (eligibility) {
                    eligibilityData[loanType.id] = {
                        max_eligible_amount: eligibility.max_eligible_amount,
                        has_active_loan: eligibility.has_active_loan,
                        can_apply: eligibility.can_apply
                    };
                }
            }

            setEmployeeSpecificLoanAmounts(eligibilityData);
        } catch (error) {
            console.error('Error fetching loan eligibility:', error);
        } finally {
            setEligibilityLoading(false);
        }
    }, [loanTypes, fetchLoanTypeEligibility]);

    // Replace the existing useEffect
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            const loadData = async () => {
                await fetchAvailableLoanTypes();
                await fetchMyLoans();
                await fetchPendingRequests();
                await fetchLoanDetailsTable();
            };
            loadData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchAvailableLoanTypes, fetchMyLoans, fetchPendingRequests, fetchLoanDetailsTable]);

    // Add new useEffect for fetching eligibility data
    useEffect(() => {
        if (loanTypes.length > 0) {
            fetchAllLoanEligibility();
        }
    }, [loanTypes, fetchAllLoanEligibility]);

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleDateString('en-GB', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    };

    const requestLoan = async (loanData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-loans/request-loan/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(loanData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to request loan');
        }

        return response.json();
    };

    const updateLoanRequest = async (id, loanData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-loans/${id}/update-loan-request/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(loanData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update loan request');
        }

        return response.json();
    };

    const cancelLoanRequest = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-loans/${id}/cancel-loan-request/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to cancel loan request');
        }
    };

    // ==================== HELPER FUNCTIONS ====================

    const resetForm = () => {
        setFormData({
            loan_type: '',
            loan_amount: '',
            loan_date: new Date().toISOString().split('T')[0],
            total_installments: '',
        });
        setFormErrors({});
        setSelectedLoan(null);
        setSelectedLoanType(null);
        setRequestModalError('');
        setEditModalError('');
        setCancelModalError('');
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.loan_type) {
            errors.loan_type = 'Loan type is required';
        }
        if (!formData.loan_amount || formData.loan_amount <= 0) {
            errors.loan_amount = 'Loan amount must be greater than zero';
        }
        if (!formData.total_installments || formData.total_installments <= 0) {
            errors.total_installments = 'Total installments must be greater than zero';
        }
        if (!formData.loan_date) {
            errors.loan_date = 'Loan date is required';
        }

        // Check against employee-specific max amount
        if (formData.loan_type && formData.loan_amount) {
            const eligibilityData = employeeSpecificLoanAmounts[formData.loan_type];
            const maxAmount = eligibilityData?.max_eligible_amount || selectedLoanType?.max_loan_amount;

            if (maxAmount && parseFloat(formData.loan_amount) > parseFloat(maxAmount)) {
                errors.loan_amount = `Loan amount cannot exceed your eligible limit of ৳${formatCurrency(maxAmount)}`;
            }

            // Check if employee has active loan of this type
            if (eligibilityData?.has_active_loan) {
                errors.loan_type = 'You already have an active loan of this type';
            }

            // Check if employee can apply for this loan type
            if (eligibilityData && !eligibilityData.can_apply) {
                errors.loan_type = 'You are not eligible to apply for this loan type';
            }
        }

        if (formData.loan_amount && formData.loan_amount.includes('.')) {
            const decimalPart = formData.loan_amount.split('.')[1];
            if (decimalPart && decimalPart.length > 2) {
                errors.loan_amount = 'Loan amount cannot have more than 2 decimal places';
            }
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // Handle loan type change
    const handleLoanTypeChange = (loanTypeId) => {
        const loanType = loanTypes.find(type => type.id.toString() === loanTypeId);
        setSelectedLoanType(loanType);
        setFormData(prev => ({
            ...prev,
            loan_type: loanTypeId,
            loan_amount: '' // Clear amount when loan type changes
        }));

        // Clear loan amount error when loan type changes
        if (formErrors.loan_amount || formErrors.loan_type) {
            setFormErrors(prev => ({
                ...prev,
                loan_amount: '',
                loan_type: ''
            }));
        }
    };

    // ==================== MODAL HANDLERS ====================

    const handleRequestClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to request loans', 'warning');
            return;
        }
        resetForm();
        setShowRequestModal(true);
    };

    const handleEditClick = (loan) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update loan requests', 'warning');
            return;
        }

        if (loan.status !== 'PENDING') {
            showAlert('Only pending loan requests can be edited', 'warning');
            return;
        }

        setSelectedLoan(loan);
        const loanType = loanTypes.find(type => type.id === loan.loan_type);
        setSelectedLoanType(loanType);
        setFormData({
            loan_type: loan.loan_type,
            loan_amount: loan.loan_amount,
            loan_date: loan.loan_date,
            total_installments: loan.total_installments,
        });
        setFormErrors({});
        setShowEditModal(true);
    };

    const handleViewClick = (loan) => {
        setSelectedLoan(loan);
        setShowViewModal(true);
    };

    const handleCancelClick = (loan) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to cancel loan requests', 'warning');
            return;
        }

        if (loan.status !== 'PENDING') {
            showAlert('Only pending loan requests can be cancelled', 'warning');
            return;
        }

        setSelectedLoan(loan);
        setShowCancelModal(true);
    };

    // Add this helper function near your other helper functions
    const handleDecimalInput = (e, maxDecimals = 2) => {
        const value = e.target.value;

        // Allow empty value
        if (value === '') return;

        // Check if it contains a decimal point
        if (value.includes('.')) {
            const parts = value.split('.');
            // If there are more than 2 parts (multiple decimal points), prevent input
            if (parts.length > 2) {
                e.target.value = value.slice(0, -1);
                return;
            }

            // If decimal part has more than maxDecimals digits, trim it
            if (parts[1] && parts[1].length > maxDecimals) {
                e.target.value = parts[0] + '.' + parts[1].slice(0, maxDecimals);
            }
        }
    };

    // handleInputChange function
    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;

        // Handle decimal formatting for loan_amount
        if (name === 'loan_amount' && type === 'number') {
            handleDecimalInput(e);
        }

        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : e.target.value
        }));

        if (formErrors[name]) {
            setFormErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    const handleRequestSubmit = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        setRequestModalError(''); // Clear previous errors
        try {
            const loanData = {
                ...formData,
            };

            await requestLoan(loanData);
            setShowRequestModal(false);
            resetForm();
            await fetchMyLoans();
            await fetchPendingRequests();
            showAlert('Loan request submitted successfully!', 'success');
        } catch (error) {
            setRequestModalError(error.message); // Show error in modal
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleEditSubmit = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        setEditModalError(''); // Clear previous errors
        try {
            await updateLoanRequest(selectedLoan.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchMyLoans();
            await fetchPendingRequests();
            showAlert('Loan request updated successfully!', 'success');
        } catch (error) {
            setEditModalError(error.message); // Show error in modal
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleCancelConfirm = async () => {
        setSubmitLoading(true);
        setCancelModalError(''); // Clear previous errors
        try {
            await cancelLoanRequest(selectedLoan.id);
            setShowCancelModal(false);
            await fetchMyLoans();
            await fetchPendingRequests();
            showAlert('Loan request cancelled successfully!', 'success');
        } catch (error) {
            setCancelModalError(error.message); // Show error in modal
        } finally {
            setSubmitLoading(false);
            setSelectedLoan(null);
        }
    };

    // ==================== COMPUTED VALUES ====================

    const currentData = useMemo(() => {
        let data = activeTab === 'pending-requests' ? pendingRequests : myLoans;

        return data.filter(loan => {
            const matchesSearch = searchTerm === '' ||
                loan.loan_type_name?.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesStatus = statusFilter === '' || loan.status === statusFilter;
            return matchesSearch && matchesStatus;
        });
    }, [myLoans, pendingRequests, activeTab, searchTerm, statusFilter]);

    // Pagination
    const totalPages = Math.ceil(currentData.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentItems = currentData.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, statusFilter, activeTab]);

    const clearFilters = () => {
        setSearchTerm('');
        setStatusFilter('');
        setCurrentPage(1);
    };

    const getStatusBadge = (status) => {
        const statusColors = {
            'PENDING': 'warning',
            'APPROVED': 'info',
            'ACTIVE': 'success',
            'COMPLETED': 'primary',
            'REJECTED': 'danger',
            'CANCELLED': 'secondary'
        };
        return <Badge bg={statusColors[status] || 'secondary'} className="fs-12">{status}</Badge>;
    };

    const formatCurrency = (amount) => {
        if (!amount) return '0';
        return new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

    const calculateProgress = (loan) => {
        if (!loan.total_paid || !loan.loan_amount) return 0;
        return Math.min((loan.total_paid / loan.loan_amount) * 100, 100);
    };

    // Loading states
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Employee Self Service" title="My Loan Requests" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <Spinner animation="border" variant="primary" />
                                    <span className="ms-2">Checking permissions...</span>
                                </div>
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
                <PageTitle subName="Employee Self Service" title="My Loan Requests" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <Spinner animation="border" variant="primary" />
                                    <span className="ms-2">Loading your loans...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="my-loan-requests" requiredAction="view">
            <>
                <PageTitle subName="Employee Self Service" title="My Loan Requests" />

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

                {/* Stats Cards */}
                <Row className="mb-4">
                    <Col md={3}>
                        <Card className="border-0 bg-primary bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:wallet-money-broken" className="text-primary fs-24 mb-2" />
                                <h4 className="mb-1 text-primary">{myLoans.length}</h4>
                                <p className="text-muted mb-0 fs-12">Total Loans</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-warning bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:clock-circle-broken" className="text-warning fs-24 mb-2" />
                                <h4 className="mb-1 text-warning">{pendingRequests.length}</h4>
                                <p className="text-muted mb-0 fs-12">Pending Requests</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-success bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:check-circle-broken" className="text-success fs-24 mb-2" />
                                <h4 className="mb-1 text-success">{myLoans.filter(loan => loan.status === 'ACTIVE').length}</h4>
                                <p className="text-muted mb-0 fs-12">Active Loans</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-info bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:medal-star-broken" className="text-info fs-24 mb-2" />
                                <h4 className="mb-1 text-info">{myLoans.filter(loan => loan.status === 'COMPLETED').length}</h4>
                                <p className="text-muted mb-0 fs-12">Completed</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader className="border-bottom">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <CardTitle as={'h4'} className="mb-0">
                                        My Loan Requests
                                    </CardTitle>
                                    <div className="d-flex gap-2">
                                        {uiPermissions.canCreate && (
                                            <Button
                                                variant="primary"
                                                onClick={handleRequestClick}
                                                disabled={eligibilityLoading}
                                            >
                                                {eligibilityLoading ? (
                                                    <>
                                                        <Spinner animation="border" size="sm" className="me-1" />
                                                        Checking Eligibility...
                                                    </>
                                                ) : (
                                                    <>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Request Loan
                                                    </>
                                                )}
                                            </Button>
                                        )}
                                    </div>
                                </div>

                                {/* Navigation Tabs */}
                                <Nav variant="tabs" className="mb-3">
                                    <Nav.Item>
                                        <Nav.Link
                                            active={activeTab === 'all-loans'}
                                            onClick={() => setActiveTab('all-loans')}
                                            className="cursor-pointer"
                                        >
                                            All Loans ({myLoans.length})
                                        </Nav.Link>
                                    </Nav.Item>
                                    <Nav.Item>
                                        <Nav.Link
                                            active={activeTab === 'pending-requests'}
                                            onClick={() => setActiveTab('pending-requests')}
                                            className="cursor-pointer"
                                        >
                                            Pending Requests ({pendingRequests.length})
                                        </Nav.Link>
                                    </Nav.Item>
                                    <Nav.Item>
                                        <Nav.Link
                                            active={activeTab === 'loan-details'}
                                            onClick={() => setActiveTab('loan-details')}
                                            className="cursor-pointer"
                                        >
                                            Loan Details ({loanDetailsData?.loans?.length || 0})
                                        </Nav.Link>
                                    </Nav.Item>
                                </Nav>

                                {/* Search and Filters */}
                                <Row className="g-3">
                                    <Col md={4}>
                                        <Form.Group>
                                            <Form.Label>Search</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search by loan type..."
                                                    value={searchTerm}
                                                    onChange={(e) => setSearchTerm(e.target.value)}
                                                />
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label>Status</Form.Label>
                                            <Form.Select
                                                value={statusFilter}
                                                onChange={(e) => setStatusFilter(e.target.value)}
                                            >
                                                <option value="">All Status</option>
                                                <option value="PENDING">Pending</option>
                                                <option value="APPROVED">Approved</option>
                                                <option value="ACTIVE">Active</option>
                                                <option value="COMPLETED">Completed</option>
                                                <option value="REJECTED">Rejected</option>
                                                <option value="CANCELLED">Cancelled</option>
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label>&nbsp;</Form.Label>
                                            <Button
                                                variant="outline-secondary"
                                                className="w-100"
                                                onClick={clearFilters}
                                                disabled={!searchTerm && !statusFilter}
                                            >
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear
                                            </Button>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {/* Filter Summary */}
                                {(searchTerm || statusFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {currentData.length} of {activeTab === 'pending-requests' ? pendingRequests.length : myLoans.length} loans
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {statusFilter && <span className="ms-1">• Status: {statusFilter}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {activeTab === 'loan-details' ? (
                                    // Loan Details Table
                                    loanDetailsLoading ? (
                                        <div className="text-center py-5">
                                            <div className="d-flex justify-content-center align-items-center">
                                                <Spinner animation="border" variant="primary" />
                                                <span className="ms-2">Loading loan details...</span>
                                            </div>
                                        </div>
                                    ) : loanDetailsData?.loans?.length === 0 ? (
                                        <div className="text-center py-5">
                                            <IconifyIcon icon="solar:wallet-money-broken" className="fs-48 text-muted mb-3" />
                                            <h5 className="text-muted">No Loan Details Found</h5>
                                            <p className="text-muted mb-3">You don&apos;t have any loan records yet</p>
                                        </div>
                                    ) : (
                                        <>
                                            {/* Employee Summary for Loan Details */}
                                            {loanDetailsData && (
                                                <div className="p-3 bg-light border-bottom">
                                                    <Row>
                                                        <Col md={6}>
                                                            <h6 className="mb-1">Employee: {loanDetailsData.employee_name}</h6>
                                                            <small className="text-muted">ID: {loanDetailsData.employee_id}</small>
                                                        </Col>
                                                        <Col md={6} className="text-md-end">
                                                            <div className="d-flex justify-content-md-end gap-3">
                                                                <div>
                                                                    <small className="text-muted d-block">Total Loans</small>
                                                                    <strong className="text-primary">{loanDetailsData.total_loans}</strong>
                                                                </div>
                                                                <div>
                                                                    <small className="text-muted d-block">Active</small>
                                                                    <strong className="text-success">{loanDetailsData.active_loans_count}</strong>
                                                                </div>
                                                                <div>
                                                                    <small className="text-muted d-block">Completed</small>
                                                                    <strong className="text-info">{loanDetailsData.completed_loans_count}</strong>
                                                                </div>
                                                            </div>
                                                        </Col>
                                                    </Row>
                                                </div>
                                            )}

                                            <div className="table-responsive">
                                                <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                                    <thead className="bg-light-subtle">
                                                        <tr>
                                                            <th style={{ width: '50px' }}>#</th>
                                                            <th>Loan Information</th>
                                                            <th>Amount Details</th>
                                                            <th>Installment Info</th>
                                                            <th>Repayment Progress</th>
                                                            <th>Dates</th>
                                                            <th>Status</th>
                                                            <th>Approval Details</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {loanDetailsData?.loans?.map((loan, idx) => (
                                                            <tr key={loan.loan_id}>
                                                                <td>{idx + 1}</td>
                                                                <td>
                                                                    <div>
                                                                        <span className="fw-medium text-dark">
                                                                            {loan.loan_type_name}
                                                                        </span>
                                                                        <br />
                                                                        <small className="text-muted">
                                                                            Code: {loan.loan_type_code}
                                                                        </small>
                                                                        <br />
                                                                        <small className="text-info">
                                                                            Interest: {loan.interest_rate}%
                                                                        </small>
                                                                    </div>
                                                                </td>
                                                                <td>
                                                                    <div>
                                                                        <div className="fw-medium text-dark">
                                                                            ৳{formatCurrency(loan.loan_amount)}
                                                                        </div>
                                                                        <small className="text-success">
                                                                            Paid: ৳{formatCurrency(loan.total_paid)}
                                                                        </small>
                                                                        <br />
                                                                        <small className="text-warning">
                                                                            Remaining: ৳{formatCurrency(loan.remaining_balance)}
                                                                        </small>
                                                                    </div>
                                                                </td>
                                                                <td>
                                                                    <div>
                                                                        <div className="fw-medium text-dark">
                                                                            ৳{formatCurrency(loan.monthly_installment)}
                                                                        </div>
                                                                        <small className="text-muted">
                                                                            Monthly
                                                                        </small>
                                                                        <br />
                                                                        <small className="text-info">
                                                                            {loan.repayments_made}/{loan.total_installments} paid
                                                                        </small>
                                                                    </div>
                                                                </td>
                                                                <td>
                                                                    <div>
                                                                        <div className="d-flex align-items-center gap-2 mb-1">
                                                                            <div className="flex-grow-1">
                                                                                <ProgressBar
                                                                                    now={loan.progress_percentage}
                                                                                    style={{ height: '6px' }}
                                                                                    variant={loan.status === 'COMPLETED' ? 'success' : 'primary'}
                                                                                />
                                                                            </div>
                                                                            <small className="text-muted">
                                                                                {loan.progress_percentage}%
                                                                            </small>
                                                                        </div>
                                                                        <small className="text-muted">
                                                                            {loan.remaining_installments} remaining
                                                                        </small>
                                                                    </div>
                                                                </td>
                                                                <td>
                                                                    <div>
                                                                        <small className="text-muted d-block">
                                                                            Loan Date: {formatDate(loan.loan_date)}
                                                                        </small>
                                                                        {loan.repayment_start_date && (
                                                                            <small className="text-muted d-block">
                                                                                Started: {formatDate(loan.repayment_start_date)}
                                                                            </small>
                                                                        )}
                                                                        {loan.next_deduction_date && (
                                                                            <small className="text-info d-block">
                                                                                Next: {formatDate(loan.next_deduction_date)}
                                                                            </small>
                                                                        )}
                                                                    </div>
                                                                </td>
                                                                <td>
                                                                    {getStatusBadge(loan.status)}
                                                                </td>
                                                                <td>
                                                                    <div>
                                                                        {loan.approved_at ? (
                                                                            <>
                                                                                <small className="text-success d-block">
                                                                                    {formatDate(loan.approved_at)}
                                                                                </small>
                                                                                {loan.approved_by && (
                                                                                    <small className="text-muted d-block">
                                                                                        By: {loan.approved_by}
                                                                                    </small>
                                                                                )}
                                                                            </>
                                                                        ) : (
                                                                            <small className="text-muted">N/A</small>
                                                                        )}
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </>
                                    )
                                ) : (
                                    // Existing table content for other tabs
                                    currentItems.length === 0 ? (
                                        <div className="text-center py-5">
                                            <IconifyIcon icon="solar:wallet-money-broken" className="fs-48 text-muted mb-3" />
                                            <h5 className="text-muted">
                                                {activeTab === 'pending-requests' ? 'No Pending Requests' : 'No Loans Found'}
                                            </h5>
                                            <p className="text-muted mb-3">
                                                {currentData.length === 0 && (activeTab === 'pending-requests' ? pendingRequests.length : myLoans.length) > 0
                                                    ? "Try adjusting your search or filter criteria"
                                                    : activeTab === 'pending-requests'
                                                        ? "You have no pending loan requests"
                                                        : "You haven't requested any loans yet"
                                                }
                                            </p>
                                            {currentData.length === 0 && (activeTab === 'pending-requests' ? pendingRequests.length : myLoans.length) > 0 ? (
                                                <Button variant="outline-primary" onClick={clearFilters}>
                                                    <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                    Clear Filters
                                                </Button>
                                            ) : (
                                                <>
                                                    {uiPermissions.canCreate && (
                                                        <Button
                                                            variant="primary"
                                                            onClick={handleRequestClick}
                                                            disabled={eligibilityLoading}
                                                        >
                                                            {eligibilityLoading ? (
                                                                <>
                                                                    <Spinner animation="border" size="sm" className="me-1" />
                                                                    Checking Eligibility...
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                                    Request Loan
                                                                </>
                                                            )}
                                                        </Button>
                                                    )}
                                                </>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="table-responsive">
                                            <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                                <thead className="bg-light-subtle">
                                                    <tr>
                                                        <th style={{ width: '50px' }}>#</th>
                                                        <th>Loan Details</th>
                                                        <th>Amount & Progress</th>
                                                        <th>Installment</th>
                                                        <th>Status</th>
                                                        <th style={{ width: '200px' }}>Actions</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {currentItems.map((loan, idx) => (
                                                        <tr key={loan.id}>
                                                            <td>{startIndex + idx + 1}</td>
                                                            <td>
                                                                <div>
                                                                    <span className="fw-medium text-dark">
                                                                        {loan.loan_type_name}
                                                                    </span>
                                                                    <br />
                                                                    <small className="text-muted">
                                                                        Loan Required on: {new Date(loan.loan_date).toLocaleDateString()}
                                                                    </small>
                                                                    <br />
                                                                    {loan.repayment_start_date && (
                                                                        <>
                                                                            <small className="text-muted">
                                                                                Repayment Start: {new Date(loan.repayment_start_date).toLocaleDateString()}
                                                                            </small>
                                                                            <br />
                                                                        </>
                                                                    )}
                                                                    <small className="text-info">
                                                                        Interest: {loan.interest_rate}%
                                                                    </small>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div>
                                                                    <div className="fw-medium text-dark">
                                                                        ৳{formatCurrency(loan.loan_amount)}
                                                                    </div>
                                                                    {loan.status !== 'PENDING' && (
                                                                        <>
                                                                            <div className="d-flex align-items-center gap-2 mt-1">
                                                                                <div className="flex-grow-1">
                                                                                    <ProgressBar
                                                                                        now={calculateProgress(loan)}
                                                                                        style={{ height: '6px' }}
                                                                                        variant={loan.status === 'COMPLETED' ? 'success' : 'primary'}
                                                                                    />
                                                                                </div>
                                                                                <small className="text-muted">
                                                                                    {calculateProgress(loan).toFixed(1)}%
                                                                                </small>
                                                                            </div>
                                                                            <small className="text-success">
                                                                                Paid: ৳{formatCurrency(loan.total_paid || 0)}
                                                                            </small>
                                                                        </>
                                                                    )}
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div>
                                                                    <div className="fw-medium text-dark">
                                                                        ৳{formatCurrency(loan.installment_amount)}
                                                                    </div>
                                                                    <small className="text-muted">
                                                                        {loan.total_installments} installments
                                                                    </small>
                                                                    {loan.status !== 'PENDING' && (
                                                                        <>
                                                                            <br />
                                                                            <small className="text-warning">
                                                                                Remaining: ৳{formatCurrency(loan.remaining_balance || 0)}
                                                                            </small>
                                                                        </>
                                                                    )}
                                                                </div>
                                                            </td>
                                                            <td>
                                                                {getStatusBadge(loan.status)}
                                                            </td>
                                                            <td>
                                                                <div className="d-flex gap-1 flex-wrap">
                                                                    <Button
                                                                        variant="soft-primary"
                                                                        onClick={() => handleViewClick(loan)}
                                                                        title="View loan details"
                                                                    >
                                                                        <IconifyIcon icon="solar:eye-broken" />
                                                                    </Button>

                                                                    {loan.status === 'PENDING' && uiPermissions.canUpdate && (
                                                                        <Button
                                                                            variant="soft-info"
                                                                            onClick={() => handleEditClick(loan)}
                                                                            title="Edit request"
                                                                        >
                                                                            <IconifyIcon icon="solar:pen-2-broken" />
                                                                        </Button>
                                                                    )}

                                                                    {loan.status === 'PENDING' && uiPermissions.canDelete && (
                                                                        <Button
                                                                            variant="soft-danger"
                                                                            onClick={() => handleCancelClick(loan)}
                                                                            title="Cancel request"
                                                                        >
                                                                            <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" />
                                                                        </Button>
                                                                    )}
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )
                                )}
                            </CardBody>

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <CardFooter>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <div className="text-muted">
                                            Showing {startIndex + 1} to {Math.min(endIndex, currentData.length)} of {currentData.length} loans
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

                {/* Request Loan Modal */}
                <Modal show={showRequestModal} onHide={() => setShowRequestModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Request Loan
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {requestModalError && (
                            <Alert variant="danger" className="mb-3">
                                {requestModalError}
                            </Alert>
                        )}
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Loan Type <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="loan_type"
                                        value={formData.loan_type}
                                        onChange={(e) => handleLoanTypeChange(e.target.value)}
                                        isInvalid={!!formErrors.loan_type}
                                        disabled={eligibilityLoading}
                                    >
                                        <option value="">
                                            {eligibilityLoading ? 'Loading eligibility...' : 'Select Loan Type'}
                                        </option>
                                        {loanTypes.map(type => {
                                            const eligibilityData = employeeSpecificLoanAmounts[type.id];
                                            const maxAmount = eligibilityData?.max_eligible_amount || type.max_loan_amount;
                                            const canApply = eligibilityData?.can_apply !== false; // Default to true if not loaded yet
                                            const hasActiveLoan = eligibilityData?.has_active_loan || false;

                                            return (
                                                <option
                                                    key={type.id}
                                                    value={type.id}
                                                    disabled={!canApply}
                                                >
                                                    {type.loan_name} (Max: ৳{formatCurrency(maxAmount)})
                                                    {hasActiveLoan ? ' - Active loan exists' : ''}
                                                    {!canApply && !hasActiveLoan ? ' - Not eligible' : ''}
                                                </option>
                                            );
                                        })}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.loan_type}
                                    </Form.Control.Feedback>
                                    {eligibilityLoading && (
                                        <Form.Text className="text-muted">
                                            <Spinner animation="border" size="sm" className="me-1" />
                                            Checking your eligibility for each loan type...
                                        </Form.Text>
                                    )}
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Interest Rate</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={selectedLoanType ? `${selectedLoanType.interest_rate}%` : 'Select loan type first'}
                                        disabled
                                        className="bg-light"
                                    />
                                    <Form.Text className="text-muted">
                                        Interest rate is automatically set based on loan type
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Loan Amount <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="loan_amount"
                                        value={formData.loan_amount}
                                        onChange={handleInputChange}
                                        onInput={(e) => {
                                            // Restrict to 2 decimal places
                                            const value = e.target.value;
                                            if (value.includes('.')) {
                                                const parts = value.split('.');
                                                if (parts[1] && parts[1].length > 2) {
                                                    e.target.value = parts[0] + '.' + parts[1].slice(0, 2);
                                                }
                                            }
                                        }}
                                        placeholder="0.00"
                                        step="0.01"
                                        min="0"
                                        max={selectedLoanType?.max_loan_amount}
                                        isInvalid={!!formErrors.loan_amount}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.loan_amount}
                                    </Form.Control.Feedback>
                                    {selectedLoanType && (
                                        <Form.Text className="text-muted">
                                            {(() => {
                                                const eligibilityData = employeeSpecificLoanAmounts[selectedLoanType.id];
                                                const maxAmount = eligibilityData?.max_eligible_amount || selectedLoanType.max_loan_amount;
                                                return `Your maximum eligible amount: ৳${formatCurrency(maxAmount)}`;
                                            })()}
                                        </Form.Text>
                                    )}
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Total Installments <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="total_installments"
                                        value={formData.total_installments}
                                        onChange={handleInputChange}
                                        placeholder="0"
                                        min="1"
                                        max={selectedLoanType?.max_repayment_period_months || undefined}
                                        isInvalid={!!formErrors.total_installments}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.total_installments}
                                    </Form.Control.Feedback>
                                    {selectedLoanType && (
                                        <Form.Text className="text-muted">
                                            Maximum period: {selectedLoanType.max_repayment_period_months} months
                                        </Form.Text>
                                    )}
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Loan Required on <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="date"
                                        name="loan_date"
                                        value={formData.loan_date}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.loan_date}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.loan_date}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                {/* Show calculated installment amount if possible */}
                                {selectedLoanType && formData.loan_amount && formData.total_installments && (
                                    <Form.Group className="mb-3">
                                        <Form.Label>Estimated Monthly Installment</Form.Label>
                                        <Form.Control
                                            type="text"
                                            value={`৳${formatCurrency(
                                                (parseFloat(formData.loan_amount) * (1 + selectedLoanType.interest_rate / 100)) /
                                                parseInt(formData.total_installments)
                                            )}`}
                                            disabled
                                            className="bg-light"
                                        />
                                        <Form.Text className="text-muted">
                                            This is an estimate. Final amount will be calculated upon approval.
                                        </Form.Text>
                                    </Form.Group>
                                )}
                            </Col>
                        </Row>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowRequestModal(false)} disabled={submitLoading}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleRequestSubmit}
                            disabled={submitLoading || !formData.loan_type}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" className="me-2" />
                                    Submitting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Submit Request
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Edit Loan Request Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Loan Request
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {editModalError && (
                            <Alert variant="danger" className="mb-3">
                                {editModalError}
                            </Alert>
                        )}
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Loan Type <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="loan_type"
                                        value={formData.loan_type}
                                        onChange={(e) => handleLoanTypeChange(e.target.value)}
                                        isInvalid={!!formErrors.loan_type}
                                        disabled={eligibilityLoading}
                                    >
                                        <option value="">
                                            {eligibilityLoading ? 'Loading eligibility...' : 'Select Loan Type'}
                                        </option>
                                        {loanTypes.map(type => {
                                            const eligibilityData = employeeSpecificLoanAmounts[type.id];
                                            const maxAmount = eligibilityData?.max_eligible_amount || type.max_loan_amount;
                                            const canApply = eligibilityData?.can_apply !== false; // Default to true if not loaded yet
                                            const hasActiveLoan = eligibilityData?.has_active_loan || false;

                                            return (
                                                <option
                                                    key={type.id}
                                                    value={type.id}
                                                    disabled={!canApply}
                                                >
                                                    {type.loan_name} (Max: ৳{formatCurrency(maxAmount)})
                                                    {hasActiveLoan ? ' - Active loan exists' : ''}
                                                    {!canApply && !hasActiveLoan ? ' - Not eligible' : ''}
                                                </option>
                                            );
                                        })}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.loan_type}
                                    </Form.Control.Feedback>
                                    {eligibilityLoading && (
                                        <Form.Text className="text-muted">
                                            <Spinner animation="border" size="sm" className="me-1" />
                                            Checking your eligibility for each loan type...
                                        </Form.Text>
                                    )}
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Interest Rate</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={selectedLoanType ? `${selectedLoanType.interest_rate}%` : 'Select loan type first'}
                                        disabled
                                        className="bg-light"
                                    />
                                    <Form.Text className="text-muted">
                                        Interest rate is automatically set based on loan type
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Loan Amount <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="loan_amount"
                                        value={formData.loan_amount}
                                        onChange={handleInputChange}
                                        placeholder="0.00"
                                        step="0.01"
                                        min="0"
                                        max={selectedLoanType?.max_loan_amount || undefined}
                                        isInvalid={!!formErrors.loan_amount}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.loan_amount}
                                    </Form.Control.Feedback>
                                    {selectedLoanType && (
                                        <Form.Text className="text-muted">
                                            {(() => {
                                                const eligibilityData = employeeSpecificLoanAmounts[selectedLoanType.id];
                                                const maxAmount = eligibilityData?.max_eligible_amount || selectedLoanType.max_loan_amount;
                                                return `Your maximum eligible amount: ৳${formatCurrency(maxAmount)}`;
                                            })()}
                                        </Form.Text>
                                    )}
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Total Installments <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="total_installments"
                                        value={formData.total_installments}
                                        onChange={handleInputChange}
                                        placeholder="0"
                                        min="1"
                                        max={selectedLoanType?.max_repayment_period_months || undefined}
                                        isInvalid={!!formErrors.total_installments}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.total_installments}
                                    </Form.Control.Feedback>
                                    {selectedLoanType && (
                                        <Form.Text className="text-muted">
                                            Maximum period: {selectedLoanType.max_repayment_period_months} months
                                        </Form.Text>
                                    )}
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Loan Required on <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="date"
                                        name="loan_date"
                                        value={formData.loan_date}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.loan_date}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.loan_date}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                {/* Show calculated installment amount if possible */}
                                {selectedLoanType && formData.loan_amount && formData.total_installments && (
                                    <Form.Group className="mb-3">
                                        <Form.Label>Estimated Monthly Installment</Form.Label>
                                        <Form.Control
                                            type="text"
                                            value={`৳${formatCurrency(
                                                (parseFloat(formData.loan_amount) * (1 + selectedLoanType.interest_rate / 100)) /
                                                parseInt(formData.total_installments)
                                            )}`}
                                            disabled
                                            className="bg-light"
                                        />
                                        <Form.Text className="text-muted">
                                            This is an estimate. Final amount will be calculated upon approval.
                                        </Form.Text>
                                    </Form.Group>
                                )}
                            </Col>
                        </Row>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowEditModal(false)} disabled={submitLoading}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleEditSubmit}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" className="me-2" />
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Update Request
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* View Loan Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Loan Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedLoan && (
                            <Row>
                                <Col md={6}>
                                    <Card className="border">
                                        <CardHeader>
                                            <h6 className="mb-0">Loan Information</h6>
                                        </CardHeader>
                                        <CardBody>
                                            <div className="mb-2">
                                                <strong>Type:</strong> {selectedLoan.loan_type_name}
                                            </div>
                                            <div className="mb-2">
                                                <strong>Amount:</strong> ৳{formatCurrency(selectedLoan.loan_amount)}
                                            </div>
                                            <div className="mb-2">
                                                <strong>Interest Rate:</strong> {selectedLoan.interest_rate}%
                                            </div>
                                            <div className="mb-2">
                                                <strong>Status:</strong> {getStatusBadge(selectedLoan.status)}
                                            </div>
                                        </CardBody>
                                    </Card>
                                </Col>
                                <Col md={6}>
                                    <Card className="border">
                                        <CardHeader>
                                            <h6 className="mb-0">Repayment Details</h6>
                                        </CardHeader>
                                        <CardBody>
                                            <div className="mb-2">
                                                <strong>Installment Amount:</strong> ৳{formatCurrency(selectedLoan.installment_amount)}
                                            </div>
                                            <div className="mb-2">
                                                <strong>Number of Installments:</strong> {selectedLoan.total_installments}
                                            </div>
                                            {selectedLoan.repayment_start_date && (
                                                <div className="mb-2">
                                                    <strong>Start Date:</strong> {new Date(selectedLoan.repayment_start_date).toLocaleDateString()}
                                                </div>
                                            )}
                                        </CardBody>
                                    </Card>
                                </Col>
                                {selectedLoan.status !== 'PENDING' && (
                                    <Col md={12}>
                                        <Card className="border mt-3">
                                            <CardHeader>
                                                <h6 className="mb-0">Payment Progress</h6>
                                            </CardHeader>
                                            <CardBody>
                                                <div className="mb-2">
                                                    <strong>Total Paid:</strong> ৳{formatCurrency(selectedLoan.total_paid || 0)}
                                                </div>
                                                <div className="mb-2">
                                                    <strong>Remaining Balance:</strong> ৳{formatCurrency(selectedLoan.remaining_balance || 0)}
                                                </div>
                                                <div className="mt-2">
                                                    <ProgressBar
                                                        now={calculateProgress(selectedLoan)}
                                                        style={{ height: '8px' }}
                                                        variant={selectedLoan.status === 'COMPLETED' ? 'success' : 'primary'}
                                                    />
                                                    <small className="text-muted">
                                                        {calculateProgress(selectedLoan).toFixed(1)}% completed
                                                    </small>
                                                </div>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                )}
                                {selectedLoan.remarks && (
                                    <Col md={12}>
                                        <Card className="border mt-3">
                                            <CardHeader>
                                                <h6 className="mb-0">Remarks</h6>
                                            </CardHeader>
                                            <CardBody>
                                                <p className="mb-0" style={{ whiteSpace: 'pre-wrap' }}>
                                                    {selectedLoan.remarks}
                                                </p>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                )}
                            </Row>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowViewModal(false)}>
                            Close
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Cancel Loan Request Modal */}
                <Modal show={showCancelModal} onHide={() => setShowCancelModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-2" />
                            Cancel Loan Request
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {cancelModalError && (
                            <Alert variant="danger" className="mb-3">
                                {cancelModalError}
                            </Alert>
                        )}
                        {selectedLoan && (
                            <div>
                                <div className="text-center mb-3">
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="text-danger fs-48 mb-2" />
                                    <h5 className="text-danger">Confirm Cancellation</h5>
                                </div>
                                <div className="bg-light p-3 rounded mb-3">
                                    <h6>Loan Request Details</h6>
                                    <div>Type: <strong>{selectedLoan.loan_type_name}</strong></div>
                                    <div>Amount: <strong>৳{formatCurrency(selectedLoan.loan_amount)}</strong></div>
                                    <div>Status: <Badge bg={getStatusBadge(selectedLoan.status).props.bg}>{selectedLoan.status}</Badge></div>
                                </div>
                                <Alert variant="warning">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                    <strong>Warning!</strong> This action cannot be undone. Your loan request will be cancelled permanently.
                                </Alert>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowCancelModal(false)}>
                            Keep Request
                        </Button>
                        <Button
                            variant="danger"
                            onClick={handleCancelConfirm}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" className="me-2" />
                                    Cancelling...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-1" />
                                    Cancel Request
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                <style jsx>{`
                    .cursor-pointer {
                        cursor: pointer;
                    }
                    .hover-bg-light:hover {
                        background-color: #f8f9fa;
                    }
                    .table-hover tbody tr:hover {
                        background-color: rgba(0, 0, 0, 0.02);
                    }
                    .fs-12 { font-size: 0.75rem; }
                    .fs-24 { font-size: 1.5rem; }
                    .fs-48 { font-size: 3rem; }
                `}</style>
            </>
        </PageAccessGuard>
    );
};

export default MyLoanRequestPage;