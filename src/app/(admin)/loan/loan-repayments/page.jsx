'use client';
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import PageTitle from '@/components/ui/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Spinner, Dropdown } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/utils/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import { secureTokenManager } from '@/utils/secureTokenManager';

// Searchable Loan Dropdown Component
const SearchableLoanDropdown = ({
    loans,
    value,
    onChange,
    onLoanSelect, // Add new prop for loan selection callback
    placeholder = "Select Loan",
    isInvalid = false,
    name = "loan"
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedLoan, setSelectedLoan] = useState(null);

    useEffect(() => {
        if (value) {
            const loan = loans.find(l => l.id.toString() === value.toString());
            setSelectedLoan(loan);
        } else {
            setSelectedLoan(null);
        }
    }, [value, loans]);

    const filteredLoans = useMemo(() => {
        if (!searchTerm) return loans;
        return loans.filter(loan =>
            loan.employee_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            loan.loan_type_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            loan.employee_id?.toString().includes(searchTerm)
        );
    }, [loans, searchTerm]);

    const handleSelect = (loan) => {
        setSelectedLoan(loan);
        onChange({
            target: {
                name: name,
                value: loan.id
            }
        });

        // Call the callback to update principal amount and other fields
        if (onLoanSelect) {
            onLoanSelect(loan);
        }

        setIsOpen(false);
        setSearchTerm('');
    };

    const formatCurrency = (amount) => {
        if (!amount) return '0';
        return new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

    return (
        <div className="position-relative">
            <div
                className={`form-control d-flex align-items-center justify-content-between ${isInvalid ? 'is-invalid' : ''}`}
                style={{ cursor: 'pointer' }}
                onClick={() => setIsOpen(!isOpen)}
            >
                <span className={selectedLoan ? 'text-dark' : 'text-muted'}>
                    {selectedLoan ? `${selectedLoan.employee_name} - ${selectedLoan.loan_type_name} (৳${formatCurrency(selectedLoan.remaining_balance)} remaining)` : placeholder}
                </span>
                <IconifyIcon icon={isOpen ? "solar:alt-arrow-up-broken" : "solar:alt-arrow-down-broken"} />
            </div>

            {isOpen && (
                <div
                    className="dropdown-menu show w-100 shadow-lg"
                    style={{
                        position: 'absolute',
                        top: '100%',
                        left: 0,
                        right: 0,
                        zIndex: 1050,
                        maxHeight: '350px',
                        overflow: 'auto'
                    }}
                >
                    <div className="p-2">
                        <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Search loans by employee name, loan type..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            autoFocus
                        />
                    </div>

                    {filteredLoans.length === 0 ? (
                        <div className="dropdown-item-text text-muted text-center py-3">
                            No loans found
                        </div>
                    ) : (
                        filteredLoans.map(loan => (
                            <button
                                key={loan.id}
                                type="button"
                                className="dropdown-item d-flex align-items-center"
                                onClick={() => handleSelect(loan)}
                            >
                                <div className="me-2">
                                    <div className="avatar-xs bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                        <IconifyIcon icon="solar:banknote-2-broken" className="text-primary fs-12" />
                                    </div>
                                </div>
                                <div className="flex-grow-1">
                                    <div className="fw-medium">{loan.employee_name}</div>
                                    <small className="text-muted">{loan.loan_type_name}</small>
                                    <div className="text-success fs-12">৳{formatCurrency(loan.remaining_balance)} remaining</div>
                                </div>
                            </button>
                        ))
                    )}
                </div>
            )}
        </div>
    );
};

// Searchable Pay Period Dropdown Component
const SearchablePayPeriodDropdown = ({
    payPeriods,
    value,
    onChange,
    placeholder = "Select Pay Period",
    isInvalid = false,
    name = "pay_period",
    showAllOption = false // New prop to show "All" option for filters
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedPayPeriod, setSelectedPayPeriod] = useState(null);

    useEffect(() => {
        if (value) {
            const payPeriod = payPeriods.find(p => p.id.toString() === value.toString());
            setSelectedPayPeriod(payPeriod);
        } else {
            setSelectedPayPeriod(null);
        }
    }, [value, payPeriods]);

    const filteredPayPeriods = useMemo(() => {
        if (!searchTerm) return payPeriods;
        return payPeriods.filter(period =>
            period.period_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            period.start_date?.includes(searchTerm) ||
            period.end_date?.includes(searchTerm)
        );
    }, [payPeriods, searchTerm]);

    const handleSelect = (payPeriod) => {
        setSelectedPayPeriod(payPeriod);
        onChange({
            target: {
                name: name,
                value: payPeriod ? payPeriod.id : ''
            }
        });
        setIsOpen(false);
        setSearchTerm('');
    };

    const handleClearSelection = () => {
        setSelectedPayPeriod(null);
        onChange({
            target: {
                name: name,
                value: ''
            }
        });
        setIsOpen(false);
        setSearchTerm('');
    };

    return (
        <div className="position-relative">
            <div
                className={`form-control d-flex align-items-center justify-content-between ${isInvalid ? 'is-invalid' : ''}`}
                style={{ cursor: 'pointer' }}
                onClick={() => setIsOpen(!isOpen)}
            >
                <span className={selectedPayPeriod ? 'text-dark' : 'text-muted'}>
                    {selectedPayPeriod ? selectedPayPeriod.period_name : placeholder}
                </span>
                <IconifyIcon icon={isOpen ? "solar:alt-arrow-up-broken" : "solar:alt-arrow-down-broken"} />
            </div>

            {isOpen && (
                <div
                    className="dropdown-menu show w-100 shadow-lg"
                    style={{
                        position: 'absolute',
                        top: '100%',
                        left: 0,
                        right: 0,
                        zIndex: 1050,
                        maxHeight: '350px',
                        overflow: 'auto'
                    }}
                >
                    <div className="p-2">
                        <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Search pay periods..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            autoFocus
                        />
                    </div>

                    {/* Show "All" option for filter dropdowns */}
                    {showAllOption && placeholder.includes('All') && (
                        <button
                            type="button"
                            className="dropdown-item d-flex align-items-center"
                            onClick={handleClearSelection}
                        >
                            <div className="me-2">
                                <div className="avatar-xs bg-secondary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                    <IconifyIcon icon="solar:list-broken" className="text-secondary fs-12" />
                                </div>
                            </div>
                            <div className="flex-grow-1">
                                <div className="fw-medium">{placeholder}</div>
                                <small className="text-muted">Show all periods</small>
                            </div>
                        </button>
                    )}

                    {filteredPayPeriods.length === 0 ? (
                        <div className="dropdown-item-text text-muted text-center py-3">
                            No pay periods found
                        </div>
                    ) : (
                        filteredPayPeriods.map(period => (
                            <button
                                key={period.id}
                                type="button"
                                className="dropdown-item d-flex align-items-center"
                                onClick={() => handleSelect(period)}
                            >
                                <div className="me-2">
                                    <div className="avatar-xs bg-info bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                        <IconifyIcon icon="solar:calendar-broken" className="text-info fs-12" />
                                    </div>
                                </div>
                                <div className="flex-grow-1">
                                    <div className="fw-medium">{period.period_name}</div>
                                    <small className="text-muted">
                                        {period.start_date} to {period.end_date}
                                    </small>
                                </div>
                            </button>
                        ))
                    )}
                </div>
            )}
        </div>
    );
};

const LoanRepaymentPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // States
    const [repayments, setRepayments] = useState([]);
    const [loans, setLoans] = useState([]);
    const [payPeriods, setPayPeriods] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [loanFilter, setLoanFilter] = useState('');
    const [dateFromFilter, setDateFromFilter] = useState('');
    const [dateToFilter, setDateToFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);
    const [payPeriodFilter, setPayPeriodFilter] = useState('');

    // Modal states
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);

    // Form states
    const [selectedRepayment, setSelectedRepayment] = useState(null);
    const [formData, setFormData] = useState({
        loan: '',
        pay_period: '',
        repayment_date: '',
        amount_paid: '',
        principal_amount: '',
        interest_amount: '',
        remarks: ''
    });

    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // ✅ PERMISSIONS - Only need view and create since update/delete are not allowed
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('loan-repayments', [
        'view', 'create'
    ]);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: false, // Explicitly disabled
        canDelete: false, // Explicitly disabled
        canManage: hasPermission('create'),
        isReadOnly: hasPermission('view') && !hasPermission('create'),
        isSuperUser: isSuperUser
    }), [hasPermission, isSuperUser]);

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    // Helper function to get pay period name by ID
    const getPayPeriodName = useCallback((payPeriodId) => {
        if (!payPeriodId || !payPeriods.length) return 'N/A';
        const payPeriod = payPeriods.find(p => p.id.toString() === payPeriodId.toString());
        return payPeriod ? payPeriod.period_name : 'N/A';
    }, [payPeriods]);

    // ==================== API FUNCTIONS ====================

    const fetchRepayments = useCallback(async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan-repayments/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setRepayments(data);
            } else {
                throw new Error('Failed to fetch loan repayments');
            }
        } catch (error) {
            // console.error('Error fetching loan repayments:', error);
            showAlert('Failed to fetch loan repayments', 'danger');
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchLoans = useCallback(async () => {
        try {
            const status = "APPROVED";
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-loans/fetch-all/?status=${status}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                // Only show loans with remaining balance > 0
                const loansWithBalance = data.filter(loan => parseFloat(loan.remaining_balance || 0) > 0);
                setLoans(loansWithBalance);
            }
        } catch (error) {
            // console.error('Error fetching loans:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchPayPeriods = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/pay-periods/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setPayPeriods(data);
            }
        } catch (error) {
            // console.error('Error fetching pay periods:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchRepayments();
            fetchLoans();
            fetchPayPeriods();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchRepayments, fetchLoans, fetchPayPeriods]);

    const createRepayment = async (repaymentData) => {
        const dataToSend = {
            ...repaymentData,
            interest_amount: 0 // Always send 0
        };

        const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan-repayments/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(dataToSend),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error);
        }

        return response.json();
    };

    // ==================== HELPER FUNCTIONS ====================

    const resetForm = () => {
        setFormData({
            loan: '',
            pay_period: '',
            repayment_date: '',
            amount_paid: '',
            principal_amount: '',
            interest_amount: '0', // Set default to 0
            remarks: ''
        });
        setFormErrors({});
        setSelectedRepayment(null);
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.loan) {
            errors.loan = 'Loan is required';
        }
        if (!formData.pay_period) {
            errors.pay_period = 'Pay period is required';
        }
        if (!formData.repayment_date) {
            errors.repayment_date = 'Repayment date is required';
        }
        if (!formData.amount_paid || formData.amount_paid <= 0) {
            errors.amount_paid = 'Amount paid must be greater than zero';
        }
        if (!formData.principal_amount || formData.principal_amount < 0) {
            errors.principal_amount = 'Principal amount cannot be negative';
        }

        // Validate that amount paid equals remaining balance (FULL PAYMENT ONLY)
        if (formData.loan && formData.amount_paid) {
            const selectedLoan = loans.find(l => l.id.toString() === formData.loan.toString());
            if (selectedLoan) {
                const amountPaid = parseFloat(formData.amount_paid || 0);
                const remainingBalance = parseFloat(selectedLoan.remaining_balance || 0);

                if (Math.abs(amountPaid - remainingBalance) > 0.01) { // Allow for small floating point differences
                    errors.amount_paid = `Amount paid must equal the full remaining balance (৳${formatCurrency(remainingBalance)})`;
                }
            }
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // ==================== MODAL HANDLERS ====================

    const handleCreateClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create repayments', 'warning');
            return;
        }
        resetForm();
        setShowCreateModal(true);
    };

    const handleViewClick = (repayment) => {
        setSelectedRepayment(repayment);
        setShowViewModal(true);
    };

    const handleLoanSelect = (loan) => {
        setFormData(prev => ({
            ...prev,
            principal_amount: loan.loan_amount, // Auto-populate from loan amount
            amount_paid: loan.remaining_balance, // Auto-populate with remaining balance (FULL PAYMENT)
            interest_amount: '0' // Always set to 0
        }));
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;

        // Prevent editing principal_amount and amount_paid directly
        if (name === 'principal_amount' || name === 'amount_paid') {
            return;
        }

        setFormData(prev => ({
            ...prev,
            [name]: value
        }));

        if (formErrors[name]) {
            setFormErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    const handleCreateSubmit = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await createRepayment(formData);
            setShowCreateModal(false);
            resetForm();
            await fetchRepayments();
            await fetchLoans(); // Refresh loans to update remaining balances
            showAlert('Loan repayment recorded successfully! This loan is now fully paid.', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    // ==================== COMPUTED VALUES ====================

    const filteredRepayments = useMemo(() => {
        return repayments.filter(repayment => {
            const matchesSearch = searchTerm === '' ||
                repayment.employee_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                repayment.loan_type_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                repayment.employee_full_name?.toLowerCase().includes(searchTerm.toLowerCase());

            // Fix: Ensure both values are strings and handle null/undefined cases
            const matchesPayPeriod = payPeriodFilter === '' ||
                (repayment.pay_period && repayment.pay_period.toString() === payPeriodFilter.toString());

            const matchesDateFrom = !dateFromFilter || new Date(repayment.repayment_date) >= new Date(dateFromFilter);
            const matchesDateTo = !dateToFilter || new Date(repayment.repayment_date) <= new Date(dateToFilter);

            return matchesSearch && matchesPayPeriod && matchesDateFrom && matchesDateTo;
        });
    }, [repayments, searchTerm, payPeriodFilter, dateFromFilter, dateToFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredRepayments.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentRepayments = filteredRepayments.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, payPeriodFilter, dateFromFilter, dateToFilter]);

    const clearFilters = () => {
        setSearchTerm('');
        setPayPeriodFilter('');
        setDateFromFilter('');
        setDateToFilter('');
        setCurrentPage(1);
    };

    const formatCurrency = (amount) => {
        if (!amount) return '0';
        return new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleDateString();
    };

    // Calculate statistics
    const totalAmount = repayments.reduce((sum, r) => sum + parseFloat(r.amount_paid || 0), 0);
    const totalPrincipal = repayments.reduce((sum, r) => sum + parseFloat(r.principal_amount || 0), 0);
    const totalInterest = repayments.reduce((sum, r) => sum + parseFloat(r.interest_amount || 0), 0);

    // Loading states
    if (permissionsLoading) {
        return (
            <>
                <PageTitle title="Loan Repayment Management" />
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
                <PageTitle title="Loan Repayment Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <Spinner animation="border" variant="primary" />
                                    <span className="ms-2">Loading repayments...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="loan-repayments" requiredAction="view">
            <>
                <PageTitle title="Loan Repayment Management" />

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

                {/* Important Notice */}
                <Row className="mb-4">
                    <Col xl={12}>
                        <Alert variant="info" className="d-flex align-items-start">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1" />
                            <div>
                                <h6 className="mb-1">Important Notice about Loan Repayments</h6>
                                <ul className="mb-0 ps-3">
                                    <li>Each repayment must be for the <strong>full remaining balance</strong> of the loan</li>
                                    <li>Partial payments are not allowed - loans must be paid in full</li>
                                    <li>Once a repayment is recorded, it <strong>cannot be edited or deleted</strong></li>
                                    <li>Recording a repayment will immediately close the loan</li>
                                </ul>
                            </div>
                        </Alert>
                    </Col>
                </Row>

                {/* Stats Cards */}
                <Row className="mb-4">
                    <Col md={4}>
                        <Card className="border-0 bg-primary bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:dollar-minimalistic-broken" className="text-primary fs-24 mb-2" />
                                <h4 className="mb-1 text-primary">{repayments.length}</h4>
                                <p className="text-muted mb-0 fs-12">Total Repayments</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={4}>
                        <Card className="border-0 bg-success bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:banknote-2-broken" className="text-success fs-24 mb-2" />
                                <h4 className="mb-1 text-success">৳{formatCurrency(totalAmount)}</h4>
                                <p className="text-muted mb-0 fs-12">Total Amount Paid</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={4}>
                        <Card className="border-0 bg-warning bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:banknote-2-broken" className="text-warning fs-24 mb-2" />
                                <h4 className="mb-1 text-warning">৳{formatCurrency(totalPrincipal)}</h4>
                                <p className="text-muted mb-0 fs-12">Total Loan</p>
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
                                        Loan Repayments
                                    </CardTitle>
                                    <div className="d-flex gap-2">
                                        {uiPermissions.canCreate && (
                                            <AppButton variant="primary" size="sm" onClick={handleCreateClick}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Record Full Repayment
                                            </AppButton>
                                        )}
                                    </div>
                                </div>

                                {/* Search and Filters */}
                                <Row className="g-3">
                                    <Col md={4}>
                                        <Form.Label>&nbsp;</Form.Label>
                                        <InputGroup>
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-broken" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search by employee name, ID, or loan type..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Label>Pay Period</Form.Label>
                                        <SearchablePayPeriodDropdown
                                            payPeriods={payPeriods}
                                            value={payPeriodFilter}
                                            onChange={(e) => setPayPeriodFilter(e.target.value)}
                                            placeholder="All Pay Periods"
                                            isInvalid={false}
                                            name="payPeriodFilter"
                                            showAllOption={true}
                                        />
                                    </Col>
                                    <Col md={2}>
                                        <Form.Label>Date From</Form.Label>
                                        <UniversalDatePicker
                                            type="date"
                                            placeholder="Date From"
                                            value={dateFromFilter}
                                            onChange={(e) => setDateFromFilter(e.target.value)}
                                        />
                                    </Col>
                                    <Col md={2}>
                                        <Form.Label>Date To</Form.Label>
                                        <UniversalDatePicker
                                            type="date"
                                            placeholder="Date To"
                                            value={dateToFilter}
                                            onChange={(e) => setDateToFilter(e.target.value)}
                                        />
                                    </Col>
                                    <Col md={2}>
                                        <Form.Label>&nbsp;</Form.Label>
                                        <AppButton
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                            disabled={!searchTerm && !payPeriodFilter && !dateFromFilter && !dateToFilter}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear Filters
                                        </AppButton>
                                    </Col>
                                </Row>

                                {/* Filter Summary */}
                                {(searchTerm || payPeriodFilter || dateFromFilter || dateToFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredRepayments.length} of {repayments.length} repayments
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {payPeriodFilter && <span className="ms-1">• Pay Period: {payPeriods.find(p => p.id.toString() === payPeriodFilter)?.period_name}</span>}
                                            {dateFromFilter && <span className="ms-1">• From: {dateFromFilter}</span>}
                                            {dateToFilter && <span className="ms-1">• To: {dateToFilter}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentRepayments.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:dollar-minimalistic-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Repayments Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredRepayments.length === 0 && repayments.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "Get started by recording your first loan repayment"
                                            }
                                        </p>
                                        {filteredRepayments.length === 0 && repayments.length > 0 ? (
                                            <AppButton variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </AppButton>
                                        ) : (
                                            <>
                                                {uiPermissions.canCreate && (
                                                    <AppButton variant="primary" onClick={handleCreateClick}>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Record Full Repayment
                                                    </AppButton>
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
                                                    <th>Employee & Loan</th>
                                                    <th>Pay Period</th>
                                                    <th>Repayment Date</th>
                                                    <th>Amount Paid</th>
                                                    <th>Total Loan</th>
                                                    <th>Status</th>
                                                    <th style={{ width: '100px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentRepayments.map((repayment, idx) => (
                                                    <tr key={repayment.id}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon icon="solar:user-broken" className="text-primary fs-18" />
                                                                </div>
                                                                <div className="min-w-0">
                                                                    <span className="text-dark fw-medium fs-15 d-block text-truncate">
                                                                        {repayment.employee_full_name || repayment.employee_id}
                                                                    </span>
                                                                    <small className="text-muted d-block text-truncate">
                                                                        {repayment.employee_id}
                                                                        {repayment.loan_type_name ? ` · ${repayment.loan_type_name}` : ''}
                                                                    </small>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <span className="fw-medium text-dark">
                                                                {getPayPeriodName(repayment.pay_period)}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <span className="fw-medium text-dark">
                                                                {formatDate(repayment.repayment_date)}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <div className="fw-medium text-success">
                                                                ৳{formatCurrency(repayment.amount_paid)}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="fw-medium text-dark">
                                                                ৳{formatCurrency(repayment.principal_amount)}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <Badge bg="success" className="fs-12">
                                                                <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                                                Fully Paid
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <AppButton
                                                                variant="soft-primary"
                                                                onClick={() => handleViewClick(repayment)}
                                                                className="d-flex align-items-center"
                                                                title="View repayment details"
                                                            >
                                                                <IconifyIcon icon="solar:eye-broken" />
                                                            </AppButton>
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredRepayments.length)} of {filteredRepayments.length} repayments
                                        </div>
                                        <nav aria-label="Page navigation">
                                            <ul className="pagination justify-content-end mb-0">
                                                <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                                                    <AppButton
                                                        className="page-link"
                                                        variant="link"
                                                        onClick={() => setCurrentPage(currentPage - 1)}
                                                        disabled={currentPage === 1}
                                                    >
                                                        Previous
                                                    </AppButton>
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
                                                            <AppButton
                                                                className="page-link"
                                                                variant="link"
                                                                onClick={() => setCurrentPage(pageNum)}
                                                            >
                                                                {pageNum}
                                                            </AppButton>
                                                        </li>
                                                    );
                                                })}

                                                <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                                                    <AppButton
                                                        className="page-link"
                                                        variant="link"
                                                        onClick={() => setCurrentPage(currentPage + 1)}
                                                        disabled={currentPage === totalPages}
                                                    >
                                                        Next
                                                    </AppButton>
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
                            Record Full Loan Repayment
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {/* Warning Notice */}
                        <Alert variant="warning" className="d-flex align-items-start mb-4">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2 mt-1" />
                            <div>
                                <h6 className="mb-1">Important: Full Payment Only</h6>
                                <p className="mb-0">
                                    You are about to record a <strong>full loan repayment</strong>. This will:
                                </p>
                                <ul className="mb-0 mt-2 ps-3">
                                    <li>Pay the entire remaining balance of the selected loan</li>
                                    <li>Immediately close the loan account</li>
                                    <li>Cannot be edited or deleted once saved</li>
                                </ul>
                            </div>
                        </Alert>

                        <Row>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Select Loan to Pay Off <span className="text-danger">*</span></Form.Label>
                                    <SearchableLoanDropdown
                                        loans={loans}
                                        value={formData.loan}
                                        onChange={handleInputChange}
                                        onLoanSelect={handleLoanSelect}
                                        placeholder="Select a loan with remaining balance"
                                        isInvalid={!!formErrors.loan}
                                        name="loan"
                                    />
                                    {formErrors.loan && (
                                        <div className="invalid-feedback d-block">
                                            {formErrors.loan}
                                        </div>
                                    )}
                                    {loans.length === 0 && (
                                        <Form.Text className="text-muted">
                                            No loans with remaining balance found. All loans may already be fully paid.
                                        </Form.Text>
                                    )}
                                </Form.Group>
                            </Col>
                        </Row>

                        {/* Show loan information when selected */}
                        {formData.loan && (() => {
                            const selectedLoan = loans.find(l => l.id.toString() === formData.loan.toString());
                            return selectedLoan ? (
                                <Row className="mb-3">
                                    <Col md={12}>
                                        <Alert variant="success" className="d-flex align-items-center">
                                            <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                                            <div>
                                                <strong>Selected Loan Details:</strong>
                                                <span className="ms-2">Original Amount: ৳{formatCurrency(selectedLoan.loan_amount)}</span>
                                                <span className="ms-3">Already Paid: ৳{formatCurrency(selectedLoan.total_paid)}</span>
                                                <span className="ms-3 text-success fw-bold">Will Pay: ৳{formatCurrency(selectedLoan.remaining_balance)}</span>
                                            </div>
                                        </Alert>
                                    </Col>
                                </Row>
                            ) : null;
                        })()}

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Pay Period <span className="text-danger">*</span></Form.Label>
                                    <SearchablePayPeriodDropdown
                                        payPeriods={payPeriods}
                                        value={formData.pay_period}
                                        onChange={handleInputChange}
                                        placeholder="Select Pay Period"
                                        isInvalid={!!formErrors.pay_period}
                                        name="pay_period"
                                    />
                                    {formErrors.pay_period && (
                                        <div className="invalid-feedback d-block">
                                            {formErrors.pay_period}
                                        </div>
                                    )}
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Repayment Date <span className="text-danger">*</span></Form.Label>
                                    <UniversalDatePicker
                                        type="date"
                                        name="repayment_date"
                                        value={formData.repayment_date}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.repayment_date}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.repayment_date}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Original Loan Amount <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="principal_amount"
                                        value={formData.principal_amount}
                                        readOnly
                                        placeholder="Select a loan first"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.principal_amount}
                                        className="bg-light"
                                    />
                                    <Form.Text className="text-muted">
                                        This is the original loan amount.
                                    </Form.Text>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.principal_amount}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Amount to Pay (Final Payment) <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="amount_paid"
                                        value={formData.amount_paid}
                                        readOnly
                                        placeholder="Select a loan first"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.amount_paid}
                                        className="bg-light"
                                    />
                                    <Form.Text className="text-success fw-medium">
                                        This will pay off the remaining balance and close the loan.
                                    </Form.Text>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.amount_paid}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Remarks</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={3}
                                        name="remarks"
                                        value={formData.remarks}
                                        onChange={handleInputChange}
                                        placeholder="Enter any additional notes (optional)"
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowCreateModal(false)} disabled={submitLoading}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="success"
                            onClick={handleCreateSubmit}
                            disabled={submitLoading || !formData.loan}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Recording Final Payment...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Record Final Payment & Close Loan
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* View Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Repayment Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedRepayment && (
                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Employee</label>
                                        <div className="fw-medium">
                                            {selectedRepayment.employee_full_name || '—'}
                                        </div>
                                        <small className="text-muted">
                                            {selectedRepayment.employee_id}
                                            {selectedRepayment.employee_designation
                                                ? ` · ${selectedRepayment.employee_designation}` : ''}
                                        </small>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Loan Type</label>
                                        <div className="fw-medium">{selectedRepayment.loan_type_name}</div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Pay Period</label>
                                        <div className="fw-medium">{getPayPeriodName(selectedRepayment.pay_period)}</div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Repayment Date</label>
                                        <div className="fw-medium">{formatDate(selectedRepayment.repayment_date)}</div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Amount Paid (Final Payment)</label>
                                        <div className="fw-medium text-success">৳{formatCurrency(selectedRepayment.amount_paid)}</div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Original Loan Amount</label>
                                        <div className="fw-medium">৳{formatCurrency(selectedRepayment.principal_amount)}</div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Loan Status</label>
                                        <div>
                                            <Badge bg="success" className="fs-12">
                                                <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                                Fully Paid & Closed
                                            </Badge>
                                        </div>
                                    </div>
                                </Col>
                                {selectedRepayment.remarks && (
                                    <Col md={12}>
                                        <div className="mb-3">
                                            <label className="form-label text-muted">Remarks</label>
                                            <div>{selectedRepayment.remarks}</div>
                                        </div>
                                    </Col>
                                )}
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Created At</label>
                                        <div>{new Date(selectedRepayment.created_at).toLocaleString()}</div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Updated At</label>
                                        <div>{new Date(selectedRepayment.updated_at).toLocaleString()}</div>
                                    </div>
                                </Col>
                            </Row>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowViewModal(false)}>
                            Close
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                <style jsx>{`
                    .hover-shadow:hover {
                        box-shadow: 0 4px 12px rgba(0,0,0,0.1);
                        transform: translateY(-1px);
                        transition: all 0.2s ease;
                    }

                    .table-hover tbody tr:hover {
                        background-color: rgba(0, 0, 0, 0.02);
                    }

                    .avatar-sm {
                        width: 32px;
                        height: 32px;
                        font-size: 0.875rem;
                        display: flex !important;
                        align-items: center;
                        justify-content: center;
                    }

                    .fs-12 {
                        font-size: 0.75rem;
                    }

                    .fs-15 {
                        font-size: 0.9375rem;
                    }

                    .fs-18 {
                        font-size: 1.125rem;
                    }

                    .fs-24 {
                        font-size: 1.5rem;
                    }

                    .fs-48 {
                        font-size: 3rem;
                    }
                    
                    .avatar-xs {
                        width: 24px;
                        height: 24px;
                        font-size: 0.75rem;
                        display: flex !important;
                        align-items: center;
                        justify-content: center;
                    }

                    .dropdown-menu.show {
                        border: 1px solid #dee2e6;
                        border-radius: 0.375rem;
                    }

                    .dropdown-item:hover {
                        background-color: #f8f9fa;
                    }

                    .dropdown-item:active {
                        background-color: #e9ecef;
                    }
                `}</style>
            </>
        </PageAccessGuard>
    );
};

export default LoanRepaymentPage;