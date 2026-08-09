'use client';
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import PageTitle from '@/components/ui/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, ProgressBar } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/utils/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import { secureTokenManager } from '@/utils/secureTokenManager';

const PayPeriodManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // Basic States
    const [payPeriods, setPayPeriods] = useState([]);
    const [activePeriods, setActivePeriods] = useState([]);
    const [currentPeriod, setCurrentPeriod] = useState(null);
    const [companies, setCompanies] = useState([]);
    const [statusChoices, setStatusChoices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [companyFilter, setCompanyFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal states
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showStatusModal, setShowStatusModal] = useState(false);
    const [showGenerateModal, setShowGenerateModal] = useState(false);
    const [showBulkStatusModal, setShowBulkStatusModal] = useState(false);
    const [showActivePeriodsModal, setShowActivePeriodsModal] = useState(false);
    const [showCurrentPeriodModal, setShowCurrentPeriodModal] = useState(false);

    const [showCompanySelectionModal, setShowCompanySelectionModal] = useState(false);
    const [selectedCompanyForCurrent, setSelectedCompanyForCurrent] = useState('');

    // Form states
    const [selectedPeriod, setSelectedPeriod] = useState(null);
    const [selectedPeriods, setSelectedPeriods] = useState([]);
    const [formData, setFormData] = useState({
        company: '',
        period_name: '',
        start_date: '',
        end_date: '',
        payment_date: '',
        status: 'OPEN'
    });
    const [generateData, setGenerateData] = useState({
        company_id: '',
        start_date: '',
        periods_count: 12
    });
    const [bulkStatusData, setBulkStatusData] = useState({
        status: ''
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
    } = usePagePermissions('pay-period', ['view', 'create', 'update', 'delete']);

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

    const fetchPayPeriods = useCallback(async () => {
        try {
            setLoading(true);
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
            } else {
                throw new Error('Failed to fetch pay periods');
            }
        } catch (error) {
            // console.error('Error fetching pay periods:', error);
            showAlert('Failed to fetch pay periods', 'danger');
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchPayPeriodById = async (id) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/pay-periods/${id}/fetch-pay-period/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                return await response.json();
            } else {
                throw new Error('Failed to fetch pay period');
            }
        } catch (error) {
            // console.error('Error fetching pay period by ID:', error);
            throw error;
        }
    };

    const fetchActivePeriods = async (companyId = null) => {
        try {
            let url = `${API_BASE_URL}/api/service_payroll/pay-periods/active-periods/`;
            if (companyId) {
                url += `?company_id=${companyId}`;
            }

            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setActivePeriods(data);
                return data;
            } else {
                throw new Error('Failed to fetch active periods');
            }
        } catch (error) {
            // console.error('Error fetching active periods:', error);
            throw error;
        }
    };

    const fetchCurrentPeriod = async (companyId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/pay-periods/current-period/?company_id=${companyId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setCurrentPeriod(data);
                return data;
            } else {
                throw new Error('Failed to fetch current period');
            }
        } catch (error) {
            // console.error('Error fetching current period:', error);
            throw error;
        }
    };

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

    const fetchStatusChoices = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/pay-periods/status-choices/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setStatusChoices(data.choices);
            }
        } catch (error) {
            // console.error('Error fetching status choices:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchPayPeriods();
            fetchCompanies();
            fetchStatusChoices();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchPayPeriods, fetchCompanies, fetchStatusChoices]);

    const createPayPeriod = async (periodData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/pay-periods/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(periodData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create pay period');
        }

        return response.json();
    };

    const updatePayPeriod = async (id, periodData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/pay-periods/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(periodData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update pay period');
        }

        return response.json();
    };

    const partialUpdatePayPeriod = async (id, periodData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/pay-periods/${id}/partial-update/`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(periodData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update pay period');
        }

        return response.json();
    };

    const deletePayPeriod = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/pay-periods/${id}/delete/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete pay period');
        }
    };

    const updatePayPeriodStatus = async (id, status) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/pay-periods/${id}/update-status/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify({ status }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update status');
        }

        return response.json();
    };

    const generatePayPeriods = async (generateData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/pay-periods/generate-periods/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(generateData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to generate pay periods');
        }

        return response.json();
    };

    const bulkStatusUpdate = async (periodIds, status) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/pay-periods/bulk-status-update/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify({
                period_ids: periodIds,
                status: status
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update status');
        }

        return response.json();
    };

    // ==================== HELPER FUNCTIONS ====================

    const resetForm = () => {
        setFormData({
            company: '',
            period_name: '',
            start_date: '',
            end_date: '',
            payment_date: '',
            status: 'OPEN'
        });
        setFormErrors({});
        setSelectedPeriod(null);
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.company) {
            errors.company = 'Company is required';
        }
        if (!formData.period_name) {
            errors.period_name = 'Period name is required';
        }
        if (!formData.start_date) {
            errors.start_date = 'Start date is required';
        }
        if (!formData.end_date) {
            errors.end_date = 'End date is required';
        }
        if (!formData.payment_date) {
            errors.payment_date = 'Payment date is required';
        }

        if (formData.start_date && formData.end_date && formData.start_date > formData.end_date) {
            errors.end_date = 'End date cannot be before start date';
        }

        if (formData.end_date && formData.payment_date && formData.payment_date < formData.end_date) {
            errors.payment_date = 'Payment date should be after end date';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // ==================== MODAL HANDLERS ====================

    const handleAddClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create pay periods', 'warning');
            return;
        }
        resetForm();
        setShowAddModal(true);
    };

    const handleEditClick = (period) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update pay periods', 'warning');
            return;
        }
        setSelectedPeriod(period);
        setFormData({
            company: period.company || '',
            period_name: period.period_name || '',
            start_date: period.start_date || '',
            end_date: period.end_date || '',
            payment_date: period.payment_date || '',
            status: period.status || 'OPEN'
        });
        setFormErrors({});
        setShowEditModal(true);
    };

    const handleViewClick = (period) => {
        setSelectedPeriod(period);
        setShowViewModal(true);
    };

    const handleDeleteClick = (period) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete pay periods', 'warning');
            return;
        }
        setSelectedPeriod(period);
        setShowDeleteModal(true);
    };

    const handleStatusClick = (period) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update pay period status', 'warning');
            return;
        }
        setSelectedPeriod(period);
        setShowStatusModal(true);
    };

    const handleGenerateClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to generate pay periods', 'warning');
            return;
        }
        setGenerateData({
            company_id: '',
            start_date: '',
            periods_count: 12
        });
        setShowGenerateModal(true);
    };

    const handleBulkStatusClick = () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update pay period status', 'warning');
            return;
        }
        if (selectedPeriods.length === 0) {
            showAlert('Please select pay periods to update', 'warning');
            return;
        }
        setBulkStatusData({ status: '' });
        setShowBulkStatusModal(true);
    };

    const handleViewActivePeriodsClick = async () => {
        try {
            await fetchActivePeriods(companyFilter);
            setShowActivePeriodsModal(true);
        } catch (error) {
            showAlert(error.message, 'danger');
        }
    };

    const handleViewCurrentPeriodClick = () => {
        setSelectedCompanyForCurrent('');
        setShowCompanySelectionModal(true);
    };

    const handleCompanyCurrentSubmit = async () => {
        if (!selectedCompanyForCurrent) {
            showAlert('Please select a company', 'warning');
            return;
        }

        setShowCompanySelectionModal(false);

        try {
            await fetchCurrentPeriod(selectedCompanyForCurrent);
            setShowCurrentPeriodModal(true);
        } catch (error) {
            showAlert(error.message, 'danger');
        }
    };

    const handleFilterByStatus = (status) => {
        setStatusFilter(status);
    };

    const handleFilterByCompany = (companyId) => {
        setCompanyFilter(companyId);
    };

    // Form submit handlers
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

    const handleAddSubmit = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await createPayPeriod(formData);
            setShowAddModal(false);
            resetForm();
            await fetchPayPeriods();
            showAlert('Pay period created successfully!', 'success');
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
            await updatePayPeriod(selectedPeriod.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchPayPeriods();
            showAlert('Pay period updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        setSubmitLoading(true);
        try {
            await deletePayPeriod(selectedPeriod.id);
            setShowDeleteModal(false);
            await fetchPayPeriods();
            showAlert('Pay period deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedPeriod(null);
        }
    };

    const handleStatusUpdate = async (newStatus) => {
        setSubmitLoading(true);
        try {
            await updatePayPeriodStatus(selectedPeriod.id, newStatus);
            setShowStatusModal(false);
            await fetchPayPeriods();
            showAlert('Status updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleGenerateSubmit = async () => {
        if (!generateData.company_id || !generateData.start_date) {
            showAlert('Please fill all required fields', 'warning');
            return;
        }

        setSubmitLoading(true);
        try {
            const result = await generatePayPeriods(generateData);
            setShowGenerateModal(false);
            await fetchPayPeriods();
            showAlert(`${result.message}`, 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleBulkStatusSubmit = async () => {
        if (!bulkStatusData.status) {
            showAlert('Please select a status', 'warning');
            return;
        }

        setSubmitLoading(true);
        try {
            await bulkStatusUpdate(selectedPeriods, bulkStatusData.status);
            setShowBulkStatusModal(false);
            setSelectedPeriods([]);
            await fetchPayPeriods();
            showAlert('Status updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    // ==================== COMPUTED VALUES ====================

    const filteredPeriods = useMemo(() => {
        return payPeriods.filter(period => {
            const matchesSearch = searchTerm === '' ||
                period.period_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                period.company_name?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCompany = companyFilter === '' || period.company == companyFilter;
            const matchesStatus = statusFilter === '' || period.status === statusFilter;

            return matchesSearch && matchesCompany && matchesStatus;
        });
    }, [payPeriods, searchTerm, companyFilter, statusFilter]);

    const filterOptions = useMemo(() => {
        const companyNames = [...new Set(payPeriods.map(period => period.company_name).filter(Boolean))];
        return { companyNames };
    }, [payPeriods]);

    // Pagination
    const totalPages = Math.ceil(filteredPeriods.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentPeriods = filteredPeriods.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, companyFilter, statusFilter]);

    const clearFilters = () => {
        setSearchTerm('');
        setCompanyFilter('');
        setStatusFilter('');
        setCurrentPage(1);
        // fetchPayPeriods(); // Reset to all periods
    };

    const getStatusBadge = (status) => {
        const statusConfig = {
            'OPEN': { bg: 'success', text: 'Open' },
            'PROCESSING': { bg: 'warning', text: 'Processing' },
            'CLOSED': { bg: 'secondary', text: 'Closed' },
            'FINALIZED': { bg: 'primary', text: 'Finalized' }
        };

        const config = statusConfig[status] || { bg: 'secondary', text: status };
        return <Badge bg={config.bg} className="fs-12">{config.text}</Badge>;
    };

    const formatDate = (dateString) => {
        if (!dateString) return '-';
        return new Date(dateString).toLocaleDateString();
    };

    const getDaysCount = (startDate, endDate) => {
        if (!startDate || !endDate) return 0;
        const start = new Date(startDate);
        const end = new Date(endDate);
        return Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
    };

    // Loading states
    if (permissionsLoading) {
        return (
            <>
                <PageTitle title="Pay Period Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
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
                <PageTitle title="Pay Period Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading pay periods...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="pay-period" requiredAction="view">
            <>
                <PageTitle title="Pay Period Management" />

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

                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader className="border-bottom">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <CardTitle as={'h4'} className="mb-0">Pay Periods</CardTitle>
                                    <div className="d-flex gap-2">
                                        <AppButton variant="outline-info" size="sm" onClick={handleViewActivePeriodsClick}>
                                            <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                            Active Periods
                                        </AppButton>
                                        <AppButton variant="outline-success" size="sm" onClick={handleViewCurrentPeriodClick}>
                                            <IconifyIcon icon="solar:clock-circle-broken" className="me-1" />
                                            Current Period
                                        </AppButton>
                                        {uiPermissions.canCreate && (
                                            <>
                                                <AppButton variant="outline-primary" size="sm" onClick={handleGenerateClick}>
                                                    <IconifyIcon icon="solar:calendar-add-broken" className="me-1" />
                                                    Generate Periods
                                                </AppButton>
                                                <AppButton variant="primary" size="sm" onClick={handleAddClick}>
                                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                    Add Period
                                                </AppButton>
                                            </>
                                        )}
                                        {uiPermissions.canUpdate && selectedPeriods.length > 0 && (
                                            <AppButton variant="warning" size="sm" onClick={handleBulkStatusClick}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Update Status ({selectedPeriods.length})
                                            </AppButton>
                                        )}
                                    </div>
                                </div>

                                {/* Search and Filters */}
                                <Row className="g-3">
                                    <Col md={5}>
                                        <InputGroup>
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-broken" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search periods..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Select
                                            value={companyFilter}
                                            onChange={(e) => handleFilterByCompany(e.target.value)}
                                        >
                                            <option value="">All Companies</option>
                                            {companies.map(company => (
                                                <option key={company.id} value={company.id}>{company.name}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={statusFilter}
                                            onChange={(e) => handleFilterByStatus(e.target.value)}
                                        >
                                            <option value="">All Status</option>
                                            {statusChoices.map(choice => (
                                                <option key={choice.value} value={choice.value}>{choice.label}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <AppButton
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                            disabled={!searchTerm && !companyFilter && !statusFilter}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear
                                        </AppButton>
                                    </Col>

                                </Row>

                                {/* Filter Summary */}
                                {(searchTerm || companyFilter || statusFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredPeriods.length} of {payPeriods.length} pay periods
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {companyFilter && <span className="ms-1">• Company: {companies.find(c => c.id == companyFilter)?.name || companyFilter}</span>}
                                            {statusFilter && <span className="ms-1">• Status: {statusChoices.find(s => s.value === statusFilter)?.label || statusFilter}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentPeriods.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:calendar-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Pay Periods Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredPeriods.length === 0 && payPeriods.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "Get started by creating pay periods for your companies"
                                            }
                                        </p>
                                        {filteredPeriods.length === 0 && payPeriods.length > 0 ? (
                                            <AppButton variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </AppButton>
                                        ) : (
                                            <>
                                                {uiPermissions.canCreate && (
                                                    <div className="d-flex gap-2 justify-content-center">
                                                        <AppButton variant="outline-primary" onClick={handleGenerateClick}>
                                                            <IconifyIcon icon="solar:calendar-add-broken" className="me-1" />
                                                            Generate Periods
                                                        </AppButton>
                                                        <AppButton variant="primary" onClick={handleAddClick}>
                                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                            Add Period
                                                        </AppButton>
                                                    </div>
                                                )}
                                            </>
                                        )}
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th style={{ width: '30px' }}>
                                                        <Form.Check
                                                            type="checkbox"
                                                            checked={selectedPeriods.length === currentPeriods.length && currentPeriods.length > 0}
                                                            onChange={(e) => {
                                                                if (e.target.checked) {
                                                                    setSelectedPeriods(currentPeriods.map(p => p.id));
                                                                } else {
                                                                    setSelectedPeriods([]);
                                                                }
                                                            }}
                                                        />
                                                    </th>
                                                    <th style={{ width: '50px' }}>#</th>
                                                    <th>Period</th>
                                                    <th>Company</th>
                                                    <th>Duration</th>
                                                    <th>Payment Date</th>
                                                    <th>Status</th>
                                                    <th style={{ width: '150px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentPeriods.map((period, idx) => (
                                                    <tr key={period.id}>
                                                        <td>
                                                            <Form.Check
                                                                type="checkbox"
                                                                checked={selectedPeriods.includes(period.id)}
                                                                onChange={(e) => {
                                                                    if (e.target.checked) {
                                                                        setSelectedPeriods([...selectedPeriods, period.id]);
                                                                    } else {
                                                                        setSelectedPeriods(selectedPeriods.filter(id => id !== period.id));
                                                                    }
                                                                }}
                                                            />
                                                        </td>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon icon="solar:calendar-broken" className="text-primary fs-18" />
                                                                </div>
                                                                <div>
                                                                    <span className="text-dark fw-medium fs-15">
                                                                        {period.period_name}
                                                                    </span>
                                                                    <small className="text-muted d-block">
                                                                        {getDaysCount(period.start_date, period.end_date)} days
                                                                    </small>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <span className="text-muted">
                                                                {period.company_name}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <div>
                                                                <small className="text-muted">
                                                                    {formatDate(period.start_date)} - {formatDate(period.end_date)}
                                                                </small>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <span className="text-muted">
                                                                {formatDate(period.payment_date)}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <button
                                                                className="btn btn-link p-0 border-0"
                                                                onClick={() => handleStatusClick(period)}
                                                                disabled={!uiPermissions.canUpdate}
                                                                style={{ textDecoration: 'none' }}
                                                            >
                                                                {getStatusBadge(period.status)}
                                                            </button>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <AppButton
                                                                    variant="light"
                                                                    size="sm"
                                                                    title="View Period"
                                                                    onClick={() => handleViewClick(period)}
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" className="align-middle fs-16" />
                                                                </AppButton>
                                                                {uiPermissions.canUpdate && (
                                                                    <AppButton
                                                                        variant="soft-primary"
                                                                        size="sm"
                                                                        title="Edit Period"
                                                                        onClick={() => handleEditClick(period)}
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" className="align-middle fs-16" />
                                                                    </AppButton>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <AppButton
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        title="Delete Period"
                                                                        onClick={() => handleDeleteClick(period)}
                                                                        disabled={period.status !== 'OPEN'}
                                                                    >
                                                                        <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="align-middle fs-16" />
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredPeriods.length)} of {filteredPeriods.length} periods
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

                {/* Active Periods Modal */}
                <Modal show={showActivePeriodsModal} onHide={() => setShowActivePeriodsModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                            Active Pay Periods
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {activePeriods.length === 0 ? (
                            <div className="text-center py-4">
                                <IconifyIcon icon="solar:calendar-broken" className="fs-48 text-muted mb-3" />
                                <h6 className="text-muted">No Active Periods Found</h6>
                                <p className="text-muted mb-0">All pay periods are either closed or finalized.</p>
                            </div>
                        ) : (
                            <div className="table-responsive">
                                <table className="table table-sm mb-0">
                                    <thead>
                                        <tr>
                                            <th>Period Name</th>
                                            <th>Company</th>
                                            <th>Duration</th>
                                            <th>Payment Date</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {activePeriods.map((period, idx) => (
                                            <tr key={period.id}>
                                                <td className="fw-medium">{period.period_name}</td>
                                                <td>{period.company_name}</td>
                                                <td>
                                                    <small>
                                                        {formatDate(period.start_date)} - {formatDate(period.end_date)}
                                                    </small>
                                                </td>
                                                <td>{formatDate(period.payment_date)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowActivePeriodsModal(false)}>
                            Close
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                <Modal show={showCompanySelectionModal} onHide={() => setShowCompanySelectionModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:buildings-broken" className="me-2" />
                            Select Company for Current Period
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form.Group className="mb-3">
                            <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                            <Form.Select
                                value={selectedCompanyForCurrent}
                                onChange={(e) => setSelectedCompanyForCurrent(e.target.value)}
                            >
                                <option value="">Select a company</option>
                                {companies.map(company => (
                                    <option key={company.id} value={company.id}>
                                        {company.name}
                                    </option>
                                ))}
                            </Form.Select>
                            <Form.Text className="text-muted">
                                Select a company to view its current pay period
                            </Form.Text>
                        </Form.Group>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowCompanySelectionModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={handleCompanyCurrentSubmit}
                            disabled={!selectedCompanyForCurrent}
                        >
                            <IconifyIcon icon="solar:clock-circle-broken" className="me-1" />
                            View Current Period
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Current Period Modal */}
                <Modal show={showCurrentPeriodModal} onHide={() => setShowCurrentPeriodModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:clock-circle-broken" className="me-2" />
                            Current Pay Period - {companies.find(c => c.id == selectedCompanyForCurrent)?.name || 'Company'}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {currentPeriod ? (
                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Period Name</label>
                                        <p className="text-muted mb-0">{currentPeriod.period_name}</p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Company</label>
                                        <p className="text-muted mb-0">{currentPeriod.company_name}</p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Status</label>
                                        <div>{getStatusBadge(currentPeriod.status)}</div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Start Date</label>
                                        <p className="text-muted mb-0">{formatDate(currentPeriod.start_date)}</p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">End Date</label>
                                        <p className="text-muted mb-0">{formatDate(currentPeriod.end_date)}</p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Payment Date</label>
                                        <p className="text-muted mb-0">{formatDate(currentPeriod.payment_date)}</p>
                                    </div>
                                </Col>
                            </Row>
                        ) : (
                            <div className="text-center py-4">
                                <IconifyIcon icon="solar:calendar-broken" className="fs-48 text-muted mb-3" />
                                <h6 className="text-muted">No Current Period Found</h6>
                                <p className="text-muted mb-0">No pay period is active for the selected company at this time.</p>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowCurrentPeriodModal(false)}>
                            Close
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* View Period Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Pay Period Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedPeriod && (
                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Period Name</label>
                                        <p className="text-muted mb-0">{selectedPeriod.period_name}</p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Company</label>
                                        <p className="text-muted mb-0">{selectedPeriod.company_name}</p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Status</label>
                                        <div>{getStatusBadge(selectedPeriod.status)}</div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Start Date</label>
                                        <p className="text-muted mb-0">{formatDate(selectedPeriod.start_date)}</p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">End Date</label>
                                        <p className="text-muted mb-0">{formatDate(selectedPeriod.end_date)}</p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Payment Date</label>
                                        <p className="text-muted mb-0">{formatDate(selectedPeriod.payment_date)}</p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Duration</label>
                                        <p className="text-muted mb-0">{getDaysCount(selectedPeriod.start_date, selectedPeriod.end_date)} days</p>
                                    </div>
                                </Col>
                            </Row>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowViewModal(false)}>
                            Close
                        </AppButton>
                        {uiPermissions.canUpdate && (
                            <AppButton
                                variant="primary"
                                onClick={() => {
                                    setShowViewModal(false);
                                    handleEditClick(selectedPeriod);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Period
                            </AppButton>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Add Period Modal */}
                <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Add Pay Period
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
                                    <Form.Label>Period Name <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="period_name"
                                        value={formData.period_name}
                                        onChange={handleInputChange}
                                        placeholder="e.g., January 2025"
                                        isInvalid={!!formErrors.period_name}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.period_name}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Start Date <span className="text-danger">*</span></Form.Label>
                                    <UniversalDatePicker
                                        type="date"
                                        name="start_date"
                                        value={formData.start_date}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.start_date}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.start_date}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>End Date <span className="text-danger">*</span></Form.Label>
                                    <UniversalDatePicker
                                        type="date"
                                        name="end_date"
                                        value={formData.end_date}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.end_date}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.end_date}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Payment Date <span className="text-danger">*</span></Form.Label>
                                    <UniversalDatePicker
                                        type="date"
                                        name="payment_date"
                                        value={formData.payment_date}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.payment_date}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.payment_date}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Status</Form.Label>
                                    <Form.Select
                                        name="status"
                                        value={formData.status}
                                        onChange={handleInputChange}
                                    >
                                        {statusChoices.map(choice => (
                                            <option key={choice.value} value={choice.value}>
                                                {choice.label}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                        </Row>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowAddModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={handleAddSubmit}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Creating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Create Period
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Edit Period Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Pay Period
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Company</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={selectedPeriod?.company_name || ''}
                                        disabled
                                        className="bg-light"
                                    />
                                    <Form.Text className="text-muted">
                                        Company cannot be changed after creation
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Period Name <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="period_name"
                                        value={formData.period_name}
                                        onChange={handleInputChange}
                                        placeholder="e.g., January 2025"
                                        isInvalid={!!formErrors.period_name}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.period_name}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Start Date <span className="text-danger">*</span></Form.Label>
                                    <UniversalDatePicker
                                        type="date"
                                        name="start_date"
                                        value={formData.start_date}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.start_date}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.start_date}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>End Date <span className="text-danger">*</span></Form.Label>
                                    <UniversalDatePicker
                                        type="date"
                                        name="end_date"
                                        value={formData.end_date}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.end_date}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.end_date}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Payment Date <span className="text-danger">*</span></Form.Label>
                                    <UniversalDatePicker
                                        type="date"
                                        name="payment_date"
                                        value={formData.payment_date}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.payment_date}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.payment_date}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Status</Form.Label>
                                    <Form.Select
                                        name="status"
                                        value={formData.status}
                                        onChange={handleInputChange}
                                    >
                                        {statusChoices.map(choice => (
                                            <option key={choice.value} value={choice.value}>
                                                {choice.label}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                        </Row>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowEditModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={handleEditSubmit}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Update Period
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Delete Confirmation Modal */}
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                            Confirm Delete
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedPeriod && (
                            <div>
                                <p className="mb-3">Are you sure you want to delete this pay period? This action cannot be undone.</p>
                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="avatar-md bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:calendar-broken" className="text-danger fs-24" />
                                        </div>
                                        <div>
                                            <h6 className="mb-1">{selectedPeriod.period_name}</h6>
                                            <p className="text-muted mb-0">
                                                {selectedPeriod.company_name} • {formatDate(selectedPeriod.start_date)} - {formatDate(selectedPeriod.end_date)}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                                <div className="alert alert-warning mt-3 mb-0">
                                    <small>
                                        <strong>Warning:</strong> Deleting this pay period may affect related payroll records.
                                    </small>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowDeleteModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="danger"
                            onClick={handleDeleteConfirm}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-1" />
                                    Delete Period
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Status Update Modal */}
                <Modal show={showStatusModal} onHide={() => setShowStatusModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:refresh-broken" className="me-2" />
                            Update Status
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedPeriod && (
                            <div>
                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Period</label>
                                    <div className="bg-light p-3 rounded">
                                        <div className="d-flex align-items-center gap-3">
                                            <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                <IconifyIcon icon="solar:calendar-broken" className="text-primary fs-18" />
                                            </div>
                                            <div>
                                                <h6 className="mb-1">{selectedPeriod.period_name}</h6>
                                                <p className="text-muted mb-0">Current: {getStatusBadge(selectedPeriod.status)}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="d-grid gap-2">
                                    {statusChoices.map(choice => (
                                        <AppButton
                                            key={choice.value}
                                            variant={selectedPeriod.status === choice.value ? 'primary' : 'outline-primary'}
                                            onClick={() => handleStatusUpdate(choice.value)}
                                            disabled={selectedPeriod.status === choice.value || submitLoading}
                                        >
                                            {choice.label}
                                        </AppButton>
                                    ))}
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowStatusModal(false)}>
                            Cancel
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Generate Periods Modal */}
                <Modal show={showGenerateModal} onHide={() => setShowGenerateModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:calendar-add-broken" className="me-2" />
                            Generate Pay Periods
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form.Group className="mb-3">
                            <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                            <Form.Select
                                value={generateData.company_id}
                                onChange={(e) => setGenerateData({ ...generateData, company_id: e.target.value })}
                            >
                                <option value="">Select Company</option>
                                {companies.map(company => (
                                    <option key={company.id} value={company.id}>
                                        {company.name}
                                    </option>
                                ))}
                            </Form.Select>
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Start Date <span className="text-danger">*</span></Form.Label>
                            <UniversalDatePicker
                                type="date"
                                value={generateData.start_date}
                                onChange={(e) => setGenerateData({ ...generateData, start_date: e.target.value })}
                            />
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Number of Periods</Form.Label>
                            <Form.Control
                                type="number"
                                value={generateData.periods_count}
                                onChange={(e) => setGenerateData({ ...generateData, periods_count: parseInt(e.target.value) })}
                                min="1"
                                max="24"
                            />
                            <Form.Text className="text-muted">
                                Number of pay periods to generate (1-24)
                            </Form.Text>
                        </Form.Group>

                        <div className="alert alert-info">
                            <small>
                                <strong>Note:</strong> Periods will be generated based on the company&apos;s payroll frequency settings.
                            </small>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowGenerateModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={handleGenerateSubmit}
                            disabled={submitLoading || !generateData.company_id || !generateData.start_date}
                        >
                            {submitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Generating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:calendar-add-broken" className="me-1" />
                                    Generate Periods
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Bulk Status Update Modal */}
                <Modal show={showBulkStatusModal} onHide={() => setShowBulkStatusModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:refresh-broken" className="me-2" />
                            Bulk Status Update
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Selected Periods</label>
                            <div className="bg-light p-3 rounded">
                                <p className="mb-0 text-muted">{selectedPeriods.length} periods selected</p>
                            </div>
                        </div>

                        <Form.Group className="mb-3">
                            <Form.Label>New Status <span className="text-danger">*</span></Form.Label>
                            <Form.Select
                                value={bulkStatusData.status}
                                onChange={(e) => setBulkStatusData({ ...bulkStatusData, status: e.target.value })}
                            >
                                <option value="">Select Status</option>
                                {statusChoices.map(choice => (
                                    <option key={choice.value} value={choice.value}>
                                        {choice.label}
                                    </option>
                                ))}
                            </Form.Select>
                        </Form.Group>

                        <div className="alert alert-warning">
                            <small>
                                <strong>Warning:</strong> This will update the status of all selected pay periods.
                            </small>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowBulkStatusModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="warning"
                            onClick={handleBulkStatusSubmit}
                            disabled={submitLoading || !bulkStatusData.status}
                        >
                            {submitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                    Update Status
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Custom Styles */}
                <style jsx>{`
                    .hover-shadow:hover {
                        box-shadow: 0 4px 12px rgba(0,0,0,0.1);
                        transform: translateY(-1px);
                        transition: all 0.2s ease;
                    }

                    .transition {
                        transition: all 0.2s ease;
                    }

                    .cursor-pointer {
                        cursor: pointer;
                    }

                    .table-hover tbody tr:hover {
                        background-color: rgba(0, 0, 0, 0.02);
                    }

                    .avatar-xs {
                        width: 24px;
                        height: 24px;
                        font-size: 0.75rem;
                    }

                    .avatar-sm {
                        width: 32px;
                        height: 32px;
                        font-size: 0.875rem;
                    }

                    .avatar-md {
                        width: 48px;
                        height: 48px;
                        font-size: 1.25rem;
                    }

                    .fs-11 {
                        font-size: 0.6875rem;
                    }

                    .fs-12 {
                        font-size: 0.75rem;
                    }

                    .fs-14 {
                        font-size: 0.875rem;
                    }

                    .fs-15 {
                        font-size: 0.9375rem;
                    }

                    .fs-16 {
                        font-size: 1rem;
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

export default PayPeriodManagementPage;