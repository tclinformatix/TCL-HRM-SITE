'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Spinner, Dropdown } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';

const LoanRepaymentPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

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

    // Modal states
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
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

    // ✅ PERMISSIONS
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('loan-repayments', [
        'view', 'create', 'update', 'delete'
    ]);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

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
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-loans/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setLoans(data.filter(loan => loan.status === 'ACTIVE'));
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
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan-repayments/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(repaymentData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create repayment');
        }

        return response.json();
    };

    const updateRepayment = async (id, repaymentData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan-repayments/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(repaymentData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update repayment');
        }

        return response.json();
    };

    const deleteRepayment = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan-repayments/${id}/delete/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete repayment');
        }
    };

    // ==================== HELPER FUNCTIONS ====================

    const resetForm = () => {
        setFormData({
            loan: '',
            pay_period: '',
            repayment_date: '',
            amount_paid: '',
            principal_amount: '',
            interest_amount: '',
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
        if (!formData.repayment_date) {
            errors.repayment_date = 'Repayment date is required';
        }
        if (!formData.amount_paid || formData.amount_paid <= 0) {
            errors.amount_paid = 'Amount paid must be greater than zero';
        }
        if (!formData.principal_amount || formData.principal_amount < 0) {
            errors.principal_amount = 'Principal amount cannot be negative';
        }
        if (!formData.interest_amount || formData.interest_amount < 0) {
            errors.interest_amount = 'Interest amount cannot be negative';
        }

        // Validate that principal + interest = amount paid
        const totalAmount = parseFloat(formData.principal_amount || 0) + parseFloat(formData.interest_amount || 0);
        const amountPaid = parseFloat(formData.amount_paid || 0);
        if (Math.abs(totalAmount - amountPaid) > 0.01) {
            errors.amount_paid = 'Principal amount + Interest amount must equal Amount paid';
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

    const handleEditClick = async (repayment) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update repayments', 'warning');
            return;
        }

        setSelectedRepayment(repayment);
        setFormData({
            loan: repayment.loan,
            pay_period: repayment.pay_period || '',
            repayment_date: repayment.repayment_date,
            amount_paid: repayment.amount_paid,
            principal_amount: repayment.principal_amount,
            interest_amount: repayment.interest_amount,
            remarks: repayment.remarks || ''
        });
        setFormErrors({});
        setShowEditModal(true);
    };

    const handleViewClick = (repayment) => {
        setSelectedRepayment(repayment);
        setShowViewModal(true);
    };

    const handleDeleteClick = (repayment) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete repayments', 'warning');
            return;
        }
        setSelectedRepayment(repayment);
        setShowDeleteModal(true);
    };

    // Form handlers
    const handleInputChange = (e) => {
        const { name, value } = e.target;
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
            showAlert('Repayment created successfully!', 'success');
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
            await updateRepayment(selectedRepayment.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchRepayments();
            showAlert('Repayment updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        setSubmitLoading(true);
        try {
            await deleteRepayment(selectedRepayment.id);
            setShowDeleteModal(false);
            await fetchRepayments();
            showAlert('Repayment deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedRepayment(null);
        }
    };

    // ==================== COMPUTED VALUES ====================

    const filteredRepayments = useMemo(() => {
        return repayments.filter(repayment => {
            const matchesSearch = searchTerm === '' ||
                repayment.employee_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                repayment.loan_type_name?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesLoan = loanFilter === '' || repayment.loan.toString() === loanFilter;

            const matchesDateFrom = !dateFromFilter || new Date(repayment.repayment_date) >= new Date(dateFromFilter);
            const matchesDateTo = !dateToFilter || new Date(repayment.repayment_date) <= new Date(dateToFilter);

            return matchesSearch && matchesLoan && matchesDateFrom && matchesDateTo;
        });
    }, [repayments, searchTerm, loanFilter, dateFromFilter, dateToFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredRepayments.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentRepayments = filteredRepayments.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, loanFilter, dateFromFilter, dateToFilter]);

    const clearFilters = () => {
        setSearchTerm('');
        setLoanFilter('');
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
                <PageTitle subName="Loan Management" title="Loan Repayment Management" />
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
                <PageTitle subName="Loan Management" title="Loan Repayment Management" />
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
                <PageTitle subName="Loan Management" title="Loan Repayment Management" />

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
                                <IconifyIcon icon="solar:dollar-minimalistic-broken" className="text-primary fs-24 mb-2" />
                                <h4 className="mb-1 text-primary">{repayments.length}</h4>
                                <p className="text-muted mb-0 fs-12">Total Repayments</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-success bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:banknote-2-broken" className="text-success fs-24 mb-2" />
                                <h4 className="mb-1 text-success">৳{formatCurrency(totalAmount)}</h4>
                                <p className="text-muted mb-0 fs-12">Total Amount</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-warning bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:card-broken" className="text-warning fs-24 mb-2" />
                                <h4 className="mb-1 text-warning">৳{formatCurrency(totalPrincipal)}</h4>
                                <p className="text-muted mb-0 fs-12">Total Principal</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-info bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:graph-up-broken" className="text-info fs-24 mb-2" />
                                <h4 className="mb-1 text-info">৳{formatCurrency(totalInterest)}</h4>
                                <p className="text-muted mb-0 fs-12">Total Interest</p>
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
                                            <Button variant="primary" size="sm" onClick={handleCreateClick}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Record Repayment
                                            </Button>
                                        )}
                                    </div>
                                </div>

                                {/* Search and Filters */}
                                <Row className="g-3">
                                    <Col md={3}>
                                        <Form.Label>&nbsp;</Form.Label>
                                        <InputGroup>
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-broken" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search repayments..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Label>Loan</Form.Label>
                                        <Form.Select
                                            value={loanFilter}
                                            onChange={(e) => setLoanFilter(e.target.value)}
                                        >
                                            <option value="">All Loans</option>
                                            {loans.map(loan => (
                                                <option key={loan.id} value={loan.id}>
                                                    {loan.employee_name} - {loan.loan_type_name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Label>Date From</Form.Label>
                                        <Form.Control
                                            type="date"
                                            placeholder="Date From"
                                            value={dateFromFilter}
                                            onChange={(e) => setDateFromFilter(e.target.value)}
                                        />
                                    </Col>
                                    <Col md={2}>
                                        <Form.Label>Date To</Form.Label>
                                        <Form.Control
                                            type="date"
                                            placeholder="Date To"
                                            value={dateToFilter}
                                            onChange={(e) => setDateToFilter(e.target.value)}
                                        />
                                    </Col>
                                    <Col md={3}>
                                        <Form.Label>&nbsp;</Form.Label>
                                        <Button
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                            disabled={!searchTerm && !loanFilter && !dateFromFilter && !dateToFilter}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear Filters
                                        </Button>
                                    </Col>
                                </Row>

                                {/* Filter Summary */}
                                {(searchTerm || loanFilter || dateFromFilter || dateToFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredRepayments.length} of {repayments.length} repayments
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {loanFilter && <span className="ms-1">• Loan: {loans.find(l => l.id.toString() === loanFilter)?.employee_name}</span>}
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
                                                : "Get started by recording your first repayment"
                                            }
                                        </p>
                                        {filteredRepayments.length === 0 && repayments.length > 0 ? (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        ) : (
                                            <>
                                                {uiPermissions.canCreate && (
                                                    <Button variant="primary" onClick={handleCreateClick}>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Record Repayment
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
                                                    <th>Employee & Loan</th>
                                                    <th>Repayment Date</th>
                                                    <th>Amount Paid</th>
                                                    <th>Principal</th>
                                                    <th>Interest</th>
                                                    <th style={{ width: '200px' }}>Actions</th>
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
                                                                <div>
                                                                    <span className="text-dark fw-medium fs-15">
                                                                        {repayment.employee_id}
                                                                    </span>
                                                                    <small className="text-muted d-block">
                                                                        {repayment.loan_type_name}
                                                                    </small>
                                                                </div>
                                                            </div>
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
                                                            <div className="fw-medium text-warning">
                                                                ৳{formatCurrency(repayment.interest_amount)}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1 flex-wrap align-items-center">
                                                                <Button
                                                                    variant="outline-primary"
                                                                    size="sm"
                                                                    onClick={() => handleViewClick(repayment)}
                                                                    className="d-flex align-items-center"
                                                                    title="View repayment details"
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                                                    <span className="d-none d-xl-inline">View</span>
                                                                </Button>

                                                                <Dropdown>
                                                                    <Dropdown.Toggle
                                                                        variant="outline-secondary"
                                                                        size="sm"
                                                                        className="d-flex align-items-center"
                                                                    >
                                                                        <IconifyIcon icon="solar:menu-dots-broken" className="me-1" />
                                                                        <span className="d-none d-xl-inline">More</span>
                                                                    </Dropdown.Toggle>

                                                                    <Dropdown.Menu align="end">
                                                                        {uiPermissions.canUpdate && (
                                                                            <>
                                                                                <Dropdown.Item onClick={() => handleEditClick(repayment)}>
                                                                                    <IconifyIcon icon="solar:pen-2-broken" className="me-2 text-primary" />
                                                                                    Edit Repayment
                                                                                </Dropdown.Item>
                                                                                <Dropdown.Divider />
                                                                            </>
                                                                        )}
                                                                        {uiPermissions.canDelete && (
                                                                            <Dropdown.Item
                                                                                onClick={() => handleDeleteClick(repayment)}
                                                                                className="text-danger"
                                                                            >
                                                                                <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-2" />
                                                                                Delete Repayment
                                                                            </Dropdown.Item>
                                                                        )}
                                                                    </Dropdown.Menu>
                                                                </Dropdown>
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredRepayments.length)} of {filteredRepayments.length} repayments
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

                {/* Create Modal */}
                <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Record Loan Repayment
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Loan <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="loan"
                                        value={formData.loan}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.loan}
                                    >
                                        <option value="">Select Loan</option>
                                        {loans.map(loan => (
                                            <option key={loan.id} value={loan.id}>
                                                {loan.employee_name} - {loan.loan_type_name} (৳{formatCurrency(loan.remaining_balance)} remaining)
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.loan}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Pay Period</Form.Label>
                                    <Form.Select
                                        name="pay_period"
                                        value={formData.pay_period}
                                        onChange={handleInputChange}
                                    >
                                        <option value="">Select Pay Period</option>
                                        {payPeriods.map(period => (
                                            <option key={period.id} value={period.id}>
                                                {period.period_name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Repayment Date <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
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
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Amount Paid <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="amount_paid"
                                        value={formData.amount_paid}
                                        onChange={handleInputChange}
                                        placeholder="Enter amount paid"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.amount_paid}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.amount_paid}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Principal Amount <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="principal_amount"
                                        value={formData.principal_amount}
                                        onChange={handleInputChange}
                                        placeholder="Enter principal amount"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.principal_amount}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.principal_amount}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Interest Amount <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="interest_amount"
                                        value={formData.interest_amount}
                                        onChange={handleInputChange}
                                        placeholder="Enter interest amount"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.interest_amount}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.interest_amount}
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
                                        placeholder="Enter remarks (optional)"
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowCreateModal(false)} disabled={submitLoading}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleCreateSubmit}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Recording...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Record Repayment
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Edit Modal - Similar structure to Create Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Loan Repayment
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Loan <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="loan"
                                        value={formData.loan}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.loan}
                                        disabled
                                    >
                                        <option value="">Select Loan</option>
                                        {loans.map(loan => (
                                            <option key={loan.id} value={loan.id}>
                                                {loan.employee_name} - {loan.loan_type_name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.loan}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Pay Period</Form.Label>
                                    <Form.Select
                                        name="pay_period"
                                        value={formData.pay_period}
                                        onChange={handleInputChange}
                                    >
                                        <option value="">Select Pay Period</option>
                                        {payPeriods.map(period => (
                                            <option key={period.id} value={period.id}>
                                                {period.period_name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Repayment Date <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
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
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Amount Paid <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="amount_paid"
                                        value={formData.amount_paid}
                                        onChange={handleInputChange}
                                        placeholder="Enter amount paid"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.amount_paid}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.amount_paid}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Principal Amount <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="principal_amount"
                                        value={formData.principal_amount}
                                        onChange={handleInputChange}
                                        placeholder="Enter principal amount"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.principal_amount}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.principal_amount}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Interest Amount <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="interest_amount"
                                        value={formData.interest_amount}
                                        onChange={handleInputChange}
                                        placeholder="Enter interest amount"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.interest_amount}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.interest_amount}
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
                                        placeholder="Enter remarks (optional)"
                                    />
                                </Form.Group>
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
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Update Repayment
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
                            Repayment Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedRepayment && (
                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Employee ID</label>
                                        <div className="fw-medium">{selectedRepayment.employee_id}</div>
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
                                        <label className="form-label text-muted">Repayment Date</label>
                                        <div className="fw-medium">{formatDate(selectedRepayment.repayment_date)}</div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Amount Paid</label>
                                        <div className="fw-medium text-success">৳{formatCurrency(selectedRepayment.amount_paid)}</div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Principal Amount</label>
                                        <div className="fw-medium">৳{formatCurrency(selectedRepayment.principal_amount)}</div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Interest Amount</label>
                                        <div className="fw-medium text-warning">৳{formatCurrency(selectedRepayment.interest_amount)}</div>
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
                        <Button variant="secondary" onClick={() => setShowViewModal(false)}>
                            Close
                        </Button>
                        {uiPermissions.canUpdate && selectedRepayment && (
                            <Button variant="primary" onClick={() => {
                                setShowViewModal(false);
                                handleEditClick(selectedRepayment);
                            }}>
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Repayment
                            </Button>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Delete Modal */}
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-2" />
                            Delete Repayment
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedRepayment && (
                            <div>
                                <div className="text-center mb-4">
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="fs-48 text-danger mb-3" />
                                    <h5>Are you sure you want to delete this repayment?</h5>
                                    <p className="text-muted">
                                        This action cannot be undone. The repayment of &quot;<strong>৳{formatCurrency(selectedRepayment.amount_paid)}</strong>&quot; will be permanently deleted.
                                    </p>
                                </div>

                                <Alert variant="warning" className="d-flex align-items-center">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    <div>
                                        <strong>Warning:</strong> Deleting this repayment will affect the loan balance and may impact payroll calculations.
                                    </div>
                                </Alert>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowDeleteModal(false)} disabled={submitLoading}>
                            Cancel
                        </Button>
                        <Button
                            variant="danger"
                            onClick={handleDeleteConfirm}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-1" />
                                    Delete Repayment
                                </>
                            )}
                        </Button>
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
                `}</style>
            </>
        </PageAccessGuard>
    );
};

export default LoanRepaymentPage;