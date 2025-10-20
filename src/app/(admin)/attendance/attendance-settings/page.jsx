'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Tab, Tabs } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import BaseURL from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const AttendanceSettingsPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // ✅ OPTIMIZED: Only check permissions for actions actually needed on this page
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('attendance-settings', ['view', 'create', 'update', 'delete']);

    // ✅ STABLE: UI permissions - only recalculate when permissions change
    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canManage: hasAnyPermission(),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]); // ✅ Only depend on permissions object and isSuperUser flag

    const [settings, setSettings] = useState([]);
    const [companies, setCompanies] = useState([]);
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

    // Form states
    const [selectedSettings, setSelectedSettings] = useState(null);
    const [formData, setFormData] = useState({
        company: '',
        tracking_methods: [],
        working_days: [],
        standard_work_hours: 8,
        overtime_enabled: false,
        geolocation_required: false,
        strict_attendance: false,
        auto_lock_enabled: true,
        lock_day_of_month: 5,
        week_start_date: 5
    });
    const weekStartOptions = [
        { value: 0, label: 'Monday' },
        { value: 1, label: 'Tuesday' },
        { value: 2, label: 'Wednesday' },
        { value: 3, label: 'Thursday' },
        { value: 4, label: 'Friday' },
        { value: 5, label: 'Saturday' },
        { value: 6, label: 'Sunday' }
    ];
    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Options for form fields
    const trackingMethodOptions = [
        { value: 'biometric', label: 'Biometric', icon: 'solar:fingerprint-scan-broken' },
        { value: 'card', label: 'Card', icon: 'solar:card-broken' },
        { value: 'mobile', label: 'Mobile', icon: 'solar:phone-broken' },
        { value: 'manual', label: 'Manual', icon: 'solar:pen-new-square-broken' }
    ];

    const workingDayOptions = [
        { value: 'monday', label: 'Monday', short: 'Mon' },
        { value: 'tuesday', label: 'Tuesday', short: 'Tue' },
        { value: 'wednesday', label: 'Wednesday', short: 'Wed' },
        { value: 'thursday', label: 'Thursday', short: 'Thu' },
        { value: 'friday', label: 'Friday', short: 'Fri' },
        { value: 'saturday', label: 'Saturday', short: 'Sat' },
        { value: 'sunday', label: 'Sunday', short: 'Sun' }
    ];

    // ✅ OPTIMIZED: Only fetch data after permissions are loaded and user has access
    const fetchSettings = useCallback(async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_attendance/attendance-settings/get-attendance-settings/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setSettings(Array.isArray(data) ? data : []);
            } else {
                throw new Error('Failed to fetch attendance settings');
            }
        } catch (error) {
            showAlert('Failed to fetch attendance settings', 'danger');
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
                setCompanies(data);
            }
        } catch (error) {
            // Fallback data for demo
            setCompanies([
                { id: 1, name: 'TechCorp Ltd' },
                { id: 2, name: 'InnovateHub Inc' },
                { id: 3, name: 'DataFlow Solutions' }
            ]);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const getCompanyName = useCallback((companyId) => {
        const company = companies.find(comp => comp.id === companyId);
        return company ? company.name : 'Unknown Company';
    }, [companies]);

    // Fix useEffect dependencies (line 96)
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchSettings();
            fetchCompanies();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchSettings, fetchCompanies]); // ✅ Only depend on loading state and view permission


    const createSettings = async (settingsData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_attendance/attendance-settings/create-attendance-settings/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(settingsData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Failed to create attendance settings');
        }

        return response.json();
    };

    const updateSettings = async (companyId, settingsData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_attendance/attendance-settings/update-by-company/${companyId}/`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(settingsData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Failed to update attendance settings');
        }

        return response.json();
    };

    const deleteSettings = async (companyId) => {
        const response = await fetch(`${API_BASE_URL}/api/service_attendance/attendance-settings/delete-by-company/${companyId}/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Failed to delete attendance settings');
        }
    };

    const formatTimeHours = (decimalHours) => {
        if (!decimalHours || decimalHours === 0) return '0 hours';

        const hours = Math.floor(decimalHours);
        const minutes = Math.round((decimalHours - hours) * 60);

        if (hours === 0) {
            return `${minutes} minutes`;
        } else if (minutes === 0) {
            return `${hours} hour${hours > 1 ? 's' : ''}`;
        } else {
            return `${hours} hour${hours > 1 ? 's' : ''} ${minutes} minutes`;
        }
    };

    // Helper Functions
    const showAlert = (message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    };

    const resetForm = () => {
        setFormData({
            company: '',
            tracking_methods: [],
            working_days: [],
            standard_work_hours: 8,
            overtime_enabled: false,
            geolocation_required: false,
            strict_attendance: false,
            auto_lock_enabled: true,
            lock_day_of_month: 5,
            week_start_date: 5
        });
        setFormErrors({});
        setSelectedSettings(null);
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.company) {
            errors.company = 'Company is required';
        }

        if (!formData.tracking_methods || formData.tracking_methods.length === 0) {
            errors.tracking_methods = 'At least one tracking method must be selected';
        }

        if (!formData.working_days || formData.working_days.length === 0) {
            errors.working_days = 'At least one working day must be selected';
        }

        if (formData.standard_work_hours < 1 || formData.standard_work_hours > 24) {
            errors.standard_work_hours = 'Standard work hours must be between 1 and 24';
        }

        if (formData.lock_day_of_month < 1 || formData.lock_day_of_month > 31) {
            errors.lock_day_of_month = 'Lock day must be between 1 and 31';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // ✅ PERMISSION-PROTECTED: Modal handlers with permission checks
    const handleAddClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create attendance settings', 'warning');
            return;
        }
        // console.log('🆕 Opening create modal...');
        resetForm();
        setShowAddModal(true);
    };

    const handleEditClick = (setting) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to edit attendance settings', 'warning');
            return;
        }

        setSelectedSettings(setting);
        setFormData({
            company: setting.company || '',
            tracking_methods: setting.tracking_methods || [],
            working_days: setting.working_days?.map(day => day.toLowerCase()) || [],
            standard_work_hours: parseFloat(setting.standard_work_hours) || 8,
            overtime_enabled: setting.overtime_enabled || false,
            geolocation_required: setting.geolocation_required || false,
            strict_attendance: setting.strict_attendance || false,
            auto_lock_enabled: setting.auto_lock_enabled || true,
            lock_day_of_month: setting.lock_day_of_month || 5,
            week_start_date: setting.week_start_date ?? 5
        });
        setFormErrors({});
        setShowEditModal(true);
    };

    const handleViewClick = (setting) => {
        // console.log('👁️ Opening view modal for setting:', setting.id);
        setSelectedSettings(setting);
        setShowViewModal(true);
    };

    const handleDeleteClick = (setting) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete attendance settings', 'warning');
            return;
        }
        // console.log('🗑️ Opening delete confirmation for setting:', setting.id);
        setSelectedSettings(setting);
        setShowDeleteModal(true);
    };

    // Form Handlers
    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : (type === 'number' ? parseFloat(value) || '' : value)
        }));

        // Clear error when user starts typing
        if (formErrors[name]) {
            setFormErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    const handleMultiSelectChange = (field, value) => {
        setFormData(prev => {
            const currentValues = prev[field] || [];
            const newValues = currentValues.includes(value)
                ? currentValues.filter(item => item !== value)
                : [...currentValues, value];

            return {
                ...prev,
                [field]: newValues
            };
        });

        // Clear error when user makes selection
        if (formErrors[field]) {
            setFormErrors(prev => ({
                ...prev,
                [field]: ''
            }));
        }
    };

    const handleAddSubmit = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await createSettings(formData);
            setShowAddModal(false);
            resetForm();
            await fetchSettings();
            showAlert('Attendance settings created successfully!', 'success');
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
            await updateSettings(selectedSettings.company, formData);
            setShowEditModal(false);
            resetForm();
            await fetchSettings();
            showAlert('Attendance settings updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        setSubmitLoading(true);
        try {
            await deleteSettings(selectedSettings.company);
            setShowDeleteModal(false);
            await fetchSettings();
            showAlert('Attendance settings deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedSettings(null);
        }
    };

    // Get tracking method badge class
    const getTrackingMethodBadge = (method) => {
        switch (method) {
            case 'biometric':
                return 'bg-primary text-white';
            case 'card':
                return 'bg-info text-white';
            case 'mobile':
                return 'bg-success text-white';
            case 'manual':
                return 'bg-warning text-dark';
            default:
                return 'bg-secondary text-white';
        }
    };

    // Filter and search
    const filteredSettings = useMemo(() => {
        return settings.map(setting => ({
            ...setting,
            company_name: getCompanyName(setting.company)
        })).filter(setting => {
            const matchesSearch = searchTerm === '' ||
                setting.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                setting.tracking_methods?.some(method => method.toLowerCase().includes(searchTerm.toLowerCase()));

            const matchesCompany = companyFilter === '' || setting.company_name === companyFilter;

            const matchesStatus = statusFilter === '' ||
                (statusFilter === 'active' && setting.auto_lock_enabled) ||
                (statusFilter === 'inactive' && !setting.auto_lock_enabled);

            return matchesSearch && matchesCompany && matchesStatus;
        });
    }, [settings, searchTerm, companyFilter, statusFilter, getCompanyName]);

    // Pagination
    const totalPages = Math.ceil(filteredSettings.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentSettings = filteredSettings.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, companyFilter, statusFilter]);

    // Clear all filters
    const clearFilters = () => {
        setSearchTerm('');
        setCompanyFilter('');
        setStatusFilter('');
        setCurrentPage(1);
    };

    // Get unique values for filters
    const filterOptions = useMemo(() => {
        const companyNames = [...new Set(settings.map(setting => getCompanyName(setting.company)).filter(Boolean))];
        return { companyNames };
    }, [settings, getCompanyName]);

    // ✅ LOADING STATE: Show loading while checking permissions
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Attendance Management" title="Attendance Settings" />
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

    return (
        // ✅ PAGE ACCESS GUARD: Protects entire page
        <PageAccessGuard featureName="attendance-settings" requiredAction="view">
            <>
                <PageTitle subName="Attendance Management" title="Attendance Settings" />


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
                                    <div className="d-flex align-items-center gap-3">
                                        <CardTitle as={'h4'} className="mb-0">Attendance Settings</CardTitle>
                                    </div>

                                    {/* ✅ PERMISSION-PROTECTED: Create button */}
                                    {uiPermissions.canCreate && (
                                        <Button variant="primary" size="sm" onClick={handleAddClick}>
                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                            Add Settings
                                        </Button>
                                    )}
                                </div>

                                {/* Search and filters section */}
                                <Row className="g-3">
                                    <Col md={4}>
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
                                    <Col md={3}>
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
                                    <Col md={3}>
                                        <Form.Select
                                            value={statusFilter}
                                            onChange={(e) => setStatusFilter(e.target.value)}
                                        >
                                            <option value="">All Status</option>
                                            <option value="active">Auto-Lock Enabled</option>
                                            <option value="inactive">Auto-Lock Disabled</option>
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Button
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                            disabled={!searchTerm && !companyFilter && !statusFilter}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear
                                        </Button>
                                    </Col>
                                </Row>

                                {(searchTerm || companyFilter || statusFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredSettings.length} of {settings.length} settings
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {companyFilter && <span className="ms-1">• Company: {companyFilter}</span>}
                                            {statusFilter && <span className="ms-1">• Status: {statusFilter}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {loading ? (
                                    <div className="text-center py-5">
                                        <div className="spinner-border text-primary" role="status">
                                            <span className="visually-hidden">Loading...</span>
                                        </div>
                                        <p className="text-muted mt-2">Loading attendance settings...</p>
                                    </div>
                                ) : filteredSettings.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:document-text-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Settings Found</h5>
                                        <p className="text-muted">
                                            {searchTerm ? 'No settings match your search criteria.' : 'No attendance settings have been configured yet.'}
                                        </p>
                                        {uiPermissions.canCreate && !searchTerm && (
                                            <Button variant="primary" onClick={handleAddClick}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Create First Setting
                                            </Button>
                                        )}
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th style={{ width: '50px' }}>#</th>
                                                    <th>Company</th>
                                                    <th>Tracking Methods</th>
                                                    <th>Working Days</th>
                                                    <th>Work Hours</th>
                                                    <th>Features</th>
                                                    <th>Auto-Lock</th>
                                                    <th style={{ width: '120px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentSettings.map((setting, idx) => (
                                                    <tr key={setting.id}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon icon="solar:buildings-broken" className="text-primary fs-18" />
                                                                </div>
                                                                <span className="text-dark fw-medium fs-15">
                                                                    {setting.company_name || 'Unknown Company'}
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex flex-wrap gap-1">
                                                                {setting.tracking_methods?.map(method => (
                                                                    <Badge key={method} bg="primary" className="fs-11">
                                                                        {method}
                                                                    </Badge>
                                                                )) || <span className="text-muted">None</span>}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex flex-wrap gap-1">
                                                                {setting.working_days?.map(day => (
                                                                    <Badge key={day} bg="secondary" className="fs-11">
                                                                        {day.substring(0, 3)}
                                                                    </Badge>
                                                                ))}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <Badge bg="info" className="fs-12">
                                                                {formatTimeHours(setting.standard_work_hours || 0)}

                                                                {/* {setting.standard_work_hours || 8} hrs */}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex flex-wrap gap-1">
                                                                {setting.overtime_enabled && (
                                                                    <Badge bg="success" className="fs-11">OT</Badge>
                                                                )}
                                                                {setting.geolocation_required && (
                                                                    <Badge bg="warning" className="fs-11">GPS</Badge>
                                                                )}
                                                                {setting.strict_attendance && (
                                                                    <Badge bg="danger" className="fs-11">Strict</Badge>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            {setting.auto_lock_enabled ? (
                                                                <Badge bg="success" className="fs-12">Day {setting.lock_day_of_month}</Badge>
                                                            ) : (
                                                                <Badge bg="secondary" className="fs-12">Disabled</Badge>
                                                            )}
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-2">
                                                                {/* ✅ ALWAYS SHOW: View button */}
                                                                <Button
                                                                    variant="light"
                                                                    size="sm"
                                                                    title="View Settings"
                                                                    onClick={() => handleViewClick(setting)}
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" className="align-middle fs-18" />
                                                                </Button>

                                                                {/* ✅ PERMISSION-PROTECTED: Edit button */}
                                                                {uiPermissions.canUpdate && (
                                                                    <Button
                                                                        variant="soft-primary"
                                                                        size="sm"
                                                                        title="Edit Settings"
                                                                        onClick={() => handleEditClick(setting)}
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" className="align-middle fs-18" />
                                                                    </Button>
                                                                )}

                                                                {/* ✅ PERMISSION-PROTECTED: Delete button */}
                                                                {uiPermissions.canDelete && (
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        title="Delete Settings"
                                                                        onClick={() => handleDeleteClick(setting)}
                                                                    >
                                                                        <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="align-middle fs-18" />
                                                                    </Button>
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

                {/* Keep all your existing modals exactly as they are */}
                {/* Add Settings Modal */}
                <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Add Attendance Settings
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        <Tabs defaultActiveKey="basic" className="mb-3">
                            <Tab eventKey="basic" title="Basic Settings">
                                <Form>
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

                                    <Form.Group className="mb-3">
                                        <Form.Label>Standard Work Hours per Day <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="standard_work_hours"
                                            value={formData.standard_work_hours}
                                            onChange={handleInputChange}
                                            min="1"
                                            max="24"
                                            step="0.5"
                                            isInvalid={!!formErrors.standard_work_hours}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.standard_work_hours}
                                        </Form.Control.Feedback>
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Week Start Day</Form.Label>
                                        <Form.Select
                                            name="week_start_date"
                                            value={formData.week_start_date}
                                            onChange={handleInputChange}
                                        >
                                            {weekStartOptions.map(option => (
                                                <option key={option.value} value={option.value}>
                                                    {option.label}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Text className="text-muted">
                                            Select which day the work week starts
                                        </Form.Text>
                                    </Form.Group>

                                    <div className="row">
                                        <div className="col-md-6">
                                            <Form.Check
                                                type="checkbox"
                                                name="overtime_enabled"
                                                checked={formData.overtime_enabled}
                                                onChange={handleInputChange}
                                                label="Enable Overtime Tracking"
                                                className="mb-3"
                                            />
                                        </div>
                                        <div className="col-md-6">
                                            <Form.Check
                                                type="checkbox"
                                                name="geolocation_required"
                                                checked={formData.geolocation_required}
                                                onChange={handleInputChange}
                                                label="Require Geolocation"
                                                className="mb-3"
                                            />
                                        </div>
                                    </div>

                                    <Form.Check
                                        type="checkbox"
                                        name="strict_attendance"
                                        checked={formData.strict_attendance}
                                        onChange={handleInputChange}
                                        label="Strict Attendance Mode"
                                        className="mb-3"
                                    />
                                </Form>
                            </Tab>

                            <Tab eventKey="tracking" title="Tracking Methods">
                                <div className="mb-3">
                                    <Form.Label>Select Tracking Methods <span className="text-danger">*</span></Form.Label>
                                    <p className="text-muted mb-3">Choose how employees can record their attendance</p>
                                </div>

                                <Row>
                                    {trackingMethodOptions.map((option) => (
                                        <Col md={6} key={option.value} className="mb-3">
                                            <div
                                                className={`border rounded p-3 cursor-pointer h-100 ${formData.tracking_methods?.includes(option.value)
                                                    ? 'border-primary bg-primary bg-opacity-10'
                                                    : 'border-light'
                                                    }`}
                                                onClick={() => handleMultiSelectChange('tracking_methods', option.value)}
                                                style={{ cursor: 'pointer' }}
                                            >
                                                <div className="d-flex align-items-center">
                                                    <IconifyIcon icon={option.icon} className="fs-24 me-3 text-primary" />
                                                    <div>
                                                        <h6 className="mb-1">{option.label}</h6>
                                                        <Form.Check
                                                            type="checkbox"
                                                            checked={formData.tracking_methods?.includes(option.value) || false}
                                                            onChange={() => { }}
                                                            label={`Enable ${option.label} tracking`}
                                                            className="text-muted"
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        </Col>
                                    ))}
                                </Row>

                                {formErrors.tracking_methods && (
                                    <div className="text-danger fs-13 mt-2">{formErrors.tracking_methods}</div>
                                )}
                            </Tab>

                            <Tab eventKey="schedule" title="Working Days">
                                <div className="mb-3">
                                    <Form.Label>Select Working Days <span className="text-danger">*</span></Form.Label>
                                    <p className="text-muted mb-3">Choose the days when employees are expected to work</p>
                                </div>

                                <Row>
                                    {workingDayOptions.map((day) => (
                                        <Col md={3} key={day.value} className="mb-3">
                                            <div
                                                className={`border rounded p-3 text-center cursor-pointer ${formData.working_days?.includes(day.value)
                                                    ? 'border-primary bg-primary bg-opacity-10'
                                                    : 'border-light'
                                                    }`}
                                                onClick={() => handleMultiSelectChange('working_days', day.value)}
                                                style={{ cursor: 'pointer' }}
                                            >
                                                <h6 className="mb-1">{day.short}</h6>
                                                <Form.Check
                                                    type="checkbox"
                                                    checked={formData.working_days?.includes(day.value) || false}
                                                    onChange={() => { }}
                                                    label={day.label}
                                                    className="text-muted fs-13"
                                                />
                                            </div>
                                        </Col>
                                    ))}
                                </Row>

                                {formErrors.working_days && (
                                    <div className="text-danger fs-13 mt-2">{formErrors.working_days}</div>
                                )}
                            </Tab>

                            <Tab eventKey="autolock" title="Auto-Lock Settings">
                                <Form.Check
                                    type="checkbox"
                                    name="auto_lock_enabled"
                                    checked={formData.auto_lock_enabled}
                                    onChange={handleInputChange}
                                    label="Enable Automatic Monthly Locking"
                                    className="mb-3"
                                />

                                {formData.auto_lock_enabled && (
                                    <div className="ms-4">
                                        <Form.Group className="mb-3">
                                            <Form.Label>Lock Day of Month (1-31)</Form.Label>
                                            <Form.Control
                                                type="number"
                                                name="lock_day_of_month"
                                                value={formData.lock_day_of_month}
                                                onChange={handleInputChange}
                                                min="1"
                                                max="31"
                                                isInvalid={!!formErrors.lock_day_of_month}
                                                style={{ width: '150px' }}
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.lock_day_of_month}
                                            </Form.Control.Feedback>
                                            <Form.Text className="text-muted">
                                                Previous month&apos;s attendance will be locked on this day each month
                                            </Form.Text>
                                        </Form.Group>
                                    </div>
                                )}
                            </Tab>
                        </Tabs>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowAddModal(false)}>
                            Cancel
                        </Button>
                        <Button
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
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Edit Settings Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Attendance Settings
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        {/* Same content as Add modal but with disabled company field */}
                        <Tabs defaultActiveKey="basic" className="mb-3">
                            <Tab eventKey="basic" title="Basic Settings">
                                <Form>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="company"
                                            value={formData.company}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.company}
                                            disabled={true}
                                        >
                                            <option value="">Select Company</option>
                                            {companies.map(company => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Text className="text-muted">
                                            Company cannot be changed for existing settings
                                        </Form.Text>
                                    </Form.Group>

                                    {/* Rest of the form fields same as Add modal */}
                                    <Form.Group className="mb-3">
                                        <Form.Label>Standard Work Hours per Day <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="standard_work_hours"
                                            value={formData.standard_work_hours}
                                            onChange={handleInputChange}
                                            min="1"
                                            max="24"
                                            step="0.5"
                                            isInvalid={!!formErrors.standard_work_hours}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.standard_work_hours}
                                        </Form.Control.Feedback>
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Week Start Day</Form.Label>
                                        <Form.Select
                                            name="week_start_date"
                                            value={formData.week_start_date}
                                            onChange={handleInputChange}
                                        >
                                            {weekStartOptions.map(option => (
                                                <option key={option.value} value={option.value}>
                                                    {option.label}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Text className="text-muted">
                                            Select which day the work week starts
                                        </Form.Text>
                                    </Form.Group>

                                    <div className="row">
                                        <div className="col-md-6">
                                            <Form.Check
                                                type="checkbox"
                                                name="overtime_enabled"
                                                checked={formData.overtime_enabled}
                                                onChange={handleInputChange}
                                                label="Enable Overtime Tracking"
                                                className="mb-3"
                                            />
                                        </div>
                                        <div className="col-md-6">
                                            <Form.Check
                                                type="checkbox"
                                                name="geolocation_required"
                                                checked={formData.geolocation_required}
                                                onChange={handleInputChange}
                                                label="Require Geolocation"
                                                className="mb-3"
                                            />
                                        </div>
                                    </div>

                                    <Form.Check
                                        type="checkbox"
                                        name="strict_attendance"
                                        checked={formData.strict_attendance}
                                        onChange={handleInputChange}
                                        label="Strict Attendance Mode"
                                        className="mb-3"
                                    />
                                </Form>
                            </Tab>

                            <Tab eventKey="tracking" title="Tracking Methods">
                                <div className="mb-3">
                                    <Form.Label>Select Tracking Methods <span className="text-danger">*</span></Form.Label>
                                    <p className="text-muted mb-3">Choose how employees can record their attendance</p>
                                </div>

                                <Row>
                                    {trackingMethodOptions.map((option) => (
                                        <Col md={6} key={option.value} className="mb-3">
                                            <div
                                                className={`border rounded p-3 cursor-pointer h-100 ${formData.tracking_methods?.includes(option.value)
                                                    ? 'border-primary bg-primary bg-opacity-10'
                                                    : 'border-light'
                                                    }`}
                                                onClick={() => handleMultiSelectChange('tracking_methods', option.value)}
                                                style={{ cursor: 'pointer' }}
                                            >
                                                <div className="d-flex align-items-center">
                                                    <IconifyIcon icon={option.icon} className="fs-24 me-3 text-primary" />
                                                    <div>
                                                        <h6 className="mb-1">{option.label}</h6>
                                                        <Form.Check
                                                            type="checkbox"
                                                            checked={formData.tracking_methods?.includes(option.value) || false}
                                                            onChange={() => { }}
                                                            label={`Enable ${option.label} tracking`}
                                                            className="text-muted"
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        </Col>
                                    ))}
                                </Row>

                                {formErrors.tracking_methods && (
                                    <div className="text-danger fs-13 mt-2">{formErrors.tracking_methods}</div>
                                )}
                            </Tab>

                            <Tab eventKey="schedule" title="Working Days">
                                <div className="mb-3">
                                    <Form.Label>Select Working Days <span className="text-danger">*</span></Form.Label>
                                    <p className="text-muted mb-3">Choose the days when employees are expected to work</p>
                                </div>

                                <Row>
                                    {workingDayOptions.map((day) => (
                                        <Col md={3} key={day.value} className="mb-3">
                                            <div
                                                className={`border rounded p-3 text-center cursor-pointer ${formData.working_days?.includes(day.value)
                                                    ? 'border-primary bg-primary bg-opacity-10'
                                                    : 'border-light'
                                                    }`}
                                                onClick={() => handleMultiSelectChange('working_days', day.value)}
                                                style={{ cursor: 'pointer' }}
                                            >
                                                <h6 className="mb-1">{day.short}</h6>
                                                <Form.Check
                                                    type="checkbox"
                                                    checked={formData.working_days?.includes(day.value) || false}
                                                    onChange={() => { }}
                                                    label={day.label}
                                                    className="text-muted fs-13"
                                                />
                                            </div>
                                        </Col>
                                    ))}
                                </Row>

                                {formErrors.working_days && (
                                    <div className="text-danger fs-13 mt-2">{formErrors.working_days}</div>
                                )}
                            </Tab>

                            <Tab eventKey="autolock" title="Auto-Lock Settings">
                                <Form.Check
                                    type="checkbox"
                                    name="auto_lock_enabled"
                                    checked={formData.auto_lock_enabled}
                                    onChange={handleInputChange}
                                    label="Enable Automatic Monthly Locking"
                                    className="mb-3"
                                />

                                {formData.auto_lock_enabled && (
                                    <div className="ms-4">
                                        <Form.Group className="mb-3">
                                            <Form.Label>Lock Day of Month (1-31)</Form.Label>
                                            <Form.Control
                                                type="number"
                                                name="lock_day_of_month"
                                                value={formData.lock_day_of_month}
                                                onChange={handleInputChange}
                                                min="1"
                                                max="31"
                                                isInvalid={!!formErrors.lock_day_of_month}
                                                style={{ width: '150px' }}
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.lock_day_of_month}
                                            </Form.Control.Feedback>
                                            <Form.Text className="text-muted">
                                                Previous month&apos;s attendance will be locked on this day each month
                                            </Form.Text>
                                        </Form.Group>
                                    </div>
                                )}
                            </Tab>
                        </Tabs>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowEditModal(false)}>
                            Cancel
                        </Button>
                        <Button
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
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* View Settings Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Attendance Settings Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedSettings && (
                            <div>
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Company</label>
                                            <p className="text-muted mb-0">{getCompanyName(selectedSettings.company)}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Standard Work Hours</label>
                                            <p className="mb-0">
                                                <Badge bg="info" className="fs-12">
                                                    {selectedSettings.standard_work_hours} hours/day
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Week Start Day</label>
                                            <p className="mb-0">
                                                <Badge bg="secondary" className="fs-12">
                                                    {weekStartOptions.find(opt => opt.value === selectedSettings.week_start_date)?.label || 'Saturday'}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Tracking Methods</label>
                                    <div className="d-flex flex-wrap gap-2">
                                        {selectedSettings.tracking_methods?.map(method => (
                                            <span key={method} className={`badge ${getTrackingMethodBadge(method)} fs-12 px-2 py-1`}>
                                                {method}
                                            </span>
                                        )) || <span className="text-muted">None configured</span>}
                                    </div>
                                </div>

                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Working Days</label>
                                    <div className="d-flex flex-wrap gap-2">
                                        {selectedSettings.working_days?.map(day => {
                                            const dayOption = workingDayOptions.find(d => d.value === day);
                                            return (
                                                <Badge key={day} bg="secondary" className="fs-12">
                                                    {dayOption?.label || day}
                                                </Badge>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Features Enabled</label>
                                    <div className="d-flex flex-wrap gap-2">
                                        {selectedSettings.overtime_enabled && (
                                            <Badge bg="success" className="fs-12">Overtime Tracking</Badge>
                                        )}
                                        {selectedSettings.geolocation_required && (
                                            <Badge bg="warning" className="fs-12">Geolocation Required</Badge>
                                        )}
                                        {selectedSettings.strict_attendance && (
                                            <Badge bg="danger" className="fs-12">Strict Attendance</Badge>
                                        )}
                                        {!selectedSettings.overtime_enabled && !selectedSettings.geolocation_required && !selectedSettings.strict_attendance && (
                                            <span className="text-muted">None</span>
                                        )}
                                    </div>
                                </div>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Auto-Lock Status</label>
                                            <p className="mb-0">
                                                <span className={`badge ${selectedSettings.auto_lock_enabled ? 'bg-success' : 'bg-secondary'} fs-12 px-2 py-1`}>
                                                    {selectedSettings.auto_lock_enabled ? 'Enabled' : 'Disabled'}
                                                </span>
                                            </p>
                                        </div>
                                    </Col>
                                    {selectedSettings.auto_lock_enabled && (
                                        <Col md={6}>
                                            <div className="mb-3">
                                                <label className="form-label fw-semibold">Lock Day of Month</label>
                                                <p className="mb-0">
                                                    <Badge bg="info" className="fs-12">
                                                        Day {selectedSettings.lock_day_of_month}
                                                    </Badge>
                                                </p>
                                            </div>
                                        </Col>
                                    )}
                                </Row>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowViewModal(false)}>
                            Close
                        </Button>
                        {uiPermissions.canUpdate && (
                            <Button
                                variant="primary"
                                onClick={() => {
                                    setShowViewModal(false);
                                    handleEditClick(selectedSettings);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Settings
                            </Button>
                        )}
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
                                <p className="mb-3">Are you sure you want to delete these attendance settings? This action cannot be undone.</p>
                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="avatar-md bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:settings-minimalistic-broken" className="text-danger fs-24" />
                                        </div>
                                        <div>
                                            <h6 className="mb-1">{getCompanyName(selectedSettings.company)}</h6>
                                            <p className="text-muted mb-0">
                                                {selectedSettings.tracking_methods?.length || 0} tracking methods,
                                                {selectedSettings.working_days?.length || 0} working days
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
                            Cancel
                        </Button>
                        <Button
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
                        </Button>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard >
    );
};

export default AttendanceSettingsPage;