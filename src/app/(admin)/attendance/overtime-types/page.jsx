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

const OvertimeTypePage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // States
    const [overtimeTypes, setOvertimeTypes] = useState([]);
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
    const [selectedOvertimeType, setSelectedOvertimeType] = useState(null);
    const [formData, setFormData] = useState({
        company: '',
        overtime_name: '',
        overtime_code: '',
        calculation_type: 'HOURLY',
        rate_multiplier: '1.50',
        is_active: true,
        is_taxable: true,
        description: ''
    });

    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Calculation type choices from model
    const CALCULATION_TYPE_CHOICES = [
        { value: 'HOURLY', label: 'Hourly Rate' },
        { value: 'DAILY', label: 'Daily Rate' },
        { value: 'MULTIPLIER', label: 'Salary Multiplier' }
    ];

    // ✅ PERMISSIONS
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('overtime-types', [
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


    // ==================== API FUNCTIONS ====================

    const fetchOvertimeTypes = useCallback(async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/overtime-types/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setOvertimeTypes(data || []);
            } else {
                throw new Error('Failed to fetch overtime types');
            }
        } catch (error) {
            // console.error('Error fetching overtime types:', error);
            showAlert('Failed to fetch overtime types', 'danger');
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN]);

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
                // Log to see the actual structure
                console.log('Companies API response:', data);

                // Adjust based on actual API response structure
                if (Array.isArray(data)) {
                    setCompanies(data);
                } else if (data.results && Array.isArray(data.results)) {
                    setCompanies(data.results);
                } else if (data.data && Array.isArray(data.data)) {
                    setCompanies(data.data);
                } else {
                    setCompanies([]);
                }
            }
        } catch (error) {
            console.error('Error fetching companies:', error);
            setCompanies([]);
        }
    }, [API_BASE_URL, API_TOKEN]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchOvertimeTypes();
            fetchCompanies();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchOvertimeTypes, fetchCompanies]);

    // Add these console.logs to debug:
    useEffect(() => {
        console.log('Companies in state:', companies);
        console.log('Overtime types in state:', overtimeTypes);
    }, [companies, overtimeTypes]);

    const createOvertimeType = async (overtimeTypeData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/overtime-types/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(overtimeTypeData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create overtime type');
        }

        return response.json();
    };

    const updateOvertimeType = async (id, overtimeTypeData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/overtime-types/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(overtimeTypeData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update overtime type');
        }

        return response.json();
    };

    const deleteOvertimeType = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/overtime-types/${id}/delete/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete overtime type');
        }
    };

    const toggleOvertimeTypeStatus = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/overtime-types/${id}/toggle-active/`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to toggle overtime type status');
        }

        return response.json();
    };

    // ==================== HELPER FUNCTIONS ====================

    const showAlert = (message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    };

    const resetForm = () => {
        setFormData({
            company: '',
            overtime_name: '',
            overtime_code: '',
            calculation_type: 'HOURLY',
            rate_multiplier: '1.50',
            is_active: true,
            is_taxable: true,
            description: ''
        });
        setFormErrors({});
        setSelectedOvertimeType(null);
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.company) {
            errors.company = 'Company is required';
        }
        if (!formData.overtime_name.trim()) {
            errors.overtime_name = 'Overtime name is required';
        }
        if (!formData.rate_multiplier || formData.rate_multiplier <= 0) {
            errors.rate_multiplier = 'Rate multiplier must be greater than 0';
        }
        if (formData.rate_multiplier > 10) {
            errors.rate_multiplier = 'Rate multiplier cannot exceed 10';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // ==================== MODAL HANDLERS ====================

    const handleCreateClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create overtime types', 'warning');
            return;
        }
        resetForm();
        setShowCreateModal(true);
    };

    const handleEditClick = async (overtimeType) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update overtime types', 'warning');
            return;
        }

        setSelectedOvertimeType(overtimeType);
        setFormData({
            company: overtimeType.company,
            overtime_name: overtimeType.overtime_name,
            overtime_code: overtimeType.overtime_code,
            calculation_type: overtimeType.calculation_type,
            rate_multiplier: overtimeType.rate_multiplier,
            is_active: overtimeType.is_active,
            is_taxable: overtimeType.is_taxable,
            description: overtimeType.description || ''
        });
        setFormErrors({});
        setShowEditModal(true);
    };

    const handleViewClick = (overtimeType) => {
        setSelectedOvertimeType(overtimeType);
        setShowViewModal(true);
    };

    const handleDeleteClick = (overtimeType) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete overtime types', 'warning');
            return;
        }
        setSelectedOvertimeType(overtimeType);
        setShowDeleteModal(true);
    };

    const handleToggleStatus = (overtimeType) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update overtime types', 'warning');
            return;
        }
        setSelectedOvertimeType(overtimeType);
        setShowToggleStatusModal(true);
    };

    const handleToggleStatusConfirm = async () => {
        setSubmitLoading(true);
        try {
            await toggleOvertimeTypeStatus(selectedOvertimeType.id);
            setShowToggleStatusModal(false);
            await fetchOvertimeTypes();
            showAlert(`Overtime type ${selectedOvertimeType.is_active ? 'deactivated' : 'activated'} successfully!`, 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedOvertimeType(null);
        }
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
            await createOvertimeType(formData);
            setShowCreateModal(false);
            resetForm();
            await fetchOvertimeTypes();
            showAlert('Overtime type created successfully!', 'success');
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
            await updateOvertimeType(selectedOvertimeType.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchOvertimeTypes();
            showAlert('Overtime type updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        setSubmitLoading(true);
        try {
            await deleteOvertimeType(selectedOvertimeType.id);
            setShowDeleteModal(false);
            await fetchOvertimeTypes();
            showAlert('Overtime type deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedOvertimeType(null);
        }
    };

    // ==================== COMPUTED VALUES ====================

    const filteredOvertimeTypes = useMemo(() => {
        return overtimeTypes.filter(overtimeType => {
            const matchesSearch = searchTerm === '' ||
                overtimeType.overtime_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                overtimeType.overtime_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                overtimeType.company_name?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCompany = companyFilter === '' || overtimeType.company.toString() === companyFilter;
            const matchesStatus = statusFilter === '' ||
                (statusFilter === 'active' && overtimeType.is_active) ||
                (statusFilter === 'inactive' && !overtimeType.is_active);
            const matchesCalculationType = calculationTypeFilter === '' || overtimeType.calculation_type === calculationTypeFilter;

            return matchesSearch && matchesCompany && matchesStatus && matchesCalculationType;
        });
    }, [overtimeTypes, searchTerm, companyFilter, statusFilter, calculationTypeFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredOvertimeTypes.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentOvertimeTypes = filteredOvertimeTypes.slice(startIndex, endIndex);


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
            'HOURLY': 'primary',
            'DAILY': 'info',
            'MULTIPLIER': 'warning'
        };
        const choice = CALCULATION_TYPE_CHOICES.find(c => c.value === calculationType);
        return <Badge bg={colors[calculationType] || 'secondary'} className="fs-12">{choice?.label || calculationType}</Badge>;
    };

    // Loading states
    if (permissionsLoading) {
        return (
            <>
                <PageTitle title="Overtime Types Management" />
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
                <PageTitle title="Overtime Types Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <Spinner animation="border" variant="primary" />
                                    <span className="ms-2">Loading overtime types...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="overtime-types" requiredAction="view">
            <>
                <PageTitle title="Overtime Types Management" />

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
                                <IconifyIcon icon="solar:clock-circle-broken" className="text-primary fs-24 mb-2" />
                                <h4 className="mb-1 text-primary">{overtimeTypes.length}</h4>
                                <p className="text-muted mb-0 fs-12">Total Overtime Types</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-success bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:check-circle-broken" className="text-success fs-24 mb-2" />
                                <h4 className="mb-1 text-success">{overtimeTypes.filter(ot => ot.is_active).length}</h4>
                                <p className="text-muted mb-0 fs-12">Active Types</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-warning bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:buildings-2-broken" className="text-warning fs-24 mb-2" />
                                <h4 className="mb-1 text-warning">{new Set(overtimeTypes.map(ot => ot.company)).size}</h4>
                                <p className="text-muted mb-0 fs-12">Companies</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-info bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:calculator-minimalistic-broken" className="text-info fs-24 mb-2" />
                                <h4 className="mb-1 text-info">{overtimeTypes.length > 0 ? Math.max(...overtimeTypes.map(ot => ot.rate_multiplier)).toFixed(1) : '0'}x</h4>
                                <p className="text-muted mb-0 fs-12">Highest Multiplier</p>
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
                                        Overtime Types
                                        {uiPermissions.isReadOnly && (
                                            <Badge bg="secondary" className="ms-2">
                                                <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                                Read Only
                                            </Badge>
                                        )}
                                    </CardTitle>
                                    <div className="d-flex gap-2">
                                        {uiPermissions.canCreate && (
                                            <AppButton variant="primary" size="sm" onClick={handleCreateClick}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Create Overtime Type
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
                                                placeholder="Search overtime types..."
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
                                            Showing {filteredOvertimeTypes.length} of {overtimeTypes.length} overtime types
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {companyFilter && <span className="ms-1">• Company: {companies.find(c => c.id.toString() === companyFilter)?.name}</span>}
                                            {calculationTypeFilter && <span className="ms-1">• Type: {CALCULATION_TYPE_CHOICES.find(c => c.value === calculationTypeFilter)?.label}</span>}
                                            {statusFilter && <span className="ms-1">• Status: {statusFilter}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentOvertimeTypes.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:clock-circle-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Overtime Types Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredOvertimeTypes.length === 0 && overtimeTypes.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "Get started by creating overtime types for payroll calculation"
                                            }
                                        </p>
                                        {filteredOvertimeTypes.length === 0 && overtimeTypes.length > 0 ? (
                                            <AppButton variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </AppButton>
                                        ) : (
                                            <>
                                                {uiPermissions.canCreate && (
                                                    <AppButton variant="primary" onClick={handleCreateClick}>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Create Overtime Type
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
                                                    <th>Overtime Type</th>
                                                    <th>Company</th>
                                                    <th>Calculation Type</th>
                                                    <th>Rate Multiplier</th>
                                                    <th>Status</th>
                                                    <th>Taxable</th>
                                                    <th style={{ width: '200px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentOvertimeTypes.map((overtimeType, idx) => (
                                                    <tr key={overtimeType.id}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon icon="solar:clock-circle-broken" className="text-primary fs-18" />
                                                                </div>
                                                                <div>
                                                                    <span className="text-dark fw-medium fs-15">
                                                                        {overtimeType.overtime_name}
                                                                    </span>
                                                                    <small className="text-muted d-block">
                                                                        Code: {overtimeType.overtime_code}
                                                                    </small>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <span className="fw-medium text-dark">
                                                                {overtimeType.company_name}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            {getCalculationTypeBadge(overtimeType.calculation_type)}
                                                        </td>
                                                        <td>
                                                            <div className="fw-medium text-dark">
                                                                {overtimeType.rate_multiplier}x
                                                            </div>
                                                        </td>
                                                        <td>
                                                            {getStatusBadge(overtimeType.is_active)}
                                                        </td>
                                                        <td>
                                                            <Badge bg={overtimeType.is_taxable ? 'warning' : 'light'} text={overtimeType.is_taxable ? 'dark' : 'muted'} className="fs-12">
                                                                {overtimeType.is_taxable ? 'Taxable' : 'Non-Taxable'}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1 flex-wrap align-items-center">
                                                                <AppButton
                                                                    variant="light"
                                                                    onClick={() => handleViewClick(overtimeType)}
                                                                    className="d-flex align-items-center"
                                                                    title="View overtime type details"
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" />
                                                                </AppButton>
                                                                {uiPermissions.canUpdate && (
                                                                    <>

                                                                        <AppButton
                                                                            variant="soft-primary"
                                                                            onClick={() => handleEditClick(overtimeType)}
                                                                            className="d-flex align-items-center"
                                                                            title="Edit overtime type"
                                                                        >
                                                                            <IconifyIcon icon="solar:pen-2-broken" />
                                                                        </AppButton>
                                                                        <AppButton
                                                                            variant="soft-warning"
                                                                            onClick={() => handleToggleStatus(overtimeType)}
                                                                            className="d-flex align-items-center"
                                                                            title={overtimeType.is_active ? 'Deactivate overtime type' : 'Activate overtime type'}
                                                                        >
                                                                            <IconifyIcon icon={overtimeType.is_active ? "solar:pause-broken" : "solar:play-broken"} />
                                                                        </AppButton>
                                                                    </>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <AppButton
                                                                        variant="soft-danger"
                                                                        onClick={() => handleDeleteClick(overtimeType)}
                                                                        className="d-flex align-items-center"
                                                                        title="Delete overtime type"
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredOvertimeTypes.length)} of {filteredOvertimeTypes.length} overtime types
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

                {/* Create Overtime Type Modal */}
                <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Create Overtime Type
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
                                    <Form.Label>Overtime Name <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="overtime_name"
                                        value={formData.overtime_name}
                                        onChange={handleInputChange}
                                        placeholder="e.g., Regular Overtime"
                                        isInvalid={!!formErrors.overtime_name}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.overtime_name}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Overtime Code</Form.Label>
                                    {/* Derived from the name by the server and read-only
                                        on the serializer — anything typed here was sent
                                        and silently discarded, so the operator saw a
                                        different code than the one they entered. */}
                                    <Form.Control
                                        type="text"
                                        name="overtime_code"
                                        value={formData.overtime_code}
                                        placeholder="Generated from the overtime name"
                                        readOnly
                                        disabled
                                    />
                                    <Form.Text className="text-muted">
                                        Generated from the overtime name, and kept unique within the company.
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Calculation Type <span className="text-danger">*</span></Form.Label>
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
                                    <Form.Label>Rate Multiplier <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="rate_multiplier"
                                        value={formData.rate_multiplier}
                                        onChange={handleInputChange}
                                        placeholder="1.50"
                                        step="0.01"
                                        min="0"
                                        max="10"
                                        isInvalid={!!formErrors.rate_multiplier}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.rate_multiplier}
                                    </Form.Control.Feedback>
                                    <Form.Text className="text-muted">
                                        e.g., 1.5 for time and a half
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Description</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={3}
                                        name="description"
                                        value={formData.description}
                                        onChange={handleInputChange}
                                        placeholder="Optional description"
                                    />
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Check
                                        type="switch"
                                        name="is_active"
                                        checked={formData.is_active}
                                        onChange={handleInputChange}
                                        label="Active"
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Check
                                        type="switch"
                                        name="is_taxable"
                                        checked={formData.is_taxable}
                                        onChange={handleInputChange}
                                        label="Taxable"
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
                                    Create Overtime Type
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Edit Modal - Similar structure as Create */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Overtime Type
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {/* Same form structure as create modal */}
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
                                    <Form.Label>Overtime Name <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="overtime_name"
                                        value={formData.overtime_name}
                                        onChange={handleInputChange}
                                        placeholder="e.g., Regular Overtime"
                                        isInvalid={!!formErrors.overtime_name}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.overtime_name}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Overtime Code</Form.Label>
                                    {/* Derived from the name by the server and read-only
                                        on the serializer — anything typed here was sent
                                        and silently discarded, so the operator saw a
                                        different code than the one they entered. */}
                                    <Form.Control
                                        type="text"
                                        name="overtime_code"
                                        value={formData.overtime_code}
                                        placeholder="Generated from the overtime name"
                                        readOnly
                                        disabled
                                    />
                                    <Form.Text className="text-muted">
                                        Generated from the overtime name, and kept unique within the company.
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Calculation Type <span className="text-danger">*</span></Form.Label>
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
                                    <Form.Label>Rate Multiplier <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="rate_multiplier"
                                        value={formData.rate_multiplier}
                                        onChange={handleInputChange}
                                        placeholder="1.50"
                                        step="0.01"
                                        min="0"
                                        max="10"
                                        isInvalid={!!formErrors.rate_multiplier}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.rate_multiplier}
                                    </Form.Control.Feedback>
                                    <Form.Text className="text-muted">
                                        e.g., 1.5 for time and a half
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Description</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={3}
                                        name="description"
                                        value={formData.description}
                                        onChange={handleInputChange}
                                        placeholder="Optional description"
                                    />
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Check
                                        type="switch"
                                        name="is_active"
                                        checked={formData.is_active}
                                        onChange={handleInputChange}
                                        label="Active"
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Check
                                        type="switch"
                                        name="is_taxable"
                                        checked={formData.is_taxable}
                                        onChange={handleInputChange}
                                        label="Taxable"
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
                                    Update Overtime Type
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* View Overtime Type Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Overtime Type Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedOvertimeType && (
                            <div className="row">
                                <div className="col-md-6">
                                    <h6 className="mb-3">Basic Information</h6>
                                    <div className="mb-3">
                                        <small className="text-muted">Overtime Name:</small>
                                        <div className="fw-medium">{selectedOvertimeType.overtime_name}</div>
                                    </div>
                                    <div className="mb-3">
                                        <small className="text-muted">Overtime Code:</small>
                                        <div className="fw-medium">{selectedOvertimeType.overtime_code}</div>
                                    </div>
                                    <div className="mb-3">
                                        <small className="text-muted">Company:</small>
                                        <div className="fw-medium">{selectedOvertimeType.company_name}</div>
                                    </div>
                                    <div className="mb-3">
                                        <small className="text-muted">Calculation Type:</small>
                                        <div className="fw-medium">
                                            {getCalculationTypeBadge(selectedOvertimeType.calculation_type)}
                                        </div>
                                    </div>
                                </div>
                                <div className="col-md-6">
                                    <h6 className="mb-3">Configuration</h6>
                                    <div className="mb-3">
                                        <small className="text-muted">Rate Multiplier:</small>
                                        <div className="fw-medium">{selectedOvertimeType.rate_multiplier}x</div>
                                    </div>
                                    <div className="mb-3">
                                        <small className="text-muted">Status:</small>
                                        <div className="fw-medium">
                                            {getStatusBadge(selectedOvertimeType.is_active)}
                                        </div>
                                    </div>
                                    <div className="mb-3">
                                        <small className="text-muted">Taxable:</small>
                                        <div className="fw-medium">
                                            <Badge bg={selectedOvertimeType.is_taxable ? 'warning' : 'light'} text={selectedOvertimeType.is_taxable ? 'dark' : 'muted'} className="fs-12">
                                                {selectedOvertimeType.is_taxable ? 'Taxable' : 'Non-Taxable'}
                                            </Badge>
                                        </div>
                                    </div>
                                    {selectedOvertimeType.description && (
                                        <div className="mb-3">
                                            <small className="text-muted">Description:</small>
                                            <div className="fw-medium">{selectedOvertimeType.description}</div>
                                        </div>
                                    )}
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
                                handleEditClick(selectedOvertimeType);
                            }}>
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Overtime Type
                            </AppButton>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Delete Confirmation Modal */}
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-2" />
                            Delete Overtime Type
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedOvertimeType && (
                            <>
                                <div className="text-center mb-3">
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="text-warning fs-48 mb-3" />
                                    <h5>Are you sure?</h5>
                                    <p className="text-muted">
                                        This action will permanently delete the overtime type &quot;{selectedOvertimeType.overtime_name}&quot;.
                                        This action cannot be undone.
                                    </p>
                                </div>
                                <div className="bg-light rounded p-3">
                                    <h6 className="mb-2">Overtime Type Details:</h6>
                                    <div className="row">
                                        <div className="col-6">
                                            <small className="text-muted">Name:</small>
                                            <div className="fw-medium">{selectedOvertimeType.overtime_name}</div>
                                        </div>
                                        <div className="col-6">
                                            <small className="text-muted">Code:</small>
                                            <div className="fw-medium">{selectedOvertimeType.overtime_code}</div>
                                        </div>
                                        <div className="col-6 mt-2">
                                            <small className="text-muted">Company:</small>
                                            <div className="fw-medium">{selectedOvertimeType.company_name}</div>
                                        </div>
                                        <div className="col-6 mt-2">
                                            <small className="text-muted">Rate Multiplier:</small>
                                            <div className="fw-medium">{selectedOvertimeType.rate_multiplier}x</div>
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
                                    Delete Overtime Type
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Toggle Status Modal */}
                <Modal show={showToggleStatusModal} onHide={() => setShowToggleStatusModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className={selectedOvertimeType?.is_active ? "text-warning" : "text-success"}>
                            <IconifyIcon
                                icon={selectedOvertimeType?.is_active ? "solar:pause-broken" : "solar:play-broken"}
                                className="me-2"
                            />
                            {selectedOvertimeType?.is_active ? 'Deactivate' : 'Activate'} Overtime Type
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedOvertimeType && (
                            <div>
                                <div className="text-center mb-4">
                                    <IconifyIcon
                                        icon={selectedOvertimeType.is_active ? "solar:pause-circle-broken" : "solar:play-circle-broken"}
                                        className={`fs-48 mb-3 ${selectedOvertimeType.is_active ? 'text-warning' : 'text-success'}`}
                                    />
                                    <h5>
                                        Are you sure you want to {selectedOvertimeType.is_active ? 'deactivate' : 'activate'} this overtime type?
                                    </h5>
                                    <p className="text-muted">
                                        Overtime type: <strong>{selectedOvertimeType.overtime_name}</strong>
                                    </p>
                                </div>

                                <Alert
                                    variant={selectedOvertimeType.is_active ? "warning" : "info"}
                                    className="d-flex align-items-start"
                                >
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1" />
                                    <div>
                                        <strong>Note:</strong> {selectedOvertimeType.is_active
                                            ? 'Deactivating this overtime type will prevent it from being used in new overtime records.'
                                            : 'Activating this overtime type will make it available for use in overtime records.'}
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
                            variant={selectedOvertimeType?.is_active ? "warning" : "success"}
                            onClick={handleToggleStatusConfirm}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    {selectedOvertimeType?.is_active ? 'Deactivating...' : 'Activating...'}
                                </>
                            ) : (
                                <>
                                    <IconifyIcon
                                        icon={selectedOvertimeType?.is_active ? "solar:pause-broken" : "solar:play-broken"}
                                        className="me-1"
                                    />
                                    {selectedOvertimeType?.is_active ? 'Deactivate' : 'Activate'}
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

export default OvertimeTypePage;