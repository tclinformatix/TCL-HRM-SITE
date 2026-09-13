'use client';

import PageTitle from '@/components/ui/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Spinner, Dropdown } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/utils/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import { secureTokenManager } from '@/utils/secureTokenManager';

const LoanTypePage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // States
    const [loanTypes, setLoanTypes] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [companyFilter, setCompanyFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [repaymentTypeFilter, setRepaymentTypeFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal states
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);

    // Form states
    const [selectedLoanType, setSelectedLoanType] = useState(null);
    const [formData, setFormData] = useState({
        company: '',
        loan_name: '',
        loan_code: '',
        max_loan_calculation_type: 'FIXED', // Add this
        max_loan_amount: '',
        max_loan_percentage: '', // Add this
        interest_rate: '',
        interest_method: 'FLAT',
        max_repayment_period_months: '',
        repayment_type: 'MONTHLY',
        is_active: true,
        allow_multiple: false,
        description: ''
    });

    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Constants for choices
    // Only consulted when the company has interest enabled in Loan Settings;
    // FLAT with a 0% rate reproduces the pre-interest behaviour exactly, which
    // is why it is the default.
    const INTEREST_METHOD_CHOICES = [
        { value: 'FLAT', label: 'Flat Rate' },
        { value: 'REDUCING_BALANCE', label: 'Reducing Balance' }
    ];

    const REPAYMENT_TYPE_CHOICES = [
        { value: 'MONTHLY', label: 'Monthly Installments' },
        { value: 'QUARTERLY', label: 'Quarterly Installments' },
        { value: 'LUMP_SUM', label: 'Lump Sum' },
        { value: 'DEDUCTION', label: 'Salary Deduction' }
    ];

    const MAX_LOAN_CALCULATION_CHOICES = [
        { value: 'FIXED', label: 'Fixed Amount' },
        { value: 'PERCENTAGE', label: 'Percentage of Salary' }
    ];

    // ✅ PERMISSIONS
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('loan-types', [
        'view', 'create', 'update', 'delete', 'approve', 'analysis'
    ]);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canApprove: hasPermission('approve'),
        canAnalysis: hasPermission('analysis'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    // ==================== API FUNCTIONS ====================

    const fetchLoanTypes = useCallback(async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan-types/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setLoanTypes(data);
            } else {
                throw new Error('Failed to fetch loan types');
            }
        } catch (error) {
            // console.error('Error fetching loan types:', error);
            showAlert('Failed to fetch loan types', 'danger');
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchCompanies = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setCompanies(data || []);
            }
        } catch (error) {
            // console.error('Error fetching companies:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchLoanTypes();
            fetchCompanies();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchLoanTypes, fetchCompanies]);

    const createLoanType = async (loanTypeData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan-types/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(loanTypeData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create loan type');
        }

        return response.json();
    };

    const updateLoanType = async (id, loanTypeData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan-types/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(loanTypeData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update loan type');
        }

        return response.json();
    };

    const deleteLoanType = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan-types/${id}/delete/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete loan type');
        }
    };

    // ==================== HELPER FUNCTIONS ====================

    const resetForm = () => {
        setFormData({
            company: '',
            loan_name: '',
            loan_code: '',
            max_loan_calculation_type: 'FIXED', // Add this
            max_loan_amount: '',
            max_loan_percentage: '', // Add this
            interest_rate: '',
            interest_method: 'FLAT',
            max_repayment_period_months: '',
            repayment_type: 'MONTHLY',
            is_active: true,
            allow_multiple: false,
            description: ''
        });
        setFormErrors({});
        setSelectedLoanType(null);
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.company) {
            errors.company = 'Company is required';
        }
        if (!formData.loan_name.trim()) {
            errors.loan_name = 'Loan name is required';
        }
        if (!formData.loan_code.trim()) {
            errors.loan_code = 'Loan code is required';
        }

        // Updated validation logic for loan amount/percentage
        if (formData.max_loan_calculation_type === 'FIXED') {
            if (!formData.max_loan_amount || formData.max_loan_amount <= 0) {
                errors.max_loan_amount = 'Maximum loan amount must be greater than zero';
            }
        } else if (formData.max_loan_calculation_type === 'PERCENTAGE') {
            if (!formData.max_loan_percentage || formData.max_loan_percentage <= 0) {
                errors.max_loan_percentage = 'Maximum loan percentage must be greater than zero';
            }
        }

        if (!formData.interest_rate || formData.interest_rate < 0 || formData.interest_rate > 100) {
            errors.interest_rate = 'Interest rate must be between 0 and 100';
        }
        if (!formData.max_repayment_period_months || formData.max_repayment_period_months < 1) {
            errors.max_repayment_period_months = 'Repayment period must be at least 1 month';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // ==================== MODAL HANDLERS ====================

    const handleCreateClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create loan types', 'warning');
            return;
        }
        resetForm();
        setShowCreateModal(true);
    };

    const handleEditClick = async (loanType) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update loan types', 'warning');
            return;
        }

        setSelectedLoanType(loanType);
        setFormData({
            company: loanType.company,
            loan_name: loanType.loan_name,
            loan_code: loanType.loan_code,
            max_loan_calculation_type: loanType.max_loan_calculation_type || 'FIXED', // Add this
            max_loan_amount: loanType.max_loan_amount || '',
            max_loan_percentage: loanType.max_loan_percentage || '', // Add this
            interest_rate: loanType.interest_rate,
            interest_method: loanType.interest_method || 'FLAT',
            max_repayment_period_months: loanType.max_repayment_period_months,
            repayment_type: loanType.repayment_type,
            is_active: loanType.is_active,
            allow_multiple: loanType.allow_multiple || false,
            description: loanType.description || ''
        });
        setFormErrors({});
        setShowEditModal(true);
    };

    const handleViewClick = (loanType) => {
        setSelectedLoanType(loanType);
        setShowViewModal(true);
    };

    const handleDeleteClick = (loanType) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete loan types', 'warning');
            return;
        }
        setSelectedLoanType(loanType);
        setShowDeleteModal(true);
    };

    // Form handlers
    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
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
            await createLoanType(formData);
            setShowCreateModal(false);
            resetForm();
            await fetchLoanTypes();
            showAlert('Loan type created successfully!', 'success');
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
            await updateLoanType(selectedLoanType.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchLoanTypes();
            showAlert('Loan type updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        setSubmitLoading(true);
        try {
            await deleteLoanType(selectedLoanType.id);
            setShowDeleteModal(false);
            await fetchLoanTypes();
            showAlert('Loan type deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedLoanType(null);
        }
    };

    // ==================== COMPUTED VALUES ====================

    const filteredLoanTypes = useMemo(() => {
        return loanTypes.filter(loanType => {
            const matchesSearch = searchTerm === '' ||
                loanType.loan_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                loanType.loan_code?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCompany = companyFilter === '' || loanType.company.toString() === companyFilter;
            const matchesStatus = statusFilter === '' ||
                (statusFilter === 'active' && loanType.is_active) ||
                (statusFilter === 'inactive' && !loanType.is_active);
            const matchesRepaymentType = repaymentTypeFilter === '' || loanType.repayment_type === repaymentTypeFilter;

            return matchesSearch && matchesCompany && matchesStatus && matchesRepaymentType;
        });
    }, [loanTypes, searchTerm, companyFilter, statusFilter, repaymentTypeFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredLoanTypes.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentLoanTypes = filteredLoanTypes.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, companyFilter, statusFilter, repaymentTypeFilter]);

    const clearFilters = () => {
        setSearchTerm('');
        setCompanyFilter('');
        setStatusFilter('');
        setRepaymentTypeFilter('');
        setCurrentPage(1);
    };

    const getStatusBadge = (isActive) => {
        return isActive ?
            <Badge bg="success" className="fs-12">Active</Badge> :
            <Badge bg="secondary" className="fs-12">Inactive</Badge>;
    };

    const getAllowMultipleBadge = (allowMultiple) => {
        return allowMultiple ?
            <Badge bg="success" className="fs-12">Yes</Badge> :
            <Badge bg="secondary" className="fs-12">No</Badge>;
    };

    const getRepaymentTypeBadge = (repaymentType) => {
        const colors = {
            'MONTHLY': 'primary',
            'QUARTERLY': 'info',
            'LUMP_SUM': 'warning',
            'DEDUCTION': 'secondary'
        };
        const type = REPAYMENT_TYPE_CHOICES.find(c => c.value === repaymentType);
        return <Badge bg={colors[repaymentType]} className="fs-12">{type?.label}</Badge>;
    };

    const formatCurrency = (amount) => {
        if (!amount) return '0';
        return new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

    // Loading states
    if (permissionsLoading) {
        return (
            <>
                <PageTitle title="Loan Type Management" />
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
                <PageTitle title="Loan Type Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <Spinner animation="border" variant="primary" />
                                    <span className="ms-2">Loading loan types...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="loan-types" requiredAction="view">
            <>
                <PageTitle title="Loan Type Management" />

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
                                <IconifyIcon icon="solar:banknote-2-broken" className="text-primary fs-24 mb-2" />
                                <h4 className="mb-1 text-primary">{loanTypes.length}</h4>
                                <p className="text-muted mb-0 fs-12">Total Loan Types</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-success bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:check-circle-broken" className="text-success fs-24 mb-2" />
                                <h4 className="mb-1 text-success">{loanTypes.filter(lt => lt.is_active).length}</h4>
                                <p className="text-muted mb-0 fs-12">Active Types</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-warning bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:calendar-broken" className="text-warning fs-24 mb-2" />
                                <h4 className="mb-1 text-warning">{loanTypes.filter(lt => lt.repayment_type === 'MONTHLY').length}</h4>
                                <p className="text-muted mb-0 fs-12">Monthly Repayment</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-info bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:diagram-up-broken" className="text-info fs-24 mb-2" />
                                <h4 className="mb-1 text-info">
                                    {loanTypes.length > 0 ?
                                        (loanTypes.reduce((sum, lt) => sum + parseFloat(lt.interest_rate || 0), 0) / loanTypes.length).toFixed(1)
                                        : '0'
                                    }%
                                </h4>
                                <p className="text-muted mb-0 fs-12">Avg Interest Rate</p>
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
                                        Loan Types
                                    </CardTitle>
                                    <div className="d-flex gap-2">
                                        {uiPermissions.canCreate && (
                                            <AppButton variant="primary" size="sm" onClick={handleCreateClick}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Create Loan Type
                                            </AppButton>
                                        )}
                                    </div>
                                </div>

                                {/* Search and Filters */}
                                <Row className="g-3">
                                    <Col md={3}>
                                        <InputGroup>
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-broken" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search loan types..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={companyFilter}
                                            onChange={(e) => setCompanyFilter(e.target.value)}
                                        >
                                            <option value="">All Companies</option>
                                            {companies.map(company => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={repaymentTypeFilter}
                                            onChange={(e) => setRepaymentTypeFilter(e.target.value)}
                                        >
                                            <option value="">All Repayment Types</option>
                                            {REPAYMENT_TYPE_CHOICES.map(choice => (
                                                <option key={choice.value} value={choice.value}>
                                                    {choice.label}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={statusFilter}
                                            onChange={(e) => setStatusFilter(e.target.value)}
                                        >
                                            <option value="">All Status</option>
                                            <option value="active">Active</option>
                                            <option value="inactive">Inactive</option>
                                        </Form.Select>
                                    </Col>
                                    <Col md={3}>
                                        <AppButton
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                            disabled={!searchTerm && !companyFilter && !statusFilter && !repaymentTypeFilter}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear Filters
                                        </AppButton>
                                    </Col>
                                </Row>

                                {/* Filter Summary */}
                                {(searchTerm || companyFilter || statusFilter || repaymentTypeFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredLoanTypes.length} of {loanTypes.length} loan types
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {companyFilter && <span className="ms-1">• Company: {companies.find(c => c.id.toString() === companyFilter)?.name}</span>}
                                            {repaymentTypeFilter && <span className="ms-1">• Type: {REPAYMENT_TYPE_CHOICES.find(c => c.value === repaymentTypeFilter)?.label}</span>}
                                            {statusFilter && <span className="ms-1">• Status: {statusFilter}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentLoanTypes.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:banknote-2-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Loan Types Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredLoanTypes.length === 0 && loanTypes.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "Get started by creating your first loan type"
                                            }
                                        </p>
                                        {filteredLoanTypes.length === 0 && loanTypes.length > 0 ? (
                                            <AppButton variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </AppButton>
                                        ) : (
                                            <>
                                                {uiPermissions.canCreate && (
                                                    <AppButton variant="primary" onClick={handleCreateClick}>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Create Loan Type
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
                                                    <th>Loan Type</th>
                                                    <th>Company</th>
                                                    <th>Max Amount</th>
                                                    <th>Interest Rate</th>
                                                    <th>Repayment</th>
                                                    <th>Allow Multiple</th>
                                                    <th>Status</th>
                                                    <th style={{ width: '200px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentLoanTypes.map((loanType, idx) => (
                                                    <tr key={loanType.id}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon icon="solar:banknote-2-broken" className="text-primary fs-18" />
                                                                </div>
                                                                <div>
                                                                    <span className="text-dark fw-medium fs-15">
                                                                        {loanType.loan_name}
                                                                    </span>
                                                                    <small className="text-muted d-block">
                                                                        Code: {loanType.loan_code}
                                                                    </small>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <span className="fw-medium text-dark">
                                                                {companies.find(c => c.id === loanType.company)?.name || 'N/A'}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <div className="fw-medium text-dark">
                                                                {loanType.max_loan_calculation_type === 'PERCENTAGE' ? (
                                                                    `${loanType.max_loan_percentage}% of salary`
                                                                ) : (
                                                                    `৳${formatCurrency(loanType.max_loan_amount)}`
                                                                )}
                                                            </div>
                                                            <small className="text-muted d-block">
                                                                {loanType.max_loan_calculation_type === 'PERCENTAGE' ? 'Percentage Based' : 'Fixed Amount'}
                                                            </small>
                                                        </td>
                                                        <td>
                                                            <div className="fw-medium text-dark">
                                                                {loanType.interest_rate}% per year
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div>
                                                                {getRepaymentTypeBadge(loanType.repayment_type)}
                                                                <small className="text-muted d-block">
                                                                    Max: {loanType.max_repayment_period_months} months
                                                                </small>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            {getAllowMultipleBadge(loanType.allow_multiple)}
                                                        </td>
                                                        <td>
                                                            {getStatusBadge(loanType.is_active)}
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1 flex-wrap align-items-center">
                                                                <AppButton
                                                                    variant="soft-primary"
                                                                    onClick={() => handleViewClick(loanType)}
                                                                    className="d-flex align-items-center"
                                                                    title="View loan type details"
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" />
                                                                </AppButton>
                                                                {uiPermissions.canUpdate && (
                                                                    <>
                                                                        <AppButton
                                                                            variant="soft-success"
                                                                            onClick={() => handleEditClick(loanType)}
                                                                            className="d-flex align-items-center"
                                                                            title="Edit Loan Type"
                                                                        >
                                                                            <IconifyIcon icon="solar:pen-2-broken" />
                                                                        </AppButton>
                                                                    </>
                                                                )}
                                                                {uiPermissions.canDelete && (

                                                                    <AppButton
                                                                        variant="soft-danger"
                                                                        onClick={() => handleDeleteClick(loanType)}
                                                                        className="d-flex align-items-center"
                                                                        title="Delete Loan Type"
                                                                    >
                                                                        <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" />
                                                                    </AppButton>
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredLoanTypes.length)} of {filteredLoanTypes.length} loan types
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
                            Create Loan Type
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="company"
                                        value={formData.company}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.company}
                                    >
                                        <option value="">Select Company</option>
                                        {companies.map(company => (
                                            <option key={company.id} value={company.id}>
                                                {company.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.company}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Loan Name <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="loan_name"
                                        value={formData.loan_name}
                                        onChange={handleInputChange}
                                        placeholder="Enter loan name"
                                        isInvalid={!!formErrors.loan_name}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.loan_name}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Loan Code <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="loan_code"
                                        value={formData.loan_code}
                                        onChange={handleInputChange}
                                        placeholder="Enter loan code"
                                        isInvalid={!!formErrors.loan_code}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.loan_code}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Calculation Type <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="max_loan_calculation_type"
                                        value={formData.max_loan_calculation_type}
                                        onChange={handleInputChange}
                                    >
                                        <option value="FIXED">Fixed Amount</option>
                                        <option value="PERCENTAGE">Percentage of Salary</option>
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                {formData.max_loan_calculation_type === 'FIXED' ? (
                                    <Form.Group className="mb-3">
                                        <Form.Label>Maximum Loan Amount <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="max_loan_amount"
                                            value={formData.max_loan_amount}
                                            onChange={handleInputChange}
                                            placeholder="Enter maximum loan amount"
                                            step="0.01"
                                            min="0"
                                            isInvalid={!!formErrors.max_loan_amount}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.max_loan_amount}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                ) : (
                                    <Form.Group className="mb-3">
                                        <Form.Label>Maximum Loan Percentage <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="max_loan_percentage"
                                            value={formData.max_loan_percentage}
                                            onChange={handleInputChange}
                                            placeholder="Enter percentage (e.g., 200 for 200%)"
                                            step="0.01"
                                            min="0"
                                            isInvalid={!!formErrors.max_loan_percentage}
                                        />
                                        <Form.Text className="text-muted">
                                            Percentage of employee salary (e.g., 200 for 200%)
                                        </Form.Text>
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.max_loan_percentage}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                )}
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Interest Rate (%) <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="interest_rate"
                                        value={formData.interest_rate}
                                        onChange={handleInputChange}
                                        placeholder="Enter interest rate"
                                        step="0.01"
                                        min="0"
                                        max="100"
                                        isInvalid={!!formErrors.interest_rate}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.interest_rate}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Interest Method</Form.Label>
                                    <Form.Select
                                        name="interest_method"
                                        value={formData.interest_method}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.interest_method}
                                    >
                                        {INTEREST_METHOD_CHOICES.map((choice) => (
                                            <option key={choice.value} value={choice.value}>
                                                {choice.label}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Text className="text-muted fs-12">
                                        Only used once interest is enabled for the company in Loan
                                        Settings. Flat charges interest on the original principal for
                                        the whole term; reducing balance charges it on what is still
                                        owed, so it falls as the loan is repaid.
                                    </Form.Text>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.interest_method}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Max Repayment Period (Months) <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="max_repayment_period_months"
                                        value={formData.max_repayment_period_months}
                                        onChange={handleInputChange}
                                        placeholder="Enter max repayment period"
                                        min="1"
                                        isInvalid={!!formErrors.max_repayment_period_months}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.max_repayment_period_months}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Repayment Type</Form.Label>
                                    <Form.Select
                                        name="repayment_type"
                                        value={formData.repayment_type}
                                        onChange={handleInputChange}
                                    >
                                        {REPAYMENT_TYPE_CHOICES.map(choice => (
                                            <option key={choice.value} value={choice.value}>
                                                {choice.label}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={3}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Status</Form.Label>
                                    <Form.Check
                                        type="switch"
                                        id="create-is-active"
                                        name="is_active"
                                        checked={formData.is_active}
                                        onChange={handleInputChange}
                                        label="Active"
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={3}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Allow Multiple</Form.Label>
                                    <Form.Check
                                        type="switch"
                                        id="create-allow-multiple"
                                        name="allow_multiple"
                                        checked={formData.allow_multiple}
                                        onChange={handleInputChange}
                                        label="Yes"
                                    />
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Description</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={3}
                                        name="description"
                                        value={formData.description}
                                        onChange={handleInputChange}
                                        placeholder="Enter description (optional)"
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
                            variant="primary"
                            onClick={handleCreateSubmit}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Creating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Create Loan Type
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Edit Modal - Similar structure to Create Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Loan Type
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="company"
                                        value={formData.company}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.company}
                                    >
                                        <option value="">Select Company</option>
                                        {companies.map(company => (
                                            <option key={company.id} value={company.id}>
                                                {company.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.company}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Loan Name <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="loan_name"
                                        value={formData.loan_name}
                                        onChange={handleInputChange}
                                        placeholder="Enter loan name"
                                        isInvalid={!!formErrors.loan_name}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.loan_name}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Loan Code <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="loan_code"
                                        value={formData.loan_code}
                                        onChange={handleInputChange}
                                        placeholder="Enter loan code"
                                        isInvalid={!!formErrors.loan_code}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.loan_code}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Calculation Type <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="max_loan_calculation_type"
                                        value={formData.max_loan_calculation_type}
                                        onChange={handleInputChange}
                                    >
                                        <option value="FIXED">Fixed Amount</option>
                                        <option value="PERCENTAGE">Percentage of Salary</option>
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                {formData.max_loan_calculation_type === 'FIXED' ? (
                                    <Form.Group className="mb-3">
                                        <Form.Label>Maximum Loan Amount <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="max_loan_amount"
                                            value={formData.max_loan_amount}
                                            onChange={handleInputChange}
                                            placeholder="Enter maximum loan amount"
                                            step="0.01"
                                            min="0"
                                            isInvalid={!!formErrors.max_loan_amount}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.max_loan_amount}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                ) : (
                                    <Form.Group className="mb-3">
                                        <Form.Label>Maximum Loan Percentage <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="max_loan_percentage"
                                            value={formData.max_loan_percentage}
                                            onChange={handleInputChange}
                                            placeholder="Enter percentage (e.g., 200 for 200%)"
                                            step="0.01"
                                            min="0"
                                            isInvalid={!!formErrors.max_loan_percentage}
                                        />
                                        <Form.Text className="text-muted">
                                            Percentage of employee salary (e.g., 200 for 200%)
                                        </Form.Text>
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.max_loan_percentage}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                )}
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Interest Rate (%) <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="interest_rate"
                                        value={formData.interest_rate}
                                        onChange={handleInputChange}
                                        placeholder="Enter interest rate"
                                        step="0.01"
                                        min="0"
                                        max="100"
                                        isInvalid={!!formErrors.interest_rate}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.interest_rate}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Interest Method</Form.Label>
                                    <Form.Select
                                        name="interest_method"
                                        value={formData.interest_method}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.interest_method}
                                    >
                                        {INTEREST_METHOD_CHOICES.map((choice) => (
                                            <option key={choice.value} value={choice.value}>
                                                {choice.label}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Text className="text-muted fs-12">
                                        Only used once interest is enabled for the company in Loan
                                        Settings. Flat charges interest on the original principal for
                                        the whole term; reducing balance charges it on what is still
                                        owed, so it falls as the loan is repaid.
                                    </Form.Text>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.interest_method}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Max Repayment Period (Months) <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="max_repayment_period_months"
                                        value={formData.max_repayment_period_months}
                                        onChange={handleInputChange}
                                        placeholder="Enter max repayment period"
                                        min="1"
                                        isInvalid={!!formErrors.max_repayment_period_months}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.max_repayment_period_months}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Repayment Type</Form.Label>
                                    <Form.Select
                                        name="repayment_type"
                                        value={formData.repayment_type}
                                        onChange={handleInputChange}
                                    >
                                        {REPAYMENT_TYPE_CHOICES.map(choice => (
                                            <option key={choice.value} value={choice.value}>
                                                {choice.label}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={3}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Status</Form.Label>
                                    <Form.Check
                                        type="switch"
                                        id="edit-is-active"
                                        name="is_active"
                                        checked={formData.is_active}
                                        onChange={handleInputChange}
                                        label="Active"
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={3}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Allow Multiple</Form.Label>
                                    <Form.Check
                                        type="switch"
                                        id="edit-allow-multiple"
                                        name="allow_multiple"
                                        checked={formData.allow_multiple}
                                        onChange={handleInputChange}
                                        label="Yes"
                                    />
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Description</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={3}
                                        name="description"
                                        value={formData.description}
                                        onChange={handleInputChange}
                                        placeholder="Enter description (optional)"
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowEditModal(false)} disabled={submitLoading}>
                            Cancel
                        </AppButton>
                        <AppButton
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
                                    Update Loan Type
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
                            Loan Type Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedLoanType && (
                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Company</label>
                                        <div className="fw-medium">
                                            {companies.find(c => c.id === selectedLoanType.company)?.name || 'N/A'}
                                        </div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Loan Name</label>
                                        <div className="fw-medium">{selectedLoanType.loan_name}</div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Loan Code</label>
                                        <div className="fw-medium">{selectedLoanType.loan_code}</div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Calculation Type</label>
                                        <div className="fw-medium">
                                            {selectedLoanType.max_loan_calculation_type === 'FIXED' ? 'Fixed Amount' : 'Percentage of Salary'}
                                        </div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">
                                            {selectedLoanType.max_loan_calculation_type === 'FIXED' ? 'Maximum Loan Amount' : 'Maximum Loan Percentage'}
                                        </label>
                                        <div className="fw-medium">
                                            {selectedLoanType.max_loan_calculation_type === 'FIXED' ?
                                                `৳${formatCurrency(selectedLoanType.max_loan_amount)}` :
                                                `${selectedLoanType.max_loan_percentage}% of salary`
                                            }
                                        </div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Interest Rate</label>
                                        <div className="fw-medium">{selectedLoanType.interest_rate}% per year</div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Interest Method</label>
                                        <div className="fw-medium">
                                            {selectedLoanType.interest_method_display
                                                || INTEREST_METHOD_CHOICES.find((c) => c.value === selectedLoanType.interest_method)?.label
                                                || 'Flat Rate'}
                                        </div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Max Repayment Period</label>
                                        <div className="fw-medium">{selectedLoanType.max_repayment_period_months} months</div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Repayment Type</label>
                                        <div>{getRepaymentTypeBadge(selectedLoanType.repayment_type)}</div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Allow Multiple</label>
                                        <div>{getAllowMultipleBadge(selectedLoanType.allow_multiple)}</div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Status</label>
                                        <div>{getStatusBadge(selectedLoanType.is_active)}</div>
                                    </div>
                                </Col>
                                {selectedLoanType.description && (
                                    <Col md={12}>
                                        <div className="mb-3">
                                            <label className="form-label text-muted">Description</label>
                                            <div>{selectedLoanType.description}</div>
                                        </div>
                                    </Col>
                                )}
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Created At</label>
                                        <div>{new Date(selectedLoanType.created_at).toLocaleString()}</div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Updated At</label>
                                        <div>{new Date(selectedLoanType.updated_at).toLocaleString()}</div>
                                    </div>
                                </Col>
                            </Row>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowViewModal(false)}>
                            Close
                        </AppButton>
                        {uiPermissions.canUpdate && selectedLoanType && (
                            <AppButton variant="primary" onClick={() => {
                                setShowViewModal(false);
                                handleEditClick(selectedLoanType);
                            }}>
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Loan Type
                            </AppButton>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Delete Modal */}
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-2" />
                            Delete Loan Type
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedLoanType && (
                            <div>
                                <div className="text-center mb-4">
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="fs-48 text-danger mb-3" />
                                    <h5>Are you sure you want to delete this loan type?</h5>
                                    <p className="text-muted">
                                        This action cannot be undone. The loan type &quot;<strong>{selectedLoanType.loan_name}</strong>&quot; will be permanently deleted.
                                    </p>
                                </div>

                                <Alert variant="warning" className="d-flex align-items-center">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    <div>
                                        <strong>Warning:</strong> This loan type cannot be deleted if it has been used in any active loans.
                                    </div>
                                </Alert>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowDeleteModal(false)} disabled={submitLoading}>
                            Cancel
                        </AppButton>
                        <AppButton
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
                                    Delete Loan Type
                                </>
                            )}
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
                `}</style>
            </>
        </PageAccessGuard>
    );
};

export default LoanTypePage;