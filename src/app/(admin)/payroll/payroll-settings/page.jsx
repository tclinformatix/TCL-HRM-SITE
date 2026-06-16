'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, ProgressBar, Accordion } from 'react-bootstrap'
import AppButton from '@/components/AppButton';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import { secureTokenManager } from '@/utils/secureTokenManager';

const PayrollSettingsManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // Basic States
    const [payrollSettings, setPayrollSettings] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [companiesWithoutSettings, setCompaniesWithoutSettings] = useState([]);
    const [frequencyChoices, setFrequencyChoices] = useState([]);
    const [currencyChoices, setCurrencyChoices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [companyFilter, setCompanyFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal states
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showCloneModal, setShowCloneModal] = useState(false);

    // Form states
    const [selectedSettings, setSelectedSettings] = useState(null);
    const [formData, setFormData] = useState({
        company: '',
        payroll_frequency: 'MONTHLY',
        currency: 'USD',
        pay_period_start_day: 1,
        pay_period_end_day: 31,
        default_payment_date: 1,
        overtime_calculation_enabled: true,
        standard_working_hours_per_day: 8.00,
        overtime_multiplier: 1.50,
        tax_calculation_enabled: true,
        auto_calculate_statutory_deductions: true,
        fiscal_start: '2024-06-01',
        fiscal_end: '2025-07-30',
        exemption_type: 'FIXED',
        exemption_amount: 450000,
        company_tax_percentage: 100,    // ADD THIS LINE
        rebate_percentage: 3,           // ADD THIS LINE
        allow_negative_pay: false,
        use_fixed_30_days: true,
        round_to_nearest_cent: true
    });
    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Clone specific states
    const [cloneTargetCompany, setCloneTargetCompany] = useState('');
    const [cloneLoading, setCloneLoading] = useState(false);

    // ✅ PERMISSIONS
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('payroll-settings', ['view', 'create', 'update', 'delete']);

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

    const fetchPayrollSettings = useCallback(async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-settings/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setPayrollSettings(data);
            } else {
                throw new Error('Failed to fetch payroll settings');
            }
        } catch (error) {
            // console.error('Error fetching payroll settings:', error);
            showAlert('Failed to fetch payroll settings', 'danger');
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

    const fetchCompaniesWithoutSettings = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-settings/companies-without-settings/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setCompaniesWithoutSettings(data);
            }
        } catch (error) {
            // console.error('Error fetching companies without settings:', error);
        }
    };

    const fetchChoices = useCallback(async () => {
        try {
            const [frequencyResponse, currencyResponse] = await Promise.all([
                fetch(`${API_BASE_URL}/api/service_payroll/payroll-settings/frequency-choices/`, {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${API_TOKEN}`,
                    },
                }),
                fetch(`${API_BASE_URL}/api/service_payroll/payroll-settings/currency-choices/`, {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${API_TOKEN}`,
                    },
                })
            ]);

            if (frequencyResponse.ok) {
                const freqData = await frequencyResponse.json();
                setFrequencyChoices(freqData.choices);
            }

            if (currencyResponse.ok) {
                const currData = await currencyResponse.json();
                setCurrencyChoices(currData.choices);
            }
        } catch (error) {
            // console.error('Error fetching choices:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchPayrollSettings();
            fetchCompanies();
            fetchChoices();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchPayrollSettings, fetchCompanies, fetchChoices]);

    const createPayrollSettings = async (settingsData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-settings/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(settingsData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create payroll settings');
        }

        return response.json();
    };

    const updatePayrollSettings = async (id, settingsData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-settings/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(settingsData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update payroll settings');
        }

        return response.json();
    };

    const deletePayrollSettings = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-settings/${id}/delete/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete payroll settings');
        }
    };

    const clonePayrollSettings = async (sourceId, targetCompanyId) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-settings/${sourceId}/clone/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify({
                target_company_id: targetCompanyId
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to clone payroll settings');
        }

        return response.json();
    };

    // ==================== HELPER FUNCTIONS ====================

    const resetForm = () => {
        setFormData({
            company: '',
            payroll_frequency: 'MONTHLY',
            currency: 'USD',
            pay_period_start_day: 1,
            pay_period_end_day: 31,
            default_payment_date: 1,
            overtime_calculation_enabled: true,
            standard_working_hours_per_day: 8.00,
            overtime_multiplier: 1.50,
            tax_calculation_enabled: true,
            auto_calculate_statutory_deductions: true,
            fiscal_start: '2024-06-01',
            fiscal_end: '2025-07-30',
            exemption_type: 'FIXED',
            exemption_amount: 450000,
            company_tax_percentage: 100,
            rebate_percentage: 3,
            allow_negative_pay: false,
            use_fixed_30_days: true,
            round_to_nearest_cent: true,
            allow_late_penalty: false,
            late_days_amount: 1,
            late_days_threshold: 3,
            late_penalty_percentage: 80.00
        });
        setFormErrors({});
        setSelectedSettings(null);
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.company) {
            errors.company = 'Company is required';
        }

        if (formData.pay_period_start_day < 1 || formData.pay_period_start_day > 31) {
            errors.pay_period_start_day = 'Pay period start day must be between 1 and 31';
        }

        if (formData.pay_period_end_day < 1 || formData.pay_period_end_day > 31) {
            errors.pay_period_end_day = 'Pay period end day must be between 1 and 31';
        }

        if (formData.default_payment_date < 1 || formData.default_payment_date > 31) {
            errors.default_payment_date = 'Default payment date must be between 1 and 31';
        }

        if (formData.standard_working_hours_per_day <= 0 || formData.standard_working_hours_per_day > 24) {
            errors.standard_working_hours_per_day = 'Working hours per day must be between 0 and 24';
        }

        if (formData.overtime_multiplier <= 0) {
            errors.overtime_multiplier = 'Overtime multiplier must be greater than 0';
        }

        if (!formData.fiscal_start) {
            errors.fiscal_start = 'Fiscal start date is required';
        }

        if (!formData.fiscal_end) {
            errors.fiscal_end = 'Fiscal end date is required';
        }

        if (formData.fiscal_start && formData.fiscal_end && formData.fiscal_start >= formData.fiscal_end) {
            errors.fiscal_end = 'Fiscal end date must be after fiscal start date';
        }

        if (formData.exemption_type === 'PERCENTAGE' && (formData.exemption_amount <= 0 || formData.exemption_amount >= 100)) {
            errors.exemption_amount = 'Exemption percentage must be between 0 and 100';
        }

        if (formData.exemption_type === 'FIXED' && formData.exemption_amount < 0) {
            errors.exemption_amount = 'Exemption amount cannot be negative';
        }

        if (formData.company_tax_percentage < 0 || formData.company_tax_percentage > 100) {
            errors.company_tax_percentage = 'Company tax percentage must be between 0 and 100';
        }

        if (formData.rebate_percentage < 0 || formData.rebate_percentage > 100) {
            errors.rebate_percentage = 'Rebate percentage must be between 0 and 100';
        }

        // ADD VALIDATION FOR LATE PENALTY FIELDS
        if (formData.allow_late_penalty) {
            if (formData.late_days_amount < 1) {
                errors.late_days_amount = 'No. of days salary to be deducted must be at least 1';
            }

            if (formData.late_days_threshold < 1) {
                errors.late_days_threshold = 'Late days threshold must be at least 1';
            }

            if (formData.late_penalty_percentage < 0 || formData.late_penalty_percentage > 100) {
                errors.late_penalty_percentage = 'Late penalty percentage must be between 0 and 100';
            }
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // ==================== MODAL HANDLERS ====================

    const handleAddClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create payroll settings', 'warning');
            return;
        }
        resetForm();
        fetchCompaniesWithoutSettings();
        setShowAddModal(true);
    };

    const handleEditClick = (settings) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update payroll settings', 'warning');
            return;
        }
        setSelectedSettings(settings);
        setFormData({
            company: settings.company || '',
            payroll_frequency: settings.payroll_frequency || 'MONTHLY',
            currency: settings.currency || 'USD',
            pay_period_start_day: settings.pay_period_start_day || 1,
            pay_period_end_day: settings.pay_period_end_day || 31,
            default_payment_date: settings.default_payment_date || 1,
            overtime_calculation_enabled: settings.overtime_calculation_enabled ?? true,
            standard_working_hours_per_day: settings.standard_working_hours_per_day || 8.00,
            overtime_multiplier: settings.overtime_multiplier || 1.50,
            tax_calculation_enabled: settings.tax_calculation_enabled ?? true,
            auto_calculate_statutory_deductions: settings.auto_calculate_statutory_deductions ?? true,
            fiscal_start: settings.fiscal_start || '2024-06-01',
            fiscal_end: settings.fiscal_end || '2025-07-30',
            exemption_type: settings.exemption_type || 'FIXED',
            exemption_amount: settings.exemption_amount || 450000,
            company_tax_percentage: settings.company_tax_percentage || 100,
            rebate_percentage: settings.rebate_percentage || 3,
            allow_negative_pay: settings.allow_negative_pay ?? false,
            use_fixed_30_days: settings.use_fixed_30_days ?? true,
            round_to_nearest_cent: settings.round_to_nearest_cent ?? true,
            allow_late_penalty: settings.allow_late_penalty ?? false,
            late_days_amount: settings.late_days_amount || 1,        // ADD THIS LINE
            late_days_threshold: settings.late_days_threshold || 3,
            late_penalty_percentage: settings.late_penalty_percentage || 80.00
        });
        setFormErrors({});
        setShowEditModal(true);
    };

    const handleViewClick = (settings) => {
        setSelectedSettings(settings);
        setShowViewModal(true);
    };

    const handleDeleteClick = (settings) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete payroll settings', 'warning');
            return;
        }
        setSelectedSettings(settings);
        setShowDeleteModal(true);
    };

    const handleCloneClick = (settings) => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to clone payroll settings', 'warning');
            return;
        }
        setSelectedSettings(settings);
        setCloneTargetCompany('');
        fetchCompaniesWithoutSettings();
        setShowCloneModal(true);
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
            await createPayrollSettings(formData);
            setShowAddModal(false);
            resetForm();
            await fetchPayrollSettings();
            showAlert('Payroll settings created successfully!', 'success');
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
            await updatePayrollSettings(selectedSettings.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchPayrollSettings();
            showAlert('Payroll settings updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        setSubmitLoading(true);
        try {
            await deletePayrollSettings(selectedSettings.id);
            setShowDeleteModal(false);
            await fetchPayrollSettings();
            showAlert('Payroll settings deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedSettings(null);
        }
    };

    const handleCloneSubmit = async () => {
        if (!cloneTargetCompany) {
            showAlert('Please select a target company', 'warning');
            return;
        }

        setCloneLoading(true);
        try {
            await clonePayrollSettings(selectedSettings.id, cloneTargetCompany);
            setShowCloneModal(false);
            await fetchPayrollSettings();
            await fetchCompaniesWithoutSettings();
            showAlert('Payroll settings cloned successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setCloneLoading(false);
        }
    };

    // ==================== COMPUTED VALUES ====================

    const filteredSettings = useMemo(() => {
        return payrollSettings.filter(settings => {
            const matchesSearch = searchTerm === '' ||
                settings.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                settings.currency?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                settings.payroll_frequency?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCompany = companyFilter === '' || settings.company_name === companyFilter;

            return matchesSearch && matchesCompany;
        });
    }, [payrollSettings, searchTerm, companyFilter]);

    const filterOptions = useMemo(() => {
        const companyNames = [...new Set(payrollSettings.map(settings => settings.company_name).filter(Boolean))];
        return { companyNames };
    }, [payrollSettings]);

    // Pagination
    const totalPages = Math.ceil(filteredSettings.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentSettings = filteredSettings.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, companyFilter]);

    const clearFilters = () => {
        setSearchTerm('');
        setCompanyFilter('');
        setCurrentPage(1);
    };

    const getFrequencyLabel = (value) => {
        const choice = frequencyChoices.find(choice => choice.value === value);
        return choice ? choice.label : value;
    };

    const getCurrencyLabel = (value) => {
        const choice = currencyChoices.find(choice => choice.value === value);
        return choice ? choice.label : value;
    };

    const getMonthName = (monthNumber) => {
        const months = [
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'
        ];
        return months[monthNumber - 1] || monthNumber;
    };

    // Loading states
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Payroll Management" title="Payroll Settings Management" />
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
                <PageTitle subName="Payroll Management" title="Payroll Settings Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading payroll settings...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="payroll-settings" requiredAction="view">
            <>
                <PageTitle subName="Payroll Management" title="Payroll Settings Management" />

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
                                    <CardTitle as={'h4'} className="mb-0">Payroll Settings</CardTitle>
                                    {uiPermissions.canCreate && (
                                        <AppButton variant="primary" size="sm" onClick={handleAddClick}>
                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                            Add Settings
                                        </AppButton>
                                    )}
                                </div>

                                {/* Search and Filters */}
                                <Row className="g-3">
                                    <Col md={6}>
                                        <InputGroup>
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-broken" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search settings..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>
                                    <Col md={4}>
                                        <Form.Select
                                            value={companyFilter}
                                            onChange={(e) => setCompanyFilter(e.target.value)}
                                        >
                                            <option value="">All Companies</option>
                                            {filterOptions.companyNames.map(company => (
                                                <option key={company} value={company}>{company}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <AppButton
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                            disabled={!searchTerm && !companyFilter}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear
                                        </AppButton>
                                    </Col>
                                </Row>

                                {/* Filter Summary */}
                                {(searchTerm || companyFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredSettings.length} of {payrollSettings.length} settings
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {companyFilter && <span className="ms-1">• Company: {companyFilter}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentSettings.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:settings-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Payroll Settings Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredSettings.length === 0 && payrollSettings.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "Get started by configuring payroll settings for your companies"
                                            }
                                        </p>
                                        {filteredSettings.length === 0 && payrollSettings.length > 0 ? (
                                            <AppButton variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </AppButton>
                                        ) : (
                                            <>
                                                {uiPermissions.canCreate && (
                                                    <AppButton variant="primary" onClick={handleAddClick}>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Add Settings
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
                                                    <th>Company</th>
                                                    <th>Frequency</th>
                                                    <th>Currency</th>
                                                    <th>Pay Period</th>
                                                    <th>Overtime</th>
                                                    <th>Late Penalty</th>
                                                    <th>Tax Settings</th>
                                                    <th style={{ width: '150px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentSettings.map((settings, idx) => (
                                                    <tr key={settings.id}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon icon="solar:buildings-broken" className="text-primary fs-18" />
                                                                </div>
                                                                <div>
                                                                    <span className="text-dark fw-medium fs-15">
                                                                        {settings.company_name}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <Badge bg="info" className="fs-12">
                                                                {getFrequencyLabel(settings.payroll_frequency)}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <span className="text-muted">
                                                                {getCurrencyLabel(settings.currency)}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <small className="text-muted">
                                                                {settings.pay_period_start_day} - {settings.pay_period_end_day}
                                                            </small>
                                                        </td>
                                                        <td>
                                                            {settings.overtime_calculation_enabled ? (
                                                                <div>
                                                                    <Badge bg="success" className="fs-11">Enabled</Badge>
                                                                    <small className="text-muted d-block">
                                                                        {settings.overtime_multiplier}x multiplier
                                                                    </small>
                                                                </div>
                                                            ) : (
                                                                <Badge bg="secondary" className="fs-11">Disabled</Badge>
                                                            )}
                                                        </td>
                                                        <td>
                                                            {settings.allow_late_penalty ? (
                                                                <div>
                                                                    <Badge bg="warning" className="fs-11">Enabled</Badge>
                                                                    <small className="text-muted d-block">
                                                                        {settings.late_days_amount} day(s) / {settings.late_days_threshold} threshold / {settings.late_penalty_percentage}%
                                                                    </small>
                                                                </div>
                                                            ) : (
                                                                <Badge bg="secondary" className="fs-11">Disabled</Badge>
                                                            )}
                                                        </td>
                                                        <td>
                                                            {settings.tax_calculation_enabled ? (
                                                                <Badge bg="success" className="fs-11">Enabled</Badge>
                                                            ) : (
                                                                <Badge bg="secondary" className="fs-11">Disabled</Badge>
                                                            )}
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <AppButton
                                                                    variant="light"
                                                                    size="sm"
                                                                    title="View Settings"
                                                                    onClick={() => handleViewClick(settings)}
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" className="align-middle fs-16" />
                                                                </AppButton>
                                                                {uiPermissions.canUpdate && (
                                                                    <AppButton
                                                                        variant="soft-primary"
                                                                        size="sm"
                                                                        title="Edit Settings"
                                                                        onClick={() => handleEditClick(settings)}
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" className="align-middle fs-16" />
                                                                    </AppButton>
                                                                )}
                                                                {uiPermissions.canCreate && (
                                                                    <AppButton
                                                                        variant="soft-warning"
                                                                        size="sm"
                                                                        title="Clone Settings"
                                                                        onClick={() => handleCloneClick(settings)}
                                                                    >
                                                                        <IconifyIcon icon="solar:copy-broken" className="align-middle fs-16" />
                                                                    </AppButton>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <AppButton
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        title="Delete Settings"
                                                                        onClick={() => handleDeleteClick(settings)}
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredSettings.length)} of {filteredSettings.length} settings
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

                {/* View Settings Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Payroll Settings - {selectedSettings?.company_name}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '80vh', overflowY: 'auto' }}>
                        {selectedSettings && (
                            <Accordion defaultActiveKey="0">
                                {/* Basic Settings */}
                                <Accordion.Item eventKey="0">
                                    <Accordion.Header>
                                        <IconifyIcon icon="solar:settings-broken" className="me-2" />
                                        Basic Configuration
                                    </Accordion.Header>
                                    <Accordion.Body>
                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Company</label>
                                                    <p className="text-muted mb-0">{selectedSettings.company_name}</p>
                                                </div>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Payroll Frequency</label>
                                                    <p className="mb-0">
                                                        <Badge bg="info" className="fs-12">
                                                            {getFrequencyLabel(selectedSettings.payroll_frequency)}
                                                        </Badge>
                                                    </p>
                                                </div>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Currency</label>
                                                    <p className="text-muted mb-0">{getCurrencyLabel(selectedSettings.currency)}</p>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Pay Period</label>
                                                    <p className="text-muted mb-0">
                                                        Day {selectedSettings.pay_period_start_day} to Day {selectedSettings.pay_period_end_day}
                                                    </p>
                                                </div>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Default Payment Date</label>
                                                    <p className="text-muted mb-0">Day {selectedSettings.default_payment_date} of month</p>
                                                </div>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">System Options</label>
                                                    <div className="d-flex gap-2">
                                                        {selectedSettings.allow_negative_pay && (
                                                            <Badge bg="warning" className="fs-11">Negative Pay Allowed</Badge>
                                                        )}
                                                        {selectedSettings.round_to_nearest_cent && (
                                                            <Badge bg="info" className="fs-11">Round to Cent</Badge>
                                                        )}
                                                        {selectedSettings.use_fixed_30_days && (
                                                            <Badge bg="secondary" className="fs-11">Fixed 30 Days/Month</Badge>
                                                        )}
                                                    </div>
                                                </div>
                                            </Col>
                                        </Row>
                                    </Accordion.Body>
                                </Accordion.Item>

                                {/* Overtime Settings */}
                                <Accordion.Item eventKey="1">
                                    <Accordion.Header>
                                        <IconifyIcon icon="solar:clock-circle-broken" className="me-2" />
                                        Overtime Configuration
                                    </Accordion.Header>
                                    <Accordion.Body>
                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Overtime Calculation</label>
                                                    <p className="mb-0">
                                                        {selectedSettings.overtime_calculation_enabled ? (
                                                            <Badge bg="success" className="fs-12">Enabled</Badge>
                                                        ) : (
                                                            <Badge bg="secondary" className="fs-12">Disabled</Badge>
                                                        )}
                                                    </p>
                                                </div>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Standard Working Hours per Day</label>
                                                    <p className="text-muted mb-0">{selectedSettings.standard_working_hours_per_day} hours</p>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Overtime Multiplier</label>
                                                    <p className="text-muted mb-0">{selectedSettings.overtime_multiplier}x</p>
                                                </div>
                                            </Col>
                                        </Row>
                                    </Accordion.Body>
                                </Accordion.Item>

                                {/* Tax Settings */}
                                <Accordion.Item eventKey="2">
                                    <Accordion.Header>
                                        <IconifyIcon icon="solar:calculator-broken" className="me-2" />
                                        Tax Configuration
                                    </Accordion.Header>
                                    <Accordion.Body>
                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Tax Calculation</label>
                                                    <p className="mb-0">
                                                        {selectedSettings.tax_calculation_enabled ? (
                                                            <Badge bg="success" className="fs-12">Enabled</Badge>
                                                        ) : (
                                                            <Badge bg="secondary" className="fs-12">Disabled</Badge>
                                                        )}
                                                    </p>
                                                </div>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Auto Statutory Deductions</label>
                                                    <p className="mb-0">
                                                        {selectedSettings.auto_calculate_statutory_deductions ? (
                                                            <Badge bg="success" className="fs-12">Enabled</Badge>
                                                        ) : (
                                                            <Badge bg="secondary" className="fs-12">Disabled</Badge>
                                                        )}
                                                    </p>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Tax Exemption</label>
                                                    <p className="text-muted mb-0">
                                                        {selectedSettings.exemption_type === 'FIXED'
                                                            ? `Fixed: ${selectedSettings.exemption_amount.toLocaleString()}`
                                                            : `Percentage: ${selectedSettings.exemption_amount}%`
                                                        }
                                                    </p>
                                                </div>
                                                {/* ADD THIS NEW FIELD */}
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Company Tax Percentage</label>
                                                    <p className="text-muted mb-0">{selectedSettings.company_tax_percentage}%</p>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Fiscal Year</label>
                                                    <p className="text-muted mb-0">
                                                        {new Date(selectedSettings.fiscal_start).toLocaleDateString()} to {new Date(selectedSettings.fiscal_end).toLocaleDateString()}
                                                    </p>
                                                </div>
                                                {/* ADD THIS NEW FIELD */}
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Rebate Percentage</label>
                                                    <p className="text-muted mb-0">{selectedSettings.rebate_percentage}%</p>
                                                </div>
                                            </Col>
                                        </Row>
                                    </Accordion.Body>
                                </Accordion.Item>

                                <Accordion.Item eventKey="3">
                                    <Accordion.Header>
                                        <IconifyIcon icon="solar:clock-circle-broken" className="me-2" />
                                        Late Penalty Configuration
                                    </Accordion.Header>
                                    <Accordion.Body>
                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Late Penalty</label>
                                                    <p className="mb-0">
                                                        {selectedSettings.allow_late_penalty ? (
                                                            <Badge bg="success" className="fs-12">Enabled</Badge>
                                                        ) : (
                                                            <Badge bg="secondary" className="fs-12">Disabled</Badge>
                                                        )}
                                                    </p>
                                                </div>
                                                {selectedSettings.allow_late_penalty && (
                                                    <>
                                                        <div className="mb-3">
                                                            <label className="form-label fw-semibold">No. of days&apos; salary to be deducted</label>
                                                            <p className="text-muted mb-0">{selectedSettings.late_days_amount} day(s) salary</p>
                                                        </div>
                                                        <div className="mb-3">
                                                            <label className="form-label fw-semibold">Late Days Threshold</label>
                                                            <p className="text-muted mb-0">{selectedSettings.late_days_threshold} days</p>
                                                        </div>
                                                    </>
                                                )}
                                            </Col>
                                            <Col md={6}>
                                                {selectedSettings.allow_late_penalty && (
                                                    <div className="mb-3">
                                                        <label className="form-label fw-semibold">Late Penalty Percentage</label>
                                                        <p className="text-muted mb-0">{selectedSettings.late_penalty_percentage}% of daily salary</p>
                                                    </div>
                                                )}
                                            </Col>
                                        </Row>
                                    </Accordion.Body>
                                </Accordion.Item>
                            </Accordion>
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
                                    handleEditClick(selectedSettings);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Settings
                            </AppButton>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Add Settings Modal */}
                <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Add Payroll Settings
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        <Accordion defaultActiveKey="0">
                            {/* Basic Configuration */}
                            <Accordion.Item eventKey="0">
                                <Accordion.Header>
                                    <IconifyIcon icon="solar:settings-broken" className="me-2" />
                                    Basic Configuration
                                </Accordion.Header>
                                <Accordion.Body>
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
                                                    {companiesWithoutSettings.map(company => (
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
                                                <Form.Label>Payroll Frequency</Form.Label>
                                                <Form.Select
                                                    name="payroll_frequency"
                                                    value={formData.payroll_frequency}
                                                    onChange={handleInputChange}
                                                >
                                                    {frequencyChoices.map(choice => (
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
                                                <Form.Label>Currency</Form.Label>
                                                <Form.Select
                                                    name="currency"
                                                    value={formData.currency}
                                                    onChange={handleInputChange}
                                                >
                                                    {currencyChoices.map(choice => (
                                                        <option key={choice.value} value={choice.value}>
                                                            {choice.label}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Default Payment Date</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    name="default_payment_date"
                                                    value={formData.default_payment_date}
                                                    onChange={handleInputChange}
                                                    min="1"
                                                    max="31"
                                                    isInvalid={!!formErrors.default_payment_date}
                                                />
                                                <Form.Text className="text-muted">
                                                    Day of month for salary payments
                                                </Form.Text>
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.default_payment_date}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Pay Period Start Day</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    name="pay_period_start_day"
                                                    value={formData.pay_period_start_day}
                                                    onChange={handleInputChange}
                                                    min="1"
                                                    max="31"
                                                    isInvalid={!!formErrors.pay_period_start_day}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.pay_period_start_day}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Pay Period End Day</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    name="pay_period_end_day"
                                                    value={formData.pay_period_end_day}
                                                    onChange={handleInputChange}
                                                    min="1"
                                                    max="31"
                                                    isInvalid={!!formErrors.pay_period_end_day}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.pay_period_end_day}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={4}>
                                            <Form.Group className="mb-3">
                                                <Form.Check
                                                    type="checkbox"
                                                    name="allow_negative_pay"
                                                    checked={formData.allow_negative_pay}
                                                    onChange={handleInputChange}
                                                    label="Allow Negative Pay"
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={4}>
                                            <Form.Group className="mb-3">
                                                <Form.Check
                                                    type="checkbox"
                                                    name="round_to_nearest_cent"
                                                    checked={formData.round_to_nearest_cent}
                                                    onChange={handleInputChange}
                                                    label="Round to Nearest Cent"
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={4}>
                                            <Form.Group className="mb-3">
                                                <Form.Check
                                                    type="checkbox"
                                                    name="use_fixed_30_days"
                                                    checked={formData.use_fixed_30_days}
                                                    onChange={handleInputChange}
                                                    label="Use Fixed 30 Days/Month for Calculations"
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>
                                </Accordion.Body>
                            </Accordion.Item>

                            {/* Overtime Settings */}
                            <Accordion.Item eventKey="1">
                                <Accordion.Header>
                                    <IconifyIcon icon="solar:clock-circle-broken" className="me-2" />
                                    Overtime Configuration
                                </Accordion.Header>
                                <Accordion.Body>
                                    <Row>
                                        <Col md={12}>
                                            <Form.Group className="mb-3">
                                                <Form.Check
                                                    type="checkbox"
                                                    name="overtime_calculation_enabled"
                                                    checked={formData.overtime_calculation_enabled}
                                                    onChange={handleInputChange}
                                                    label="Enable Overtime Calculation"
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    {formData.overtime_calculation_enabled && (
                                        <Row>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Standard Working Hours per Day</Form.Label>
                                                    <Form.Control
                                                        type="number"
                                                        step="0.01"
                                                        name="standard_working_hours_per_day"
                                                        value={formData.standard_working_hours_per_day}
                                                        onChange={handleInputChange}
                                                        min="0"
                                                        max="24"
                                                        isInvalid={!!formErrors.standard_working_hours_per_day}
                                                    />
                                                    <Form.Control.Feedback type="invalid">
                                                        {formErrors.standard_working_hours_per_day}
                                                    </Form.Control.Feedback>
                                                </Form.Group>
                                            </Col>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Overtime Multiplier</Form.Label>
                                                    <Form.Control
                                                        type="number"
                                                        step="0.01"
                                                        name="overtime_multiplier"
                                                        value={formData.overtime_multiplier}
                                                        onChange={handleInputChange}
                                                        min="0"
                                                        isInvalid={!!formErrors.overtime_multiplier}
                                                    />
                                                    <Form.Text className="text-muted">
                                                        E.g., 1.5 for time and a half
                                                    </Form.Text>
                                                    <Form.Control.Feedback type="invalid">
                                                        {formErrors.overtime_multiplier}
                                                    </Form.Control.Feedback>
                                                </Form.Group>
                                            </Col>
                                        </Row>
                                    )}
                                </Accordion.Body>
                            </Accordion.Item>

                            {/* Tax Settings */}
                            <Accordion.Item eventKey="2">
                                <Accordion.Header>
                                    <IconifyIcon icon="solar:calculator-broken" className="me-2" />
                                    Tax Configuration
                                </Accordion.Header>
                                <Accordion.Body>
                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Check
                                                    type="checkbox"
                                                    name="tax_calculation_enabled"
                                                    checked={formData.tax_calculation_enabled}
                                                    onChange={handleInputChange}
                                                    label="Enable Tax Calculation"
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Check
                                                    type="checkbox"
                                                    name="auto_calculate_statutory_deductions"
                                                    checked={formData.auto_calculate_statutory_deductions}
                                                    onChange={handleInputChange}
                                                    label="Auto Calculate Statutory Deductions"
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Fiscal Year Start Date</Form.Label>
                                                <Form.Control
                                                    type="date"
                                                    name="fiscal_start"
                                                    value={formData.fiscal_start}
                                                    onChange={handleInputChange}
                                                    isInvalid={!!formErrors.fiscal_start}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.fiscal_start}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Fiscal Year End Date</Form.Label>
                                                <Form.Control
                                                    type="date"
                                                    name="fiscal_end"
                                                    value={formData.fiscal_end}
                                                    onChange={handleInputChange}
                                                    isInvalid={!!formErrors.fiscal_end}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.fiscal_end}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Exemption Type</Form.Label>
                                                <Form.Select
                                                    name="exemption_type"
                                                    value={formData.exemption_type}
                                                    onChange={handleInputChange}
                                                >
                                                    <option value="FIXED">Fixed Amount</option>
                                                    <option value="PERCENTAGE">Percentage</option>
                                                </Form.Select>
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>
                                                    Exemption {formData.exemption_type === 'FIXED' ? 'Amount' : 'Percentage'}
                                                </Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    name="exemption_amount"
                                                    value={formData.exemption_amount}
                                                    onChange={handleInputChange}
                                                    min="0"
                                                    max={formData.exemption_type === 'PERCENTAGE' ? "100" : undefined}
                                                    isInvalid={!!formErrors.exemption_amount}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.exemption_amount}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                    </Row>
                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Company Tax Percentage</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    step="0.01"
                                                    name="company_tax_percentage"
                                                    value={formData.company_tax_percentage}
                                                    onChange={handleInputChange}
                                                    min="0"
                                                    max="100"
                                                    isInvalid={!!formErrors.company_tax_percentage}
                                                />
                                                <Form.Text className="text-muted">
                                                    Percentage of tax applicable to company
                                                </Form.Text>
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.company_tax_percentage}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Rebate Percentage</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    step="0.01"
                                                    name="rebate_percentage"
                                                    value={formData.rebate_percentage}
                                                    onChange={handleInputChange}
                                                    min="0"
                                                    max="100"
                                                    isInvalid={!!formErrors.rebate_percentage}
                                                />
                                                <Form.Text className="text-muted">
                                                    Tax rebate percentage
                                                </Form.Text>
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.rebate_percentage}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                    </Row>
                                </Accordion.Body>
                            </Accordion.Item>

                            <Accordion.Item eventKey="3">
                                <Accordion.Header>
                                    <IconifyIcon icon="solar:clock-circle-broken" className="me-2" />
                                    Late Penalty Configuration
                                </Accordion.Header>
                                <Accordion.Body>
                                    <Row>
                                        <Col md={12}>
                                            <Form.Group className="mb-3">
                                                <Form.Check
                                                    type="checkbox"
                                                    name="allow_late_penalty"
                                                    checked={formData.allow_late_penalty}
                                                    onChange={handleInputChange}
                                                    label="Enable Late Penalty"
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    {formData.allow_late_penalty && (
                                        <Row>
                                            <Col md={4}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>No. of days&apos; salary to be deducted</Form.Label>
                                                    <Form.Control
                                                        type="number"
                                                        step="1"
                                                        name="late_days_amount"
                                                        value={formData.late_days_amount}
                                                        onChange={handleInputChange}
                                                        min="1"
                                                        isInvalid={!!formErrors.late_days_amount}
                                                    />
                                                    <Form.Text className="text-muted">
                                                        Number of days salary to deduct
                                                    </Form.Text>
                                                    <Form.Control.Feedback type="invalid">
                                                        {formErrors.late_days_amount}
                                                    </Form.Control.Feedback>
                                                </Form.Group>
                                            </Col>
                                            <Col md={4}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Late Days Threshold</Form.Label>
                                                    <Form.Control
                                                        type="number"
                                                        name="late_days_threshold"
                                                        value={formData.late_days_threshold}
                                                        onChange={handleInputChange}
                                                        min="1"
                                                        isInvalid={!!formErrors.late_days_threshold}
                                                    />
                                                    <Form.Text className="text-muted">
                                                        Number of late days that trigger penalty
                                                    </Form.Text>
                                                    <Form.Control.Feedback type="invalid">
                                                        {formErrors.late_days_threshold}
                                                    </Form.Control.Feedback>
                                                </Form.Group>
                                            </Col>
                                            <Col md={4}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Late Penalty Percentage</Form.Label>
                                                    <Form.Control
                                                        type="number"
                                                        step="0.01"
                                                        name="late_penalty_percentage"
                                                        value={formData.late_penalty_percentage}
                                                        onChange={handleInputChange}
                                                        min="0"
                                                        max="100"
                                                        isInvalid={!!formErrors.late_penalty_percentage}
                                                    />
                                                    <Form.Text className="text-muted">
                                                        Percentage of daily salary to deduct as penalty
                                                    </Form.Text>
                                                    <Form.Control.Feedback type="invalid">
                                                        {formErrors.late_penalty_percentage}
                                                    </Form.Control.Feedback>
                                                </Form.Group>
                                            </Col>
                                        </Row>
                                    )}
                                </Accordion.Body>
                            </Accordion.Item>
                        </Accordion>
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
                                    Create Settings
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Edit Settings Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Payroll Settings
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        <Accordion defaultActiveKey="0">
                            {/* Basic Configuration */}
                            <Accordion.Item eventKey="0">
                                <Accordion.Header>
                                    <IconifyIcon icon="solar:settings-broken" className="me-2" />
                                    Basic Configuration
                                </Accordion.Header>
                                <Accordion.Body>
                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Company</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    value={selectedSettings?.company_name || ''}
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
                                                <Form.Label>Payroll Frequency</Form.Label>
                                                <Form.Select
                                                    name="payroll_frequency"
                                                    value={formData.payroll_frequency}
                                                    onChange={handleInputChange}
                                                >
                                                    {frequencyChoices.map(choice => (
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
                                                <Form.Label>Currency</Form.Label>
                                                <Form.Select
                                                    name="currency"
                                                    value={formData.currency}
                                                    onChange={handleInputChange}
                                                >
                                                    {currencyChoices.map(choice => (
                                                        <option key={choice.value} value={choice.value}>
                                                            {choice.label}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Default Payment Date</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    name="default_payment_date"
                                                    value={formData.default_payment_date}
                                                    onChange={handleInputChange}
                                                    min="1"
                                                    max="31"
                                                    isInvalid={!!formErrors.default_payment_date}
                                                />
                                                <Form.Text className="text-muted">
                                                    Day of month for salary payments
                                                </Form.Text>
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.default_payment_date}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Pay Period Start Day</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    name="pay_period_start_day"
                                                    value={formData.pay_period_start_day}
                                                    onChange={handleInputChange}
                                                    min="1"
                                                    max="31"
                                                    isInvalid={!!formErrors.pay_period_start_day}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.pay_period_start_day}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Pay Period End Day</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    name="pay_period_end_day"
                                                    value={formData.pay_period_end_day}
                                                    onChange={handleInputChange}
                                                    min="1"
                                                    max="31"
                                                    isInvalid={!!formErrors.pay_period_end_day}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.pay_period_end_day}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={4}>
                                            <Form.Group className="mb-3">
                                                <Form.Check
                                                    type="checkbox"
                                                    name="allow_negative_pay"
                                                    checked={formData.allow_negative_pay}
                                                    onChange={handleInputChange}
                                                    label="Allow Negative Pay"
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={4}>
                                            <Form.Group className="mb-3">
                                                <Form.Check
                                                    type="checkbox"
                                                    name="round_to_nearest_cent"
                                                    checked={formData.round_to_nearest_cent}
                                                    onChange={handleInputChange}
                                                    label="Round to Nearest Cent"
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={4}>
                                            <Form.Group className="mb-3">
                                                <Form.Check
                                                    type="checkbox"
                                                    name="use_fixed_30_days"
                                                    checked={formData.use_fixed_30_days}
                                                    onChange={handleInputChange}
                                                    label="Use Fixed 30 Days/Month for Calculations"
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>
                                </Accordion.Body>
                            </Accordion.Item>

                            {/* Overtime Settings */}
                            <Accordion.Item eventKey="1">
                                <Accordion.Header>
                                    <IconifyIcon icon="solar:clock-circle-broken" className="me-2" />
                                    Overtime Configuration
                                </Accordion.Header>
                                <Accordion.Body>
                                    <Row>
                                        <Col md={12}>
                                            <Form.Group className="mb-3">
                                                <Form.Check
                                                    type="checkbox"
                                                    name="overtime_calculation_enabled"
                                                    checked={formData.overtime_calculation_enabled}
                                                    onChange={handleInputChange}
                                                    label="Enable Overtime Calculation"
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    {formData.overtime_calculation_enabled && (
                                        <Row>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Standard Working Hours per Day</Form.Label>
                                                    <Form.Control
                                                        type="number"
                                                        step="0.01"
                                                        name="standard_working_hours_per_day"
                                                        value={formData.standard_working_hours_per_day}
                                                        onChange={handleInputChange}
                                                        min="0"
                                                        max="24"
                                                        isInvalid={!!formErrors.standard_working_hours_per_day}
                                                    />
                                                    <Form.Control.Feedback type="invalid">
                                                        {formErrors.standard_working_hours_per_day}
                                                    </Form.Control.Feedback>
                                                </Form.Group>
                                            </Col>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Overtime Multiplier</Form.Label>
                                                    <Form.Control
                                                        type="number"
                                                        step="0.01"
                                                        name="overtime_multiplier"
                                                        value={formData.overtime_multiplier}
                                                        onChange={handleInputChange}
                                                        min="0"
                                                        isInvalid={!!formErrors.overtime_multiplier}
                                                    />
                                                    <Form.Text className="text-muted">
                                                        E.g., 1.5 for time and a half
                                                    </Form.Text>
                                                    <Form.Control.Feedback type="invalid">
                                                        {formErrors.overtime_multiplier}
                                                    </Form.Control.Feedback>
                                                </Form.Group>
                                            </Col>
                                        </Row>
                                    )}
                                </Accordion.Body>
                            </Accordion.Item>

                            {/* Tax Settings */}
                            <Accordion.Item eventKey="2">
                                <Accordion.Header>
                                    <IconifyIcon icon="solar:calculator-broken" className="me-2" />
                                    Tax Configuration
                                </Accordion.Header>
                                <Accordion.Body>
                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Check
                                                    type="checkbox"
                                                    name="tax_calculation_enabled"
                                                    checked={formData.tax_calculation_enabled}
                                                    onChange={handleInputChange}
                                                    label="Enable Tax Calculation"
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Check
                                                    type="checkbox"
                                                    name="auto_calculate_statutory_deductions"
                                                    checked={formData.auto_calculate_statutory_deductions}
                                                    onChange={handleInputChange}
                                                    label="Auto Calculate Statutory Deductions"
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Fiscal Year Start Date</Form.Label>
                                                <Form.Control
                                                    type="date"
                                                    name="fiscal_start"
                                                    value={formData.fiscal_start}
                                                    onChange={handleInputChange}
                                                    isInvalid={!!formErrors.fiscal_start}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.fiscal_start}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Fiscal Year End Date</Form.Label>
                                                <Form.Control
                                                    type="date"
                                                    name="fiscal_end"
                                                    value={formData.fiscal_end}
                                                    onChange={handleInputChange}
                                                    isInvalid={!!formErrors.fiscal_end}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.fiscal_end}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Exemption Type</Form.Label>
                                                <Form.Select
                                                    name="exemption_type"
                                                    value={formData.exemption_type}
                                                    onChange={handleInputChange}
                                                >
                                                    <option value="FIXED">Fixed Amount</option>
                                                    <option value="PERCENTAGE">Percentage</option>
                                                </Form.Select>
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>
                                                    Exemption {formData.exemption_type === 'FIXED' ? 'Amount' : 'Percentage'}
                                                </Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    name="exemption_amount"
                                                    value={formData.exemption_amount}
                                                    onChange={handleInputChange}
                                                    min="0"
                                                    max={formData.exemption_type === 'PERCENTAGE' ? "100" : undefined}
                                                    isInvalid={!!formErrors.exemption_amount}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.exemption_amount}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                    </Row>
                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Company Tax Percentage</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    step="0.01"
                                                    name="company_tax_percentage"
                                                    value={formData.company_tax_percentage}
                                                    onChange={handleInputChange}
                                                    min="0"
                                                    max="100"
                                                    isInvalid={!!formErrors.company_tax_percentage}
                                                />
                                                <Form.Text className="text-muted">
                                                    Percentage of tax applicable to company
                                                </Form.Text>
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.company_tax_percentage}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Rebate Percentage</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    step="0.01"
                                                    name="rebate_percentage"
                                                    value={formData.rebate_percentage}
                                                    onChange={handleInputChange}
                                                    min="0"
                                                    max="100"
                                                    isInvalid={!!formErrors.rebate_percentage}
                                                />
                                                <Form.Text className="text-muted">
                                                    Tax rebate percentage
                                                </Form.Text>
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.rebate_percentage}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                    </Row>
                                </Accordion.Body>
                            </Accordion.Item>

                            <Accordion.Item eventKey="3">
                                <Accordion.Header>
                                    <IconifyIcon icon="solar:clock-circle-broken" className="me-2" />
                                    Late Penalty Configuration
                                </Accordion.Header>
                                <Accordion.Body>
                                    <Row>
                                        <Col md={12}>
                                            <Form.Group className="mb-3">
                                                <Form.Check
                                                    type="checkbox"
                                                    name="allow_late_penalty"
                                                    checked={formData.allow_late_penalty}
                                                    onChange={handleInputChange}
                                                    label="Enable Late Penalty"
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    {formData.allow_late_penalty && (
                                        <Row>
                                            <Col md={4}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>No. of days&apos; salary to be deducted</Form.Label>
                                                    <Form.Control
                                                        type="number"
                                                        step="1"
                                                        name="late_days_amount"
                                                        value={formData.late_days_amount}
                                                        onChange={handleInputChange}
                                                        min="1"
                                                        isInvalid={!!formErrors.late_days_amount}
                                                    />
                                                    <Form.Text className="text-muted">
                                                        Number of days salary to deduct
                                                    </Form.Text>
                                                    <Form.Control.Feedback type="invalid">
                                                        {formErrors.late_days_amount}
                                                    </Form.Control.Feedback>
                                                </Form.Group>
                                            </Col>
                                            <Col md={4}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Late Days Threshold</Form.Label>
                                                    <Form.Control
                                                        type="number"
                                                        name="late_days_threshold"
                                                        value={formData.late_days_threshold}
                                                        onChange={handleInputChange}
                                                        min="1"
                                                        isInvalid={!!formErrors.late_days_threshold}
                                                    />
                                                    <Form.Text className="text-muted">
                                                        Number of late days that trigger penalty
                                                    </Form.Text>
                                                    <Form.Control.Feedback type="invalid">
                                                        {formErrors.late_days_threshold}
                                                    </Form.Control.Feedback>
                                                </Form.Group>
                                            </Col>
                                            <Col md={4}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Late Penalty Percentage</Form.Label>
                                                    <Form.Control
                                                        type="number"
                                                        step="0.01"
                                                        name="late_penalty_percentage"
                                                        value={formData.late_penalty_percentage}
                                                        onChange={handleInputChange}
                                                        min="0"
                                                        max="100"
                                                        isInvalid={!!formErrors.late_penalty_percentage}
                                                    />
                                                    <Form.Text className="text-muted">
                                                        Percentage of daily salary to deduct as penalty
                                                    </Form.Text>
                                                    <Form.Control.Feedback type="invalid">
                                                        {formErrors.late_penalty_percentage}
                                                    </Form.Control.Feedback>
                                                </Form.Group>
                                            </Col>
                                        </Row>
                                    )}
                                </Accordion.Body>
                            </Accordion.Item>
                        </Accordion>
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
                                    Update Settings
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
                        {selectedSettings && (
                            <div>
                                <p className="mb-3">Are you sure you want to delete the payroll settings for this company? This action cannot be undone.</p>
                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="avatar-md bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:settings-broken" className="text-danger fs-24" />
                                        </div>
                                        <div>
                                            <h6 className="mb-1">{selectedSettings.company_name}</h6>
                                            <p className="text-muted mb-0">
                                                {getCurrencyLabel(selectedSettings.currency)} • {getFrequencyLabel(selectedSettings.payroll_frequency)}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                                <div className="alert alert-warning mt-3 mb-0">
                                    <small>
                                        <strong>Warning:</strong> Deleting payroll settings will affect all related payroll processing for this company.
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
                                    Delete Settings
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Clone Settings Modal */}
                <Modal show={showCloneModal} onHide={() => setShowCloneModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:copy-broken" className="me-2" />
                            Clone Payroll Settings
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedSettings && (
                            <div>
                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Source Company</label>
                                    <div className="bg-light p-3 rounded">
                                        <div className="d-flex align-items-center gap-3">
                                            <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                <IconifyIcon icon="solar:buildings-broken" className="text-primary fs-18" />
                                            </div>
                                            <div>
                                                <h6 className="mb-1">{selectedSettings.company_name}</h6>
                                                <p className="text-muted mb-0">
                                                    {getCurrencyLabel(selectedSettings.currency)} • {getFrequencyLabel(selectedSettings.payroll_frequency)}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <Form.Group className="mb-3">
                                    <Form.Label>Target Company <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        value={cloneTargetCompany}
                                        onChange={(e) => setCloneTargetCompany(e.target.value)}
                                    >
                                        <option value="">Select Target Company</option>
                                        {companiesWithoutSettings.map(company => (
                                            <option key={company.id} value={company.id}>
                                                {company.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Text className="text-muted">
                                        Select a company that doesn&apos;t have payroll settings configured
                                    </Form.Text>
                                </Form.Group>

                                <div className="alert alert-info">
                                    <small>
                                        <strong>Note:</strong> All payroll configuration settings will be copied to the target company.
                                        You can modify them later if needed.
                                    </small>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowCloneModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="warning"
                            onClick={handleCloneSubmit}
                            disabled={cloneLoading || !cloneTargetCompany}
                        >
                            {cloneLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Cloning...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:copy-broken" className="me-1" />
                                    Clone Settings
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

                    .font-monospace {
                        font-family: 'Courier New', Courier, monospace;
                        font-size: 0.875rem;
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

                    .fs-32 {
                        font-size: 2rem;
                    }

                    .fs-48 {
                        font-size: 3rem;
                    }
                `}</style>
            </>
        </PageAccessGuard>
    );
};

export default PayrollSettingsManagementPage;