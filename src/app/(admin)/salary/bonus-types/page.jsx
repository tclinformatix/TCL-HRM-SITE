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

const BonusTypePage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // States
    const [bonusTypes, setBonusTypes] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [companyFilter, setCompanyFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [calculationTypeFilter, setCalculationTypeFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);
    const [showToggleStatusModal, setShowToggleStatusModal] = useState(false);

    // Modal states
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);

    // Form states
    const [selectedBonusType, setSelectedBonusType] = useState(null);
    const [formData, setFormData] = useState({
        company: '',
        bonus_name: '',
        bonus_code: '',
        calculation_type: 'FIXED',
        default_amount: '',
        percentage: '', // Add this field
        is_taxable: true,
        is_active: true,
        is_recurring: false,
        description: ''
    });

    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Constants for choices
    const CALCULATION_TYPE_CHOICES = [
        { value: 'FIXED', label: 'Fixed Amount' },
        { value: 'PERCENTAGE', label: 'Percentage of Salary' },
        { value: 'PERFORMANCE', label: 'Performance Based' }
    ];

    // ✅ PERMISSIONS
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('bonus-types', [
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
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 4000);
    }, []);

    // ==================== API FUNCTIONS ====================

    const fetchBonusTypes = useCallback(async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/bonus-types/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setBonusTypes(data);
            } else {
                throw new Error('Failed to fetch bonus types');
            }
        } catch (error) {
            // console.error('Error fetching bonus types:', error);
            showAlert('Failed to fetch bonus types', 'danger');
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
            fetchBonusTypes();
            fetchCompanies();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchBonusTypes, fetchCompanies]);

    const createBonusType = async (bonusTypeData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/bonus-types/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(bonusTypeData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create bonus type');
        }

        return response.json();
    };

    const updateBonusType = async (id, bonusTypeData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/bonus-types/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(bonusTypeData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update bonus type');
        }

        return response.json();
    };

    const deleteBonusType = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/bonus-types/${id}/delete/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete bonus type');
        }
    };

    const toggleActiveStatus = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/bonus-types/${id}/toggle-active/`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to toggle status');
        }

        return response.json();
    };

    // ==================== HELPER FUNCTIONS ====================

    const resetForm = () => {
        setFormData({
            company: '',
            bonus_name: '',
            bonus_code: '',
            calculation_type: 'FIXED',
            default_amount: '',
            percentage: '', // Add this
            is_taxable: true,
            is_active: true,
            is_recurring: false,
            description: ''
        });
        setFormErrors({});
        setSelectedBonusType(null);
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.company) {
            errors.company = 'Company is required';
        }
        if (!formData.bonus_name.trim()) {
            errors.bonus_name = 'Bonus name is required';
        }
        if (!formData.bonus_code.trim()) {
            errors.bonus_code = 'Bonus code is required';
        }

        // Validate based on calculation type
        if (formData.calculation_type === 'PERCENTAGE') {
            if (!formData.percentage || formData.percentage <= 0) {
                errors.percentage = 'Percentage must be greater than zero';
            }
            if (formData.percentage > 100) {
                errors.percentage = 'Percentage cannot exceed 100%';
            }
        } else {
            if (!formData.default_amount || formData.default_amount <= 0) {
                errors.default_amount = 'Default amount must be greater than zero';
            }
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // ==================== MODAL HANDLERS ====================

    const handleCreateClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create bonus types', 'warning');
            return;
        }
        resetForm();
        setShowCreateModal(true);
    };

    const handleEditClick = async (bonusType) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update bonus types', 'warning');
            return;
        }

        setSelectedBonusType(bonusType);
        setFormData({
            company: bonusType.company,
            bonus_name: bonusType.bonus_name,
            bonus_code: bonusType.bonus_code,
            calculation_type: bonusType.calculation_type,
            default_amount: bonusType.default_amount || '',
            percentage: bonusType.percentage || '', // Add this
            is_taxable: bonusType.is_taxable,
            is_active: bonusType.is_active,
            is_recurring: bonusType.is_recurring,
            description: bonusType.description || ''
        });
        setFormErrors({});
        setShowEditModal(true);
    };

    const handleViewClick = (bonusType) => {
        setSelectedBonusType(bonusType);
        setShowViewModal(true);
    };

    const handleDeleteClick = (bonusType) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete bonus types', 'warning');
            return;
        }
        setSelectedBonusType(bonusType);
        setShowDeleteModal(true);
    };

    const handleToggleStatus = (bonusType) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update bonus types', 'warning');
            return;
        }
        setSelectedBonusType(bonusType);
        setShowToggleStatusModal(true);
    };

    const handleToggleStatusConfirm = async () => {
        setSubmitLoading(true);
        try {
            await toggleActiveStatus(selectedBonusType.id);
            setShowToggleStatusModal(false);
            await fetchBonusTypes();
            showAlert(`Bonus type ${selectedBonusType.is_active ? 'deactivated' : 'activated'} successfully!`, 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedBonusType(null);
        }
    };

    // Form handlers
    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        let newFormData = {
            ...formData,
            [name]: type === 'checkbox' ? checked : value
        };

        // Clear opposite field when calculation type changes
        if (name === 'calculation_type') {
            if (value === 'PERCENTAGE') {
                newFormData.default_amount = '';
            } else {
                newFormData.percentage = '';
            }
        }

        setFormData(newFormData);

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
            await createBonusType(formData);
            setShowCreateModal(false);
            resetForm();
            await fetchBonusTypes();
            showAlert('Bonus type created successfully!', 'success');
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
            await updateBonusType(selectedBonusType.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchBonusTypes();
            showAlert('Bonus type updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        setSubmitLoading(true);
        try {
            await deleteBonusType(selectedBonusType.id);
            setShowDeleteModal(false);
            await fetchBonusTypes();
            showAlert('Bonus type deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedBonusType(null);
        }
    };

    // ==================== COMPUTED VALUES ====================

    const filteredBonusTypes = useMemo(() => {
        return bonusTypes.filter(bonusType => {
            const matchesSearch = searchTerm === '' ||
                bonusType.bonus_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                bonusType.bonus_code?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCompany = companyFilter === '' || bonusType.company.toString() === companyFilter;
            const matchesStatus = statusFilter === '' ||
                (statusFilter === 'active' && bonusType.is_active) ||
                (statusFilter === 'inactive' && !bonusType.is_active);
            const matchesCalculationType = calculationTypeFilter === '' || bonusType.calculation_type === calculationTypeFilter;

            return matchesSearch && matchesCompany && matchesStatus && matchesCalculationType;
        });
    }, [bonusTypes, searchTerm, companyFilter, statusFilter, calculationTypeFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredBonusTypes.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentBonusTypes = filteredBonusTypes.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, companyFilter, statusFilter, calculationTypeFilter]);

    const clearFilters = () => {
        setSearchTerm('');
        setCompanyFilter('');
        setStatusFilter('');
        setCalculationTypeFilter('');
        setCurrentPage(1);
    };

    const getStatusBadge = (isActive) => {
        return isActive ?
            <Badge bg="success" className="fs-12">Active</Badge> :
            <Badge bg="secondary" className="fs-12">Inactive</Badge>;
    };

    const getCalculationTypeBadge = (calculationType) => {
        const colors = {
            'FIXED': 'primary',
            'PERCENTAGE': 'info',
            'PERFORMANCE': 'warning',
            'VARIABLE': 'secondary'
        };
        const type = CALCULATION_TYPE_CHOICES.find(c => c.value === calculationType);
        return <Badge bg={colors[calculationType]} className="fs-12">{type?.label}</Badge>;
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
                <PageTitle subName="Payroll Management" title="Bonus Type Management" />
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
                <PageTitle subName="Payroll Management" title="Bonus Type Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <Spinner animation="border" variant="primary" />
                                    <span className="ms-2">Loading bonus types...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="bonus-types" requiredAction="view">
            <>
                <PageTitle subName="Payroll Management" title="Bonus Type Management" />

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
                                <IconifyIcon icon="solar:gift-broken" className="text-primary fs-24 mb-2" />
                                <h4 className="mb-1 text-primary">{bonusTypes.length}</h4>
                                <p className="text-muted mb-0 fs-12">Total Bonus Types</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-success bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:check-circle-broken" className="text-success fs-24 mb-2" />
                                <h4 className="mb-1 text-success">{bonusTypes.filter(bt => bt.is_active).length}</h4>
                                <p className="text-muted mb-0 fs-12">Active Types</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-warning bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:refresh-circle-broken" className="text-warning fs-24 mb-2" />
                                <h4 className="mb-1 text-warning">{bonusTypes.filter(bt => bt.is_recurring).length}</h4>
                                <p className="text-muted mb-0 fs-12">Recurring Types</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-info bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:calculator-broken" className="text-info fs-24 mb-2" />
                                <h4 className="mb-1 text-info">{bonusTypes.filter(bt => bt.calculation_type === 'FIXED').length}</h4>
                                <p className="text-muted mb-0 fs-12">Fixed Amount Types</p>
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
                                        Bonus Types
                                    </CardTitle>
                                    <div className="d-flex gap-2">
                                        {uiPermissions.canCreate && (
                                            <AppButton variant="primary" size="sm" onClick={handleCreateClick}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Create Bonus Type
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
                                                placeholder="Search bonus types..."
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
                                            value={calculationTypeFilter}
                                            onChange={(e) => setCalculationTypeFilter(e.target.value)}
                                        >
                                            <option value="">All Types</option>
                                            {CALCULATION_TYPE_CHOICES.map(choice => (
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
                                            disabled={!searchTerm && !companyFilter && !statusFilter && !calculationTypeFilter}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear Filters
                                        </AppButton>
                                    </Col>
                                </Row>

                                {/* Filter Summary */}
                                {(searchTerm || companyFilter || statusFilter || calculationTypeFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredBonusTypes.length} of {bonusTypes.length} bonus types
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {companyFilter && <span className="ms-1">• Company: {companies.find(c => c.id.toString() === companyFilter)?.name}</span>}
                                            {calculationTypeFilter && <span className="ms-1">• Type: {CALCULATION_TYPE_CHOICES.find(c => c.value === calculationTypeFilter)?.label}</span>}
                                            {statusFilter && <span className="ms-1">• Status: {statusFilter}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentBonusTypes.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:gift-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Bonus Types Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredBonusTypes.length === 0 && bonusTypes.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "Get started by creating your first bonus type"
                                            }
                                        </p>
                                        {filteredBonusTypes.length === 0 && bonusTypes.length > 0 ? (
                                            <AppButton variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </AppButton>
                                        ) : (
                                            <>
                                                {uiPermissions.canCreate && (
                                                    <AppButton variant="primary" onClick={handleCreateClick}>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Create Bonus Type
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
                                                    <th>Bonus Type</th>
                                                    <th>Company</th>
                                                    <th>Calculation Type</th>
                                                    <th>Default Amount</th>
                                                    <th>Properties</th>
                                                    <th>Status</th>
                                                    <th style={{ width: '200px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentBonusTypes.map((bonusType, idx) => (
                                                    <tr key={bonusType.id}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon icon="solar:gift-broken" className="text-primary fs-18" />
                                                                </div>
                                                                <div>
                                                                    <span className="text-dark fw-medium fs-15">
                                                                        {bonusType.bonus_name}
                                                                    </span>
                                                                    <small className="text-muted d-block">
                                                                        Code: {bonusType.bonus_code}
                                                                    </small>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <span className="fw-medium text-dark">
                                                                {bonusType.company_name || 'N/A'}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            {getCalculationTypeBadge(bonusType.calculation_type)}
                                                        </td>
                                                        <td>
                                                            <div className="fw-medium text-dark">
                                                                {bonusType.calculation_type === 'PERCENTAGE' ?
                                                                    `${formatCurrency(bonusType.percentage)}%` :
                                                                    `৳${formatCurrency(bonusType.default_amount)}`
                                                                }
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1 flex-wrap">
                                                                {bonusType.is_taxable && (
                                                                    <Badge bg="info" className="fs-12">Taxable</Badge>
                                                                )}
                                                                {bonusType.is_recurring && (
                                                                    <Badge bg="warning" className="fs-12">Recurring</Badge>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            {getStatusBadge(bonusType.is_active)}
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <AppButton
                                                                    variant="light"
                                                                    onClick={() => handleViewClick(bonusType)}
                                                                    title="View bonus type details"
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" />
                                                                </AppButton>

                                                                {uiPermissions.canUpdate && (
                                                                    <>
                                                                        <AppButton
                                                                            variant="soft-primary"
                                                                            onClick={() => handleEditClick(bonusType)}
                                                                            title="Edit Bonus Type"
                                                                        >
                                                                            <IconifyIcon icon="solar:pen-2-broken" />
                                                                        </AppButton>

                                                                        <AppButton
                                                                            variant="soft-warning"
                                                                            onClick={() => handleToggleStatus(bonusType)}
                                                                            title={bonusType.is_active ? 'Deactivate' : 'Activate'}
                                                                        >
                                                                            <IconifyIcon icon={bonusType.is_active ? "solar:pause-broken" : "solar:play-broken"} />

                                                                        </AppButton>
                                                                    </>
                                                                )}

                                                                {uiPermissions.canDelete && (

                                                                    <AppButton
                                                                        variant="soft-danger"
                                                                        onClick={() => handleDeleteClick(bonusType)}
                                                                        title="Delete Bonus Type"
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredBonusTypes.length)} of {filteredBonusTypes.length} bonus types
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
                            Create Bonus Type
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
                                    <Form.Label>Bonus Name <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="bonus_name"
                                        value={formData.bonus_name}
                                        onChange={handleInputChange}
                                        placeholder="Enter bonus name"
                                        isInvalid={!!formErrors.bonus_name}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.bonus_name}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Bonus Code <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="bonus_code"
                                        value={formData.bonus_code}
                                        onChange={handleInputChange}
                                        placeholder="Enter bonus code"
                                        isInvalid={!!formErrors.bonus_code}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.bonus_code}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Calculation Type</Form.Label>
                                    <Form.Select
                                        name="calculation_type"
                                        value={formData.calculation_type}
                                        onChange={handleInputChange}
                                    >
                                        {CALCULATION_TYPE_CHOICES.map(choice => (
                                            <option key={choice.value} value={choice.value}>
                                                {choice.label}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>
                                        {formData.calculation_type === 'PERCENTAGE' ? 'Percentage' : 'Default Amount'}
                                        <span className="text-danger">*</span>
                                    </Form.Label>
                                    {formData.calculation_type === 'PERCENTAGE' ? (
                                        <Form.Control
                                            type="number"
                                            name="percentage"
                                            value={formData.percentage}
                                            onChange={handleInputChange}
                                            placeholder="Enter percentage (0-100)"
                                            step="0.01"
                                            min="0"
                                            max="100"
                                            isInvalid={!!formErrors.percentage}
                                        />
                                    ) : (
                                        <Form.Control
                                            type="number"
                                            name="default_amount"
                                            value={formData.default_amount}
                                            onChange={handleInputChange}
                                            placeholder="Enter default amount"
                                            step="0.01"
                                            min="0"
                                            isInvalid={!!formErrors.default_amount}
                                        />
                                    )}
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.percentage || formErrors.default_amount}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Properties</Form.Label>
                                    <div className="d-flex flex-column gap-2">
                                        <Form.Check
                                            type="switch"
                                            name="is_taxable"
                                            checked={formData.is_taxable}
                                            onChange={handleInputChange}
                                            label="Taxable"
                                        />
                                        <Form.Check
                                            type="switch"
                                            name="is_recurring"
                                            checked={formData.is_recurring}
                                            onChange={handleInputChange}
                                            label="Recurring"
                                        />
                                        <Form.Check
                                            type="switch"
                                            name="is_active"
                                            checked={formData.is_active}
                                            onChange={handleInputChange}
                                            label="Active"
                                        />
                                    </div>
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
                                    Create Bonus Type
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
                            Edit Bonus Type
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {/* Same form structure as Create Modal */}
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
                                    <Form.Label>Bonus Name <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="bonus_name"
                                        value={formData.bonus_name}
                                        onChange={handleInputChange}
                                        placeholder="Enter bonus name"
                                        isInvalid={!!formErrors.bonus_name}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.bonus_name}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Bonus Code <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="bonus_code"
                                        value={formData.bonus_code}
                                        onChange={handleInputChange}
                                        placeholder="Enter bonus code"
                                        isInvalid={!!formErrors.bonus_code}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.bonus_code}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Calculation Type</Form.Label>
                                    <Form.Select
                                        name="calculation_type"
                                        value={formData.calculation_type}
                                        onChange={handleInputChange}
                                    >
                                        {CALCULATION_TYPE_CHOICES.map(choice => (
                                            <option key={choice.value} value={choice.value}>
                                                {choice.label}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>
                                        {formData.calculation_type === 'PERCENTAGE' ? 'Percentage' : 'Default Amount'}
                                        <span className="text-danger">*</span>
                                    </Form.Label>
                                    {formData.calculation_type === 'PERCENTAGE' ? (
                                        <Form.Control
                                            type="number"
                                            name="percentage"
                                            value={formData.percentage}
                                            onChange={handleInputChange}
                                            placeholder="Enter percentage (0-100)"
                                            step="0.01"
                                            min="0"
                                            max="100"
                                            isInvalid={!!formErrors.percentage}
                                        />
                                    ) : (
                                        <Form.Control
                                            type="number"
                                            name="default_amount"
                                            value={formData.default_amount}
                                            onChange={handleInputChange}
                                            placeholder="Enter default amount"
                                            step="0.01"
                                            min="0"
                                            isInvalid={!!formErrors.default_amount}
                                        />
                                    )}
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.percentage || formErrors.default_amount}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Properties</Form.Label>
                                    <div className="d-flex flex-column gap-2">
                                        <Form.Check
                                            type="switch"
                                            name="is_taxable"
                                            checked={formData.is_taxable}
                                            onChange={handleInputChange}
                                            label="Taxable"
                                        />
                                        <Form.Check
                                            type="switch"
                                            name="is_recurring"
                                            checked={formData.is_recurring}
                                            onChange={handleInputChange}
                                            label="Recurring"
                                        />
                                        <Form.Check
                                            type="switch"
                                            name="is_active"
                                            checked={formData.is_active}
                                            onChange={handleInputChange}
                                            label="Active"
                                        />
                                    </div>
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
                                    Update Bonus Type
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
                            Bonus Type Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedBonusType && (
                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Company</label>
                                        <div className="fw-medium">{selectedBonusType.company_name}</div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Bonus Name</label>
                                        <div className="fw-medium">{selectedBonusType.bonus_name}</div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Bonus Code</label>
                                        <div className="fw-medium">{selectedBonusType.bonus_code}</div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Calculation Type</label>
                                        <div>{getCalculationTypeBadge(selectedBonusType.calculation_type)}</div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Default Amount</label>
                                        <div className="fw-medium">
                                            {selectedBonusType.calculation_type === 'PERCENTAGE' ?
                                                `${formatCurrency(selectedBonusType.percentage)}%` :
                                                `৳${formatCurrency(selectedBonusType.default_amount)}`
                                            }
                                        </div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Status</label>
                                        <div>{getStatusBadge(selectedBonusType.is_active)}</div>
                                    </div>
                                </Col>
                                <Col md={12}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Properties</label>
                                        <div className="d-flex gap-2 flex-wrap">
                                            {selectedBonusType.is_taxable && (
                                                <Badge bg="info" className="fs-12">Taxable</Badge>
                                            )}
                                            {selectedBonusType.is_recurring && (
                                                <Badge bg="warning" className="fs-12">Recurring</Badge>
                                            )}
                                            {!selectedBonusType.is_taxable && !selectedBonusType.is_recurring && (
                                                <span className="text-muted">No special properties</span>
                                            )}
                                        </div>
                                    </div>
                                </Col>
                                {selectedBonusType.description && (
                                    <Col md={12}>
                                        <div className="mb-3">
                                            <label className="form-label text-muted">Description</label>
                                            <div>{selectedBonusType.description}</div>
                                        </div>
                                    </Col>
                                )}
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Created At</label>
                                        <div>{new Date(selectedBonusType.created_at).toLocaleString()}</div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Updated At</label>
                                        <div>{new Date(selectedBonusType.updated_at).toLocaleString()}</div>
                                    </div>
                                </Col>
                            </Row>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowViewModal(false)}>
                            Close
                        </AppButton>
                        {uiPermissions.canUpdate && selectedBonusType && (
                            <AppButton variant="primary" onClick={() => {
                                setShowViewModal(false);
                                handleEditClick(selectedBonusType);
                            }}>
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Bonus Type
                            </AppButton>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Delete Modal */}
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-2" />
                            Delete Bonus Type
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedBonusType && (
                            <div>
                                <div className="text-center mb-4">
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="fs-48 text-danger mb-3" />
                                    <h5>Are you sure you want to delete this bonus type?</h5>
                                    <p className="text-muted">
                                        This action cannot be undone. The bonus type &quot;<strong>{selectedBonusType.bonus_name}</strong>&quot; will be permanently deleted.
                                    </p>
                                </div>

                                <Alert variant="warning" className="d-flex align-items-center">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    <div>
                                        <strong>Warning:</strong> This bonus type cannot be deleted if it has been used in any bonus records.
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
                                    Delete Bonus Type
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Toggle Status Modal */}
                <Modal show={showToggleStatusModal} onHide={() => setShowToggleStatusModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className={selectedBonusType?.is_active ? "text-warning" : "text-success"}>
                            <IconifyIcon
                                icon={selectedBonusType?.is_active ? "solar:pause-broken" : "solar:play-broken"}
                                className="me-2"
                            />
                            {selectedBonusType?.is_active ? 'Deactivate' : 'Activate'} Bonus Type
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedBonusType && (
                            <div>
                                <div className="text-center mb-4">
                                    <IconifyIcon
                                        icon={selectedBonusType.is_active ? "solar:pause-circle-broken" : "solar:play-circle-broken"}
                                        className={`fs-48 mb-3 ${selectedBonusType.is_active ? 'text-warning' : 'text-success'}`}
                                    />
                                    <h5>
                                        Are you sure you want to {selectedBonusType.is_active ? 'deactivate' : 'activate'} this bonus type?
                                    </h5>
                                    <p className="text-muted">
                                        Bonus type: <strong>{selectedBonusType.bonus_name}</strong>
                                    </p>
                                </div>

                                <Alert
                                    variant={selectedBonusType.is_active ? "warning" : "info"}
                                    className="d-flex align-items-start"
                                >
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1" />
                                    <div>
                                        <strong>Note:</strong> {selectedBonusType.is_active
                                            ? 'Deactivating this bonus type will prevent it from being used in new bonus records.'
                                            : 'Activating this bonus type will make it available for use in bonus records.'}
                                    </div>
                                </Alert>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton
                            variant="secondary"
                            onClick={() => setShowToggleStatusModal(false)}
                            disabled={submitLoading}
                        >
                            Cancel
                        </AppButton>
                        <AppButton
                            variant={selectedBonusType?.is_active ? "warning" : "success"}
                            onClick={handleToggleStatusConfirm}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    {selectedBonusType?.is_active ? 'Deactivating...' : 'Activating...'}
                                </>
                            ) : (
                                <>
                                    <IconifyIcon
                                        icon={selectedBonusType?.is_active ? "solar:pause-broken" : "solar:play-broken"}
                                        className="me-1"
                                    />
                                    {selectedBonusType?.is_active ? 'Deactivate' : 'Activate'}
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

export default BonusTypePage;