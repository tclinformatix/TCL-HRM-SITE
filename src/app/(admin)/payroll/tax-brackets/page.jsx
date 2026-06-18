'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Spinner, Dropdown } from 'react-bootstrap'
import AppButton from '@/components/AppButton';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import { secureTokenManager } from '@/utils/secureTokenManager';

const TaxBracketPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // States
    const [taxBrackets, setTaxBrackets] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [companyFilter, setCompanyFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal states
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showBulkCreateModal, setShowBulkCreateModal] = useState(false);

    const [showToggleStatusModal, setShowToggleStatusModal] = useState(false);

    // Form states
    const [selectedTaxBracket, setSelectedTaxBracket] = useState(null);
    const [formData, setFormData] = useState({
        company: '',
        bracket_name: '',
        gender: 'male', // Add this line
        min_amount: '',
        max_amount: '',
        tax_rate: '',
        effective_from: new Date().toISOString().split('T')[0],
        effective_to: null,
        is_active: true
    });

    const [genderFilter, setGenderFilter] = useState('');

    const [bulkCreateData, setBulkCreateData] = useState({
        tax_brackets: [
            {
                company: '',
                bracket_name: '',
                gender: 'male', // Add this line
                min_amount: '',
                max_amount: '',
                tax_rate: '',
                effective_from: new Date().toISOString().split('T')[0],
                is_active: true
            }
        ]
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
    } = usePagePermissions('tax-brackets', [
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

    // ==================== HELPER FUNCTIONS ====================

    // Parse amount range string "0.00 - 350000.00" into min and max amounts
    const parseAmountRange = (amountRange) => {
        if (!amountRange) return { min: 0, max: null };

        const parts = amountRange.split(' - ');
        const min = parseFloat(parts[0]) || 0;
        const max = parts[1] ? parseFloat(parts[1]) : null;

        return { min, max };
    };

    // Get min and max amounts from a tax bracket
    const getBracketAmounts = (bracket) => {
        if (bracket.min_amount !== undefined && bracket.max_amount !== undefined) {
            // If the bracket has separate min/max fields
            return {
                min: parseFloat(bracket.min_amount) || 0,
                max: bracket.max_amount ? parseFloat(bracket.max_amount) : null
            };
        } else if (bracket.amount_range) {
            // If the bracket has amount_range field
            return parseAmountRange(bracket.amount_range);
        }
        return { min: 0, max: null };
    };

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    // ==================== API FUNCTIONS ====================

    const fetchTaxBrackets = useCallback(async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/tax-brackets/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setTaxBrackets(data.results || []);
            } else {
                throw new Error('Failed to fetch tax brackets');
            }
        } catch (error) {
            // console.error('Error fetching tax brackets:', error);
            showAlert('Failed to fetch tax brackets', 'danger');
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
                setCompanies(data);
            }
        } catch (error) {
            // console.error('Error fetching companies:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchTaxBrackets();
            fetchCompanies();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchTaxBrackets, fetchCompanies]);

    const createTaxBracket = async (bracketData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/tax-brackets/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(bracketData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create tax bracket');
        }

        return response.json();
    };

    const updateTaxBracket = async (id, bracketData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/tax-brackets/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(bracketData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update tax bracket');
        }

        return response.json();
    };

    const deleteTaxBracket = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/tax-brackets/${id}/delete/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete tax bracket');
        }
    };

    const toggleTaxBracketStatus = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/tax-brackets/${id}/toggle-status/`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to toggle tax bracket status');
        }

        return response.json();
    };

    const bulkCreateTaxBrackets = async (bracketsData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/tax-brackets/bulk-create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(bracketsData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to bulk create tax brackets');
        }

        return response.json();
    };

    // ==================== HELPER FUNCTIONS ====================

    const resetForm = () => {
        setFormData({
            company: '',
            bracket_name: '',
            gender: 'male', // Add this line
            min_amount: '',
            max_amount: '',
            tax_rate: '',
            effective_from: new Date().toISOString().split('T')[0],
            effective_to: null,
            is_active: true
        });
        setFormErrors({});
        setSelectedTaxBracket(null);
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.company) {
            errors.company = 'Company is required';
        }
        if (!formData.bracket_name.trim()) {
            errors.bracket_name = 'Bracket name is required';
        }
        if (!formData.gender) { // Add this validation
            errors.gender = 'Gender is required';
        }
        if (!formData.min_amount || formData.min_amount < 0) {
            errors.min_amount = 'Valid minimum amount is required';
        }
        if (formData.max_amount && parseFloat(formData.max_amount) < parseFloat(formData.min_amount)) {
            errors.max_amount = 'Maximum amount must be greater than minimum amount';
        }
        if (!formData.tax_rate || formData.tax_rate < 0 || formData.tax_rate > 100) {
            errors.tax_rate = 'Tax rate must be between 0 and 100';
        }
        if (!formData.effective_from) {
            errors.effective_from = 'Effective from date is required';
        }
        if (formData.effective_to && formData.effective_to <= formData.effective_from) {
            errors.effective_to = 'Effective to date must be after effective from date';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // ==================== MODAL HANDLERS ====================

    const handleCreateClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create tax brackets', 'warning');
            return;
        }
        resetForm();
        setShowCreateModal(true);
    };

    const handleEditClick = async (taxBracket) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update tax brackets', 'warning');
            return;
        }

        const amounts = getBracketAmounts(taxBracket);

        setSelectedTaxBracket(taxBracket);
        setFormData({
            company: taxBracket.company,
            bracket_name: taxBracket.bracket_name,
            gender: taxBracket.gender || 'male', // Add this line
            min_amount: amounts.min,
            max_amount: amounts.max || '',
            tax_rate: parseFloat(taxBracket.tax_rate) || 0,
            effective_from: taxBracket.effective_from,
            effective_to: taxBracket.effective_to || null,
            is_active: taxBracket.is_active
        });
        setFormErrors({});
        setShowEditModal(true);
    };

    const handleViewClick = (taxBracket) => {
        setSelectedTaxBracket(taxBracket);
        setShowViewModal(true);
    };

    const handleDeleteClick = (taxBracket) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete tax brackets', 'warning');
            return;
        }
        setSelectedTaxBracket(taxBracket);
        setShowDeleteModal(true);
    };

    const handleToggleStatusClick = (taxBracket) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update tax brackets', 'warning');
            return;
        }
        setSelectedTaxBracket(taxBracket);
        setShowToggleStatusModal(true);
    };

    // Add this new function for confirming the toggle action
    const handleToggleStatusConfirm = async () => {
        try {
            setSubmitLoading(true);
            await toggleTaxBracketStatus(selectedTaxBracket.id);
            await fetchTaxBrackets();
            showAlert(`Tax bracket ${selectedTaxBracket.is_active ? 'deactivated' : 'activated'} successfully!`, 'success');
            setShowToggleStatusModal(false);
            setSelectedTaxBracket(null);
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleBulkCreateClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create tax brackets', 'warning');
            return;
        }
        setBulkCreateData({
            tax_brackets: [
                {
                    company: '',
                    bracket_name: '',
                    min_amount: '',
                    max_amount: '',
                    tax_rate: '',
                    effective_from: new Date().toISOString().split('T')[0],
                    is_active: true
                }
            ]
        });
        setShowBulkCreateModal(true);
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
            await createTaxBracket(formData);
            setShowCreateModal(false);
            resetForm();
            await fetchTaxBrackets();
            showAlert('Tax bracket created successfully!', 'success');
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
            await updateTaxBracket(selectedTaxBracket.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchTaxBrackets();
            showAlert('Tax bracket updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        setSubmitLoading(true);
        try {
            await deleteTaxBracket(selectedTaxBracket.id);
            setShowDeleteModal(false);
            await fetchTaxBrackets();
            showAlert('Tax bracket deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedTaxBracket(null);
        }
    };

    const addBulkBracket = () => {
        setBulkCreateData(prev => ({
            tax_brackets: [
                ...prev.tax_brackets,
                {
                    company: '',
                    bracket_name: '',
                    gender: 'male',
                    min_amount: '',
                    max_amount: '',
                    tax_rate: '',
                    effective_from: new Date().toISOString().split('T')[0],
                    is_active: true
                }
            ]
        }));
    };

    const getGenderBadge = (gender) => {
        const genderConfig = {
            male: { bg: 'info', text: 'Male', icon: 'solar:user-broken' },
            female: { className: 'badge bg-pink fs-12', text: 'Female', icon: 'solar:user-broken' }
        };

        const config = genderConfig[gender] || { bg: 'secondary', text: gender, icon: 'solar:user-broken' };

        return (
            <Badge bg={config.bg} className="fs-12">
                {config.text}
            </Badge>
        );
    };

    const removeBulkBracket = (index) => {
        setBulkCreateData(prev => ({
            tax_brackets: prev.tax_brackets.filter((_, i) => i !== index)
        }));
    };

    const handleBulkInputChange = (index, name, value) => {
        setBulkCreateData(prev => ({
            tax_brackets: prev.tax_brackets.map((bracket, i) =>
                i === index ? { ...bracket, [name]: value } : bracket
            )
        }));
    };

    const handleBulkCreateSubmit = async () => {
        setSubmitLoading(true);
        try {
            const result = await bulkCreateTaxBrackets(bulkCreateData);
            setShowBulkCreateModal(false);
            await fetchTaxBrackets();
            showAlert(`Successfully created ${result.created_count} tax brackets`, 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    // ==================== COMPUTED VALUES ====================

    const filteredTaxBrackets = useMemo(() => {
        return taxBrackets.filter(bracket => {
            const matchesSearch = searchTerm === '' ||
                bracket.bracket_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                bracket.company_name?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCompany = companyFilter === '' || bracket.company.toString() === companyFilter;
            const matchesStatus = statusFilter === '' ||
                (statusFilter === 'active' && bracket.is_active) ||
                (statusFilter === 'inactive' && !bracket.is_active);
            const matchesGender = genderFilter === '' || bracket.gender === genderFilter; // Add this line

            return matchesSearch && matchesCompany && matchesStatus && matchesGender; // Update this line
        });
    }, [taxBrackets, searchTerm, companyFilter, statusFilter, genderFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredTaxBrackets.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentTaxBrackets = filteredTaxBrackets.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, companyFilter, statusFilter]);

    const clearFilters = () => {
        setSearchTerm('');
        setCompanyFilter('');
        setStatusFilter('');
        setGenderFilter(''); // Add this line
        setCurrentPage(1);
    };

    const getStatusBadge = (isActive) => {
        return isActive ?
            <Badge bg="success" className="fs-12">Active</Badge> :
            <Badge bg="secondary" className="fs-12">Inactive</Badge>;
    };

    const formatCurrency = (amount) => {
        if (!amount && amount !== 0) return '0';
        const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
        return new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(numAmount);
    };

    const getAmountRange = (bracket) => {
        // If the bracket has amount_range field, use it directly
        if (bracket.amount_range) {
            const parts = bracket.amount_range.split(' - ');
            const formattedMin = formatCurrency(parts[0]);
            if (parts[1]) {
                return `৳${formattedMin} - ৳${formatCurrency(parts[1])}`;
            }
            return `৳${formattedMin} and above`;
        }

        // Otherwise, try to get from min/max amounts
        const amounts = getBracketAmounts(bracket);
        const formattedMin = formatCurrency(amounts.min);
        if (amounts.max) {
            return `৳${formattedMin} - ৳${formatCurrency(amounts.max)}`;
        }
        return `৳${formattedMin} and above`;
    };

    // Loading states
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Payroll Management" title="Tax Bracket Management" />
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
                <PageTitle subName="Payroll Management" title="Tax Bracket Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <Spinner animation="border" variant="primary" />
                                    <span className="ms-2">Loading tax brackets...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="tax-brackets" requiredAction="view">
            <>
                <PageTitle subName="Payroll Management" title="Tax Bracket Management" />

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
                                <IconifyIcon icon="solar:calculator-broken" className="text-primary fs-24 mb-2" />
                                <h4 className="mb-1 text-primary">{taxBrackets.length}</h4>
                                <p className="text-muted mb-0 fs-12">Total Tax Brackets</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-success bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:check-circle-broken" className="text-success fs-24 mb-2" />
                                <h4 className="mb-1 text-success">{taxBrackets.filter(b => b.is_active).length}</h4>
                                <p className="text-muted mb-0 fs-12">Active Brackets</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-warning bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:buildings-2-broken" className="text-warning fs-24 mb-2" />
                                <h4 className="mb-1 text-warning">{new Set(taxBrackets.map(b => b.company)).size}</h4>
                                <p className="text-muted mb-0 fs-12">Companies</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-info bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:graph-up-broken" className="text-info fs-24 mb-2" />
                                <h4 className="mb-1 text-info">
                                    {taxBrackets.length > 0 ?
                                        Math.max(...taxBrackets.map(b => parseFloat(b.tax_rate) || 0)).toFixed(1) : '0'
                                    }%
                                </h4>
                                <p className="text-muted mb-0 fs-12">Highest Rate</p>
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
                                        Tax Brackets
                                    </CardTitle>
                                    <div className="d-flex gap-2">
                                        {uiPermissions.canCreate && (
                                            <>
                                                {/* <AppButton variant="outline-primary" size="sm" onClick={handleBulkCreateClick}>
                                                    <IconifyIcon icon="solar:add-square-broken" className="me-1" />
                                                    Bulk Create
                                                </AppButton> */}
                                                <AppButton variant="primary" size="sm" onClick={handleCreateClick}>
                                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                    Create Tax Bracket
                                                </AppButton>
                                            </>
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
                                                placeholder="Search tax brackets..."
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
                                            value={genderFilter}
                                            onChange={(e) => setGenderFilter(e.target.value)}
                                        >
                                            <option value="">All Genders</option>
                                            <option value="male">Male</option>
                                            <option value="female">Female</option>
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
                                            disabled={!searchTerm && !companyFilter && !statusFilter && !genderFilter}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear
                                        </AppButton>
                                    </Col>
                                </Row>

                                {/* Filter Summary */}
                                {(searchTerm || companyFilter || statusFilter || genderFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredTaxBrackets.length} of {taxBrackets.length} tax brackets
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {companyFilter && <span className="ms-1">• Company: {companies.find(c => c.id.toString() === companyFilter)?.name}</span>}
                                            {genderFilter && <span className="ms-1">• Gender: {genderFilter.charAt(0).toUpperCase() + genderFilter.slice(1)}</span>}
                                            {statusFilter && <span className="ms-1">• Status: {statusFilter}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentTaxBrackets.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:calculator-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Tax Brackets Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredTaxBrackets.length === 0 && taxBrackets.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "Get started by creating tax brackets for progressive tax calculation"
                                            }
                                        </p>
                                        {filteredTaxBrackets.length === 0 && taxBrackets.length > 0 ? (
                                            <AppButton variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </AppButton>
                                        ) : (
                                            <>
                                                {uiPermissions.canCreate && (
                                                    <AppButton variant="primary" onClick={handleCreateClick}>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Create Tax Bracket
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
                                                    <th>Bracket Name</th>
                                                    <th>Company</th>
                                                    <th>Gender</th>
                                                    <th>Tax Range</th>
                                                    <th>Tax Rate</th>
                                                    <th>Effective Period</th>
                                                    <th>Status</th>
                                                    <th style={{ width: '200px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentTaxBrackets.map((bracket, idx) => (
                                                    <tr key={bracket.id}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon icon="solar:calculator-broken" className="text-primary fs-18" />
                                                                </div>
                                                                <div>
                                                                    <span className="text-dark fw-medium fs-15">
                                                                        {bracket.bracket_name}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <span className="fw-medium text-dark">
                                                                {bracket.company_name}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            {getGenderBadge(bracket.gender)}
                                                        </td>
                                                        <td>
                                                            <div>
                                                                <div className="fw-medium text-dark">
                                                                    {getAmountRange(bracket)}
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <Badge bg="info" className="fs-12">
                                                                {parseFloat(bracket.tax_rate) || 0}%
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <div>
                                                                <div className="fw-medium text-dark">
                                                                    From: {new Date(bracket.effective_from).toLocaleDateString()}
                                                                </div>
                                                                <small className="text-muted">
                                                                    To: {bracket.effective_to ? new Date(bracket.effective_to).toLocaleDateString() : 'Ongoing'}
                                                                </small>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            {getStatusBadge(bracket.is_active)}
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1 flex-wrap align-items-center">
                                                                <AppButton
                                                                    variant="soft-info"
                                                                    onClick={() => handleViewClick(bracket)}
                                                                    className="d-flex align-items-center"
                                                                    title="View bracket details"
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" />
                                                                </AppButton>
                                                                {uiPermissions.canUpdate && (
                                                                    <>
                                                                        <AppButton
                                                                            variant="soft-primary"
                                                                            onClick={() => handleEditClick(bracket)}
                                                                            className="d-flex align-items-center"
                                                                            title="Edit bracket details"
                                                                        >
                                                                            <IconifyIcon icon="solar:pen-2-broken" />
                                                                        </AppButton>
                                                                        <AppButton
                                                                            variant="soft-warning"
                                                                            onClick={() => handleToggleStatusClick(bracket)}
                                                                            className="d-flex align-items-center"
                                                                            title={bracket.is_active ? 'Deactivate bracket' : 'Activate bracket'}
                                                                        >
                                                                            <IconifyIcon icon={bracket.is_active ? "solar:pause-broken" : "solar:play-broken"} />
                                                                        </AppButton>
                                                                    </>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <AppButton
                                                                        variant="soft-danger"
                                                                        onClick={() => handleDeleteClick(bracket)}
                                                                        className="d-flex align-items-center"
                                                                        title="Delete bracket"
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredTaxBrackets.length)} of {filteredTaxBrackets.length} tax brackets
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

                {/* Create Tax Bracket Modal */}
                <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Create Tax Bracket
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Row>
                            <Col md={4}>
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
                            <Col md={4}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Bracket Name <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="bracket_name"
                                        value={formData.bracket_name}
                                        onChange={handleInputChange}
                                        placeholder="e.g., Low Income Bracket"
                                        isInvalid={!!formErrors.bracket_name}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.bracket_name}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Gender <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="gender"
                                        value={formData.gender}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.gender}
                                    >
                                        <option value="male">Male</option>
                                        <option value="female">Female</option>
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.gender}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={4}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Minimum Amount <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="min_amount"
                                        value={formData.min_amount}
                                        onChange={handleInputChange}
                                        placeholder="0"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.min_amount}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.min_amount}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Maximum Amount</Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="max_amount"
                                        value={formData.max_amount}
                                        onChange={handleInputChange}
                                        placeholder="Leave blank for highest bracket"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.max_amount}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.max_amount}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Tax Rate (%) <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="tax_rate"
                                        value={formData.tax_rate}
                                        onChange={handleInputChange}
                                        placeholder="15.00"
                                        step="0.01"
                                        min="0"
                                        max="100"
                                        isInvalid={!!formErrors.tax_rate}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.tax_rate}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Effective From <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="date"
                                        name="effective_from"
                                        value={formData.effective_from}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.effective_from}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.effective_from}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Effective To</Form.Label>
                                    <Form.Control
                                        type="date"
                                        name="effective_to"
                                        value={formData.effective_to}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.effective_to}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.effective_to}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Status</Form.Label>
                                    <Form.Check
                                        type="switch"
                                        name="is_active"
                                        checked={formData.is_active}
                                        onChange={handleInputChange}
                                        label="Active"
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
                                    Create Tax Bracket
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Edit Tax Bracket Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Tax Bracket
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Row>
                            <Col md={4}>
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
                            <Col md={4}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Bracket Name <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="bracket_name"
                                        value={formData.bracket_name}
                                        onChange={handleInputChange}
                                        placeholder="e.g., Low Income Bracket"
                                        isInvalid={!!formErrors.bracket_name}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.bracket_name}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Gender <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="gender"
                                        value={formData.gender}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.gender}
                                    >
                                        <option value="male">Male</option>
                                        <option value="female">Female</option>
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.gender}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={4}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Minimum Amount <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="min_amount"
                                        value={formData.min_amount}
                                        onChange={handleInputChange}
                                        placeholder="0"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.min_amount}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.min_amount}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Maximum Amount</Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="max_amount"
                                        value={formData.max_amount}
                                        onChange={handleInputChange}
                                        placeholder="Leave blank for highest bracket"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.max_amount}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.max_amount}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Tax Rate (%) <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="tax_rate"
                                        value={formData.tax_rate}
                                        onChange={handleInputChange}
                                        placeholder="15.00"
                                        step="0.01"
                                        min="0"
                                        max="100"
                                        isInvalid={!!formErrors.tax_rate}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.tax_rate}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Effective From <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="date"
                                        name="effective_from"
                                        value={formData.effective_from}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.effective_from}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.effective_from}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Effective To</Form.Label>
                                    <Form.Control
                                        type="date"
                                        name="effective_to"
                                        value={formData.effective_to}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.effective_to}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.effective_to}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Status</Form.Label>
                                    <Form.Check
                                        type="switch"
                                        name="is_active"
                                        checked={formData.is_active}
                                        onChange={handleInputChange}
                                        label="Active"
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
                                    Update Tax Bracket
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* View Tax Bracket Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Tax Bracket Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedTaxBracket && (
                            <div className="row">
                                <div className="col-md-6">
                                    <h6 className="mb-3">Basic Information</h6>
                                    <div className="mb-3">
                                        <small className="text-muted">Bracket Name:</small>
                                        <div className="fw-medium">{selectedTaxBracket.bracket_name}</div>
                                    </div>
                                    <div className="mb-3">
                                        <small className="text-muted">Company:</small>
                                        <div className="fw-medium">{selectedTaxBracket.company_name}</div>
                                    </div>
                                    <div className="mb-3">
                                        <small className="text-muted">Gender:</small>
                                        <div className="fw-medium">
                                            {getGenderBadge(selectedTaxBracket.gender)}
                                        </div>
                                    </div>
                                    <div className="mb-3">
                                        <small className="text-muted">Tax Rate:</small>
                                        <div className="fw-medium">
                                            <Badge bg="info" className="fs-12">{parseFloat(selectedTaxBracket.tax_rate) || 0}%</Badge>
                                        </div>
                                    </div>
                                    <div className="mb-3">
                                        <small className="text-muted">Status:</small>
                                        <div className="fw-medium">
                                            {getStatusBadge(selectedTaxBracket.is_active)}
                                        </div>
                                    </div>
                                </div>
                                <div className="col-md-6">
                                    <h6 className="mb-3">Tax Range & Dates</h6>
                                    <div className="mb-3">
                                        <small className="text-muted">Tax Range:</small>
                                        <div className="fw-medium">{getAmountRange(selectedTaxBracket)}</div>
                                    </div>
                                    <div className="mb-3">
                                        <small className="text-muted">Amount Range:</small>
                                        <div className="fw-medium">
                                            {selectedTaxBracket.amount_range || 'Not specified'}
                                        </div>
                                    </div>
                                    <div className="mb-3">
                                        <small className="text-muted">Effective From:</small>
                                        <div className="fw-medium">{new Date(selectedTaxBracket.effective_from).toLocaleDateString()}</div>
                                    </div>
                                    <div className="mb-3">
                                        <small className="text-muted">Effective To:</small>
                                        <div className="fw-medium">{selectedTaxBracket.effective_to ? new Date(selectedTaxBracket.effective_to).toLocaleDateString() : 'Ongoing'}</div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowViewModal(false)}>
                            Close
                        </AppButton>
                        {uiPermissions.canUpdate && (
                            <AppButton variant="primary" onClick={() => {
                                setShowViewModal(false);
                                handleEditClick(selectedTaxBracket);
                            }}>
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Tax Bracket
                            </AppButton>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Delete Confirmation Modal */}
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-2" />
                            Delete Tax Bracket
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedTaxBracket && (
                            <>
                                <div className="text-center mb-3">
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="text-warning fs-48 mb-3" />
                                    <h5>Are you sure?</h5>
                                    <p className="text-muted">
                                        This action will permanently delete the tax bracket &quot;{selectedTaxBracket.bracket_name}&quot;.
                                        This action cannot be undone.
                                    </p>
                                </div>
                                <div className="bg-light rounded p-3">
                                    <h6 className="mb-2">Tax Bracket Details:</h6>
                                    <div className="row">
                                        <div className="col-6">
                                            <small className="text-muted">Bracket Name:</small>
                                            <div className="fw-medium">{selectedTaxBracket.bracket_name}</div>
                                        </div>
                                        <div className="col-6">
                                            <small className="text-muted">Company:</small>
                                            <div className="fw-medium">{selectedTaxBracket.company_name}</div>
                                        </div>
                                        <div className="col-4 mt-2">
                                            <small className="text-muted">Gender:</small>
                                            <div className="fw-medium">{getGenderBadge(selectedTaxBracket.gender)}</div>
                                        </div>
                                        <div className="col-4 mt-2">
                                            <small className="text-muted">Tax Range:</small>
                                            <div className="fw-medium">{getAmountRange(selectedTaxBracket)}</div>
                                        </div>
                                        <div className="col-4 mt-2">
                                            <small className="text-muted">Tax Rate:</small>
                                            <div className="fw-medium">{parseFloat(selectedTaxBracket.tax_rate) || 0}%</div>
                                        </div>
                                    </div>
                                </div>
                            </>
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
                                    Delete Tax Bracket
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Bulk Create Modal */}
                <Modal show={showBulkCreateModal} onHide={() => setShowBulkCreateModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-square-broken" className="me-2" />
                            Bulk Create Tax Brackets
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="text-center mb-4">
                            <IconifyIcon icon="solar:add-square-broken" className="fs-48 text-primary mb-3" />
                            <h5>Create Multiple Tax Brackets</h5>
                            <p className="text-muted">Add multiple tax brackets at once for efficient setup.</p>
                        </div>

                        <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                            {bulkCreateData.tax_brackets.map((bracket, index) => (
                                <div key={index} className="border rounded p-3 mb-3">
                                    <div className="d-flex justify-content-between align-items-center mb-3">
                                        <h6 className="mb-0">Tax Bracket #{index + 1}</h6>
                                        {bulkCreateData.tax_brackets.length > 1 && (
                                            <AppButton
                                                variant="outline-danger"
                                                size="sm"
                                                onClick={() => removeBulkBracket(index)}
                                            >
                                                <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" />
                                            </AppButton>
                                        )}
                                    </div>

                                    <Row>
                                        <Col md={4}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                                <Form.Select
                                                    value={bracket.company}
                                                    onChange={(e) => handleBulkInputChange(index, 'company', e.target.value)}
                                                >
                                                    <option value="">Select Company</option>
                                                    {companies.map(company => (
                                                        <option key={company.id} value={company.id}>
                                                            {company.name}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                            </Form.Group>
                                        </Col>
                                        <Col md={4}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Bracket Name <span className="text-danger">*</span></Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    value={bracket.bracket_name}
                                                    onChange={(e) => handleBulkInputChange(index, 'bracket_name', e.target.value)}
                                                    placeholder="e.g., Low Income Bracket"
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={4}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Gender <span className="text-danger">*</span></Form.Label>
                                                <Form.Select
                                                    value={bracket.gender}
                                                    onChange={(e) => handleBulkInputChange(index, 'gender', e.target.value)}
                                                >
                                                    <option value="male">Male</option>
                                                    <option value="female">Female</option>
                                                </Form.Select>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={3}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Min Amount <span className="text-danger">*</span></Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    value={bracket.min_amount}
                                                    onChange={(e) => handleBulkInputChange(index, 'min_amount', e.target.value)}
                                                    placeholder="0"
                                                    step="0.01"
                                                    min="0"
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={3}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Max Amount</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    value={bracket.max_amount}
                                                    onChange={(e) => handleBulkInputChange(index, 'max_amount', e.target.value)}
                                                    placeholder="Optional"
                                                    step="0.01"
                                                    min="0"
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={3}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Tax Rate (%) <span className="text-danger">*</span></Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    value={bracket.tax_rate}
                                                    onChange={(e) => handleBulkInputChange(index, 'tax_rate', e.target.value)}
                                                    placeholder="15.00"
                                                    step="0.01"
                                                    min="0"
                                                    max="100"
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={3}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Effective From <span className="text-danger">*</span></Form.Label>
                                                <Form.Control
                                                    type="date"
                                                    value={bracket.effective_from}
                                                    onChange={(e) => handleBulkInputChange(index, 'effective_from', e.target.value)}
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>
                                </div>
                            ))}
                        </div>

                        <div className="text-center mt-3">
                            <AppButton variant="outline-primary" onClick={addBulkBracket}>
                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                Add Another Tax Bracket
                            </AppButton>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowBulkCreateModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={handleBulkCreateSubmit}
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
                                    Create {bulkCreateData.tax_brackets.length} Tax Brackets
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>
                {/* Toggle Status Confirmation Modal */}
                <Modal show={showToggleStatusModal} onHide={() => setShowToggleStatusModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-warning">
                            <IconifyIcon icon="solar:question-circle-broken" className="me-2" />
                            {selectedTaxBracket?.is_active ? 'Deactivate' : 'Activate'} Tax Bracket
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedTaxBracket && (
                            <>
                                <div className="text-center mb-3">
                                    <IconifyIcon
                                        icon={selectedTaxBracket.is_active ? "solar:pause-circle-broken" : "solar:play-circle-broken"}
                                        className="text-warning fs-48 mb-3"
                                    />
                                    <h5>
                                        {selectedTaxBracket.is_active ? 'Deactivate' : 'Activate'} Tax Bracket?
                                    </h5>
                                    <p className="text-muted">
                                        {selectedTaxBracket.is_active
                                            ? 'This will deactivate the tax bracket and it will no longer be used for tax calculations.'
                                            : 'This will activate the tax bracket and it will be available for tax calculations.'
                                        }
                                    </p>
                                </div>
                                <div className="bg-light rounded p-3">
                                    <h6 className="mb-2">Tax Bracket Details:</h6>
                                    <div className="row">
                                        <div className="col-6">
                                            <small className="text-muted">Bracket Name:</small>
                                            <div className="fw-medium">{selectedTaxBracket.bracket_name}</div>
                                        </div>
                                        <div className="col-6">
                                            <small className="text-muted">Company:</small>
                                            <div className="fw-medium">{selectedTaxBracket.company_name}</div>
                                        </div>
                                        <div className="col-6 mt-2">
                                            <small className="text-muted">Gender:</small>
                                            <div className="fw-medium">{getGenderBadge(selectedTaxBracket.gender)}</div>
                                        </div>
                                        <div className="col-6 mt-2">
                                            <small className="text-muted">Tax Range:</small>
                                            <div className="fw-medium">{getAmountRange(selectedTaxBracket)}</div>
                                        </div>
                                        <div className="col-6 mt-2">
                                            <small className="text-muted">Current Status:</small>
                                            <div className="fw-medium">{getStatusBadge(selectedTaxBracket.is_active)}</div>
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton
                            variant="secondary"
                            onClick={() => {
                                setShowToggleStatusModal(false);
                                setSelectedTaxBracket(null);
                            }}
                            disabled={submitLoading}
                        >
                            Cancel
                        </AppButton>
                        <AppButton
                            variant={selectedTaxBracket?.is_active ? "warning" : "success"}
                            onClick={handleToggleStatusConfirm}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    {selectedTaxBracket?.is_active ? 'Deactivating...' : 'Activating...'}
                                </>
                            ) : (
                                <>
                                    <IconifyIcon
                                        icon={selectedTaxBracket?.is_active ? "solar:pause-broken" : "solar:play-broken"}
                                        className="me-1"
                                    />
                                    {selectedTaxBracket?.is_active ? 'Deactivate' : 'Activate'} Tax Bracket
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

                    .badge.bg-pink {
                        background-color: #e91e63 !important;
                        color: white;
                    }
                `}</style>
            </>
        </PageAccessGuard >
    );
};

export default TaxBracketPage;