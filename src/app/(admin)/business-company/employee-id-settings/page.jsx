'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Tab, Tabs } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import { secureTokenManager } from '@/utils/secureTokenManager';

const EmployeeIDSettingsManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    const [settings, setSettings] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [locations, setLocations] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [companyFilter, setCompanyFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(5);

    // Modal states
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showPreviewModal, setShowPreviewModal] = useState(false);
    const [showAnalysisModal, setShowAnalysisModal] = useState(false);
    const [showGenerateModal, setShowGenerateModal] = useState(false);

    // Form states
    const [selectedSettings, setSelectedSettings] = useState(null);
    const [formData, setFormData] = useState({
        company: '',
        use_company_prefix: true,
        use_location_prefix: true,
        use_department_prefix: false,
        id_format: '{company_prefix}{location_prefix}{id_number}',
        id_length: 4,
        padding_type: '0',
        starting_number: 1,
        separator: '',
        case_format: 'upper',
        analyze_existing_ids: true,
        allow_duplicates: false,
        is_active: true
    });
    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Preview and generation states
    const [previewData, setPreviewData] = useState(null);
    const [analysisData, setAnalysisData] = useState(null);
    const [previewForm, setPreviewForm] = useState({
        location_id: '',
        department_id: ''
    });
    const [generateForm, setGenerateForm] = useState({
        location_id: '',
        department_id: ''
    });
    const [generatedID, setGeneratedID] = useState('');

    // ✅ PERMISSIONS: Hook for employee ID settings permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('employee-id-settings', ['view', 'create', 'update', 'delete', 'analysis', 'generate', 'preview']);

    // ✅ PERMISSIONS: UI permissions object
    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canAnalyze: hasPermission('analysis'),
        canGenerate: hasPermission('generate'),
        canPreview: hasPermission('preview'),
        canManage: hasAnyPermission(['create', 'update', 'delete', 'analysis', 'generate', 'preview']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete', 'analysis', 'generate', 'preview']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // Constants
    const ID_FORMAT_CHOICES = [
        { value: '{company_prefix}{location_prefix}{department_prefix}{id_number}', label: 'All Prefixes + Number' },
        { value: '{company_prefix}{location_prefix}{id_number}', label: 'Company + Location + Number' },
        { value: '{company_prefix}{department_prefix}{id_number}', label: 'Company + Department + Number' },
        { value: '{company_prefix}{id_number}', label: 'Company + Number' },
        { value: '{location_prefix}{department_prefix}{id_number}', label: 'Location + Department + Number' },
        { value: '{location_prefix}{id_number}', label: 'Location + Number' },
        { value: '{department_prefix}{id_number}', label: 'Department + Number' },
        { value: '{id_number}', label: 'Number Only' },
        { value: '{company_prefix}-{location_prefix}-{department_prefix}-{id_number}', label: 'All Prefixes with Hyphens' },
        { value: '{company_prefix}-{location_prefix}-{id_number}', label: 'Company-Location-Number' },
        { value: '{company_prefix}-{department_prefix}-{id_number}', label: 'Company-Department-Number' },
        { value: '{company_prefix}-{id_number}', label: 'Company-Number' }
    ];

    const PADDING_CHOICES = [
        { value: '0', label: 'Zero Padding (001, 002, 003)' },
        { value: 'none', label: 'No Padding (1, 2, 3)' }
    ];

    const CASE_FORMAT_CHOICES = [
        { value: 'upper', label: 'UPPERCASE' },
        { value: 'lower', label: 'lowercase' },
        { value: 'title', label: 'Title Case' },
        { value: 'original', label: 'Original Case' }
    ];

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 4000);
    }, []);

    const handleItemsPerPageChange = (newItemsPerPage) => {
        setItemsPerPage(newItemsPerPage);
        setCurrentPage(1);
    };

    // API Functions
    const fetchSettings = useCallback(async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-employeeID-settings/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setSettings(data.results || data);
            } else {
                throw new Error('Failed to fetch employee ID settings');
            }
        } catch (error) {
            // console.error('Error fetching settings:', error);
            showAlert('Failed to fetch employee ID settings', 'danger');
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

    const fetchLocations = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setLocations(data);
            }
        } catch (error) {
            // console.error('Error fetching locations:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchDepartments = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-department/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setDepartments(data);
            }
        } catch (error) {
            // console.error('Error fetching departments:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            // console.log('✅ User has view permission, loading employee ID settings...');
            fetchSettings();
            fetchCompanies();
            fetchLocations();
            fetchDepartments();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            // console.log('❌ User does not have view permission, skipping data load');
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchSettings, fetchCompanies, fetchLocations, fetchDepartments]);

    const createSettings = async (settingsData) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-employeeID-settings/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(settingsData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create employee ID settings');
        }

        return response.json();
    };

    const updateSettings = async (id, settingsData) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-employeeID-settings/${id}/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(settingsData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update employee ID settings');
        }

        return response.json();
    };

    const deleteSettings = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-employeeID-settings/${id}/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete employee ID settings');
        }
    };

    const getPreview = async (settingsId, locationId = '', departmentId = '') => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-employeeID-settings/preview/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify({
                location_id: locationId,
                department_id: departmentId
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to get preview');
        }

        return response.json();
    };

    const generateEmployeeID = async (locationId, departmentId = '') => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-employeeID-settings/generate-employee-id/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify({
                location_id: locationId,
                department_id: departmentId
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to generate employee ID');
        }

        return response.json();
    };

    const analyzeExistingIDs = async (settingsId) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-employeeID-settings/${settingsId}/analyze-existing-ids/`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to analyze existing IDs');
        }

        return response.json();
    };

    const resetForm = () => {
        setFormData({
            company: '',
            use_company_prefix: true,
            use_location_prefix: true,
            use_department_prefix: false,
            id_format: '{company_prefix}{location_prefix}{id_number}',
            id_length: 4,
            padding_type: '0',
            starting_number: 1,
            separator: '',
            case_format: 'upper',
            analyze_existing_ids: true,
            allow_duplicates: false,
            is_active: true
        });
        setFormErrors({});
        setSelectedSettings(null);
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.company) {
            errors.company = 'Company is required';
        }

        if (!formData.id_format) {
            errors.id_format = 'ID format is required';
        }

        if (formData.id_length < 1 || formData.id_length > 10) {
            errors.id_length = 'ID length must be between 1 and 10';
        }

        if (formData.starting_number < 1) {
            errors.starting_number = 'Starting number must be at least 1';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // Modal Handlers
    const handleAddClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create employee ID settings', 'warning');
            return;
        }
        resetForm();
        setShowAddModal(true);
    };

    const handleEditClick = (settings) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update employee ID settings', 'warning');
            return;
        }
        setSelectedSettings(settings);
        setFormData({
            company: settings.company || '',
            use_company_prefix: settings.use_company_prefix !== undefined ? settings.use_company_prefix : true,
            use_location_prefix: settings.use_location_prefix !== undefined ? settings.use_location_prefix : true,
            use_department_prefix: settings.use_department_prefix !== undefined ? settings.use_department_prefix : false,
            id_format: settings.id_format || '{company_prefix}{location_prefix}{id_number}',
            id_length: settings.id_length || 4,
            padding_type: settings.padding_type || '0',
            starting_number: settings.starting_number || 1,
            separator: settings.separator || '',
            case_format: settings.case_format || 'upper',
            analyze_existing_ids: settings.analyze_existing_ids !== undefined ? settings.analyze_existing_ids : true,
            allow_duplicates: settings.allow_duplicates !== undefined ? settings.allow_duplicates : false,
            is_active: settings.is_active !== undefined ? settings.is_active : true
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
            showAlert('You do not have permission to delete employee ID settings', 'warning');
            return;
        }
        setSelectedSettings(settings);
        setShowDeleteModal(true);
    };

    const handlePreviewClick = (settings) => {
        setSelectedSettings(settings);
        setPreviewForm({
            location_id: '',
            department_id: ''
        });
        setPreviewData(null);
        setShowPreviewModal(true);
    };

    const handleAnalysisClick = async (settings) => {
        setSelectedSettings(settings);
        try {
            setSubmitLoading(true);
            const analysis = await analyzeExistingIDs(settings.id);
            setAnalysisData(analysis);
            setShowAnalysisModal(true);
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleGenerateClick = (settings) => {
        setSelectedSettings(settings);
        setGenerateForm({
            location_id: '',
            department_id: ''
        });
        setGeneratedID('');
        setShowGenerateModal(true);
    };

    // Form Handlers
    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : (type === 'number' ? parseInt(value) || 0 : value)
        }));

        // Clear error when user starts typing
        if (formErrors[name]) {
            setFormErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    const handlePreviewFormChange = (e) => {
        const { name, value } = e.target;
        setPreviewForm(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleGenerateFormChange = (e) => {
        const { name, value } = e.target;
        setGenerateForm(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleGeneratePreview = async () => {
        if (!previewForm.location_id) {
            showAlert('Please select a location', 'danger');
            return;
        }

        try {
            setSubmitLoading(true);
            const preview = await getPreview(selectedSettings.id, previewForm.location_id, previewForm.department_id);
            setPreviewData(preview);
            showAlert('Preview generated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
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
            showAlert('Employee ID settings created successfully!', 'success');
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
            await updateSettings(selectedSettings.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchSettings();
            showAlert('Employee ID settings updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        setSubmitLoading(true);
        try {
            await deleteSettings(selectedSettings.id);
            setShowDeleteModal(false);
            await fetchSettings();
            showAlert('Employee ID settings deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedSettings(null);
        }
    };

    const handleGenerateID = async () => {
        if (!generateForm.location_id) {
            showAlert('Please select a location', 'danger');
            return;
        }

        try {
            setSubmitLoading(true);
            const result = await generateEmployeeID(generateForm.location_id, generateForm.department_id);
            setGeneratedID(result.employee_id);
            showAlert('Employee ID generated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    // Get filtered locations and departments for selected company
    const getCompanyLocations = (companyId) => {
        return locations.filter(loc => loc.company == companyId);
    };

    const getCompanyDepartments = (companyId) => {
        return departments.filter(dept => dept.company == companyId);
    };

    // Filter and search
    const filteredSettings = useMemo(() => {
        return settings.filter(setting => {
            const matchesSearch = searchTerm === '' ||
                setting.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                setting.id_format?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCompany = companyFilter === '' || setting.company_name === companyFilter;

            return matchesSearch && matchesCompany;
        });
    }, [settings, searchTerm, companyFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredSettings.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentSettings = filteredSettings.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, companyFilter, itemsPerPage]);

    // Clear all filters
    const clearFilters = () => {
        setSearchTerm('');
        setCompanyFilter('');
        setCurrentPage(1);
    };

    // Get unique company names for filter
    const filterOptions = useMemo(() => {
        const companyNames = [...new Set(settings.map(setting => setting.company_name).filter(Boolean))];
        return { companyNames };
    }, [settings]);

    // PERMISSIONS: Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Company Management" title="Employee ID Settings Management" />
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
                <PageTitle subName="Company Management" title="Employee ID Settings Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading employee ID settings...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="employee-id-settings" requiredAction="view">
            <>
                <PageTitle subName="Company Management" title="Employee ID Settings Management" />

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
                                    <CardTitle as={'h4'} className="mb-0">Employee ID Settings</CardTitle>
                                    <div className="d-flex gap-2">
                                        {uiPermissions.canCreate && (
                                            <Button variant="primary" size="sm" onClick={handleAddClick}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Add Settings
                                            </Button>
                                        )}
                                    </div>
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
                                        <Button
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                            disabled={!searchTerm && !companyFilter}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear
                                        </Button>
                                    </Col>
                                </Row>

                                {/* Sort and Pagination Controls */}
                                <div className="d-flex justify-content-end align-items-center mt-3">
                                    <div className="d-flex align-items-center gap-2">
                                        <span className="text-muted small">Show:</span>
                                        <Form.Select
                                            size="sm"
                                            style={{ width: 'auto' }}
                                            value={itemsPerPage}
                                            onChange={(e) => handleItemsPerPageChange(Number(e.target.value))}
                                        >
                                            <option value={5}>5</option>
                                            <option value={10}>10</option>
                                            <option value={20}>20</option>
                                            <option value={50}>50</option>
                                            <option value={100}>100</option>
                                        </Form.Select>
                                        <span className="text-muted small">per page</span>
                                    </div>
                                </div>

                                {/* Filter Summary */}
                                {(searchTerm || companyFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredSettings.length} of {settings.length} settings
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {companyFilter && <span className="ms-1">• Company: {companyFilter}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentSettings.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:settings-minimalistic-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Employee ID Settings Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredSettings.length === 0 && settings.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "Get started by adding employee ID settings for your companies"
                                            }
                                        </p>
                                        {filteredSettings.length === 0 && settings.length > 0 ? (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        ) : (
                                            <>
                                                {uiPermissions.canCreate && (
                                                    <Button variant="primary" onClick={handleAddClick}>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Add Settings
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
                                                    <th>Company</th>
                                                    <th>ID Format</th>
                                                    <th>Length</th>
                                                    <th>Starting #</th>
                                                    <th>Status</th>
                                                    <th>Prefixes</th>
                                                    <th style={{ width: '200px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentSettings.map((setting, idx) => (
                                                    <tr key={setting.id}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon icon="solar:settings-minimalistic-broken" className="text-primary fs-18" />
                                                                </div>
                                                                <div>
                                                                    <span className="text-dark fw-medium fs-15">
                                                                        {setting.company_name || 'Unknown Company'}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <code className="text-primary fs-13">
                                                                {setting.id_format}
                                                            </code>
                                                        </td>
                                                        <td>
                                                            <Badge bg="info" className="fs-12">
                                                                {setting.id_length} digits
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <Badge bg="secondary" className="fs-12">
                                                                {setting.starting_number}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <span className={`badge ${setting.is_active ? 'bg-success' : 'bg-danger'} fs-12 px-2 py-1`}>
                                                                {setting.is_active ? 'Active' : 'Inactive'}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex flex-wrap gap-1">
                                                                {setting.use_company_prefix && (
                                                                    <Badge bg="primary" className="fs-11">Co</Badge>
                                                                )}
                                                                {setting.use_location_prefix && (
                                                                    <Badge bg="warning" className="fs-11">Loc</Badge>
                                                                )}
                                                                {setting.use_department_prefix && (
                                                                    <Badge bg="info" className="fs-11">Dept</Badge>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <Button
                                                                    variant="light"
                                                                    size="sm"
                                                                    title="View Settings"
                                                                    onClick={() => handleViewClick(setting)}
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" className="align-middle fs-16" />
                                                                </Button>
                                                                {uiPermissions.canPreview && (
                                                                    <Button
                                                                        variant="soft-info"
                                                                        size="sm"
                                                                        title="Preview ID"
                                                                        onClick={() => handlePreviewClick(setting)}
                                                                    >
                                                                        <IconifyIcon icon="solar:document-text-broken" className="align-middle fs-16" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canAnalyze && (
                                                                    <Button
                                                                        variant="soft-warning"
                                                                        size="sm"
                                                                        title="Analysis"
                                                                        onClick={() => handleAnalysisClick(setting)}
                                                                    >
                                                                        <IconifyIcon icon="solar:chart-2-broken" className="align-middle fs-16" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canGenerate && (
                                                                    <Button
                                                                        variant="soft-success"
                                                                        size="sm"
                                                                        title="Generate ID"
                                                                        onClick={() => handleGenerateClick(setting)}
                                                                    >
                                                                        <IconifyIcon icon="solar:add-circle-broken" className="align-middle fs-16" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canUpdate && (
                                                                    <Button
                                                                        variant="soft-primary"
                                                                        size="sm"
                                                                        title="Edit Settings"
                                                                        onClick={() => handleEditClick(setting)}
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" className="align-middle fs-16" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        title="Delete Settings"
                                                                        onClick={() => handleDeleteClick(setting)}
                                                                    >
                                                                        <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="align-middle fs-16" />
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
                                        <div className="d-flex align-items-center gap-3">
                                            <div className="text-muted">
                                                Showing {startIndex + 1} to {Math.min(endIndex, filteredSettings.length)} of {filteredSettings.length} setting{filteredSettings.length !== 1 ? 's' : ''}
                                                {filteredSettings.length !== settings.length && (
                                                    <span className="text-info ms-1">
                                                        (filtered from {settings.length} total)
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="d-flex align-items-center gap-3">
                                            {/* Items per page selector */}
                                            <div className="d-flex align-items-center gap-2">
                                                <span className="text-muted small">Rows per page:</span>
                                                <Form.Select
                                                    size="sm"
                                                    style={{ width: '70px' }}
                                                    value={itemsPerPage}
                                                    onChange={(e) => handleItemsPerPageChange(Number(e.target.value))}
                                                >
                                                    <option value={5}>5</option>
                                                    <option value={10}>10</option>
                                                    <option value={20}>20</option>
                                                    <option value={50}>50</option>
                                                    <option value={100}>100</option>
                                                </Form.Select>
                                            </div>

                                            {/* Pagination navigation */}
                                            {totalPages > 1 && (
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

                                            )}
                                        </div>
                                    </div>
                                </CardFooter>
                            )}
                        </Card>
                    </Col>
                </Row>

                {/* Add Settings Modal */}
                <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Add Employee ID Settings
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

                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>ID Format <span className="text-danger">*</span></Form.Label>
                                                <Form.Select
                                                    name="id_format"
                                                    value={formData.id_format}
                                                    onChange={handleInputChange}
                                                    isInvalid={!!formErrors.id_format}
                                                >
                                                    {ID_FORMAT_CHOICES.map(choice => (
                                                        <option key={choice.value} value={choice.value}>
                                                            {choice.label}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.id_format}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Case Format</Form.Label>
                                                <Form.Select
                                                    name="case_format"
                                                    value={formData.case_format}
                                                    onChange={handleInputChange}
                                                >
                                                    {CASE_FORMAT_CHOICES.map(choice => (
                                                        <option key={choice.value} value={choice.value}>
                                                            {choice.label}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={4}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>ID Length</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    name="id_length"
                                                    value={formData.id_length}
                                                    onChange={handleInputChange}
                                                    min="1"
                                                    max="10"
                                                    isInvalid={!!formErrors.id_length}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.id_length}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                        <Col md={4}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Starting Number</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    name="starting_number"
                                                    value={formData.starting_number}
                                                    onChange={handleInputChange}
                                                    min="1"
                                                    isInvalid={!!formErrors.starting_number}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.starting_number}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                        <Col md={4}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Padding Type</Form.Label>
                                                <Form.Select
                                                    name="padding_type"
                                                    value={formData.padding_type}
                                                    onChange={handleInputChange}
                                                >
                                                    {PADDING_CHOICES.map(choice => (
                                                        <option key={choice.value} value={choice.value}>
                                                            {choice.label}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Separator</Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="separator"
                                            value={formData.separator}
                                            onChange={handleInputChange}
                                            placeholder="e.g., -, _, or leave empty"
                                            maxLength="5"
                                        />
                                        <Form.Text className="text-muted">
                                            Separator between prefix parts (optional)
                                        </Form.Text>
                                    </Form.Group>
                                </Form>
                            </Tab>

                            <Tab eventKey="prefixes" title="Prefix Settings">
                                <Form>
                                    <div className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="use_company_prefix"
                                            checked={formData.use_company_prefix}
                                            onChange={handleInputChange}
                                            label="Use Company Prefix"
                                            className="mb-2"
                                        />
                                        <Form.Text className="text-muted d-block mb-3">
                                            Include company prefix in employee IDs
                                        </Form.Text>
                                    </div>

                                    <div className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="use_location_prefix"
                                            checked={formData.use_location_prefix}
                                            onChange={handleInputChange}
                                            label="Use Location Prefix"
                                            className="mb-2"
                                        />
                                        <Form.Text className="text-muted d-block mb-3">
                                            Include location prefix in employee IDs
                                        </Form.Text>
                                    </div>

                                    <div className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="use_department_prefix"
                                            checked={formData.use_department_prefix}
                                            onChange={handleInputChange}
                                            label="Use Department Prefix"
                                            className="mb-2"
                                        />
                                        <Form.Text className="text-muted d-block mb-3">
                                            Include department prefix in employee IDs
                                        </Form.Text>
                                    </div>
                                </Form>
                            </Tab>

                            <Tab eventKey="advanced" title="Advanced Settings">
                                <Form>
                                    <div className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="analyze_existing_ids"
                                            checked={formData.analyze_existing_ids}
                                            onChange={handleInputChange}
                                            label="Analyze Existing IDs"
                                            className="mb-2"
                                        />
                                        <Form.Text className="text-muted d-block mb-3">
                                            Analyze existing employee IDs to determine next sequence number
                                        </Form.Text>
                                    </div>

                                    <div className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="allow_duplicates"
                                            checked={formData.allow_duplicates}
                                            onChange={handleInputChange}
                                            label="Allow Duplicates"
                                            className="mb-2"
                                        />
                                        <Form.Text className="text-muted d-block mb-3">
                                            Allow duplicate employee IDs (not recommended)
                                        </Form.Text>
                                    </div>

                                    <div className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="is_active"
                                            checked={formData.is_active}
                                            onChange={handleInputChange}
                                            label="Active"
                                            className="mb-2"
                                        />
                                        <Form.Text className="text-muted d-block mb-3">
                                            Whether this setting is currently active
                                        </Form.Text>
                                    </div>
                                </Form>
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

                {/* Edit Settings Modal - Same as Add but with different title and submit handler */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Employee ID Settings
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        {/* Same tabs as Add modal */}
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

                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>ID Format <span className="text-danger">*</span></Form.Label>
                                                <Form.Select
                                                    name="id_format"
                                                    value={formData.id_format}
                                                    onChange={handleInputChange}
                                                    isInvalid={!!formErrors.id_format}
                                                >
                                                    {ID_FORMAT_CHOICES.map(choice => (
                                                        <option key={choice.value} value={choice.value}>
                                                            {choice.label}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.id_format}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Case Format</Form.Label>
                                                <Form.Select
                                                    name="case_format"
                                                    value={formData.case_format}
                                                    onChange={handleInputChange}
                                                >
                                                    {CASE_FORMAT_CHOICES.map(choice => (
                                                        <option key={choice.value} value={choice.value}>
                                                            {choice.label}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={4}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>ID Length</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    name="id_length"
                                                    value={formData.id_length}
                                                    onChange={handleInputChange}
                                                    min="1"
                                                    max="10"
                                                    isInvalid={!!formErrors.id_length}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.id_length}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                        <Col md={4}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Starting Number</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    name="starting_number"
                                                    value={formData.starting_number}
                                                    onChange={handleInputChange}
                                                    min="1"
                                                    isInvalid={!!formErrors.starting_number}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.starting_number}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                        <Col md={4}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Padding Type</Form.Label>
                                                <Form.Select
                                                    name="padding_type"
                                                    value={formData.padding_type}
                                                    onChange={handleInputChange}
                                                >
                                                    {PADDING_CHOICES.map(choice => (
                                                        <option key={choice.value} value={choice.value}>
                                                            {choice.label}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Separator</Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="separator"
                                            value={formData.separator}
                                            onChange={handleInputChange}
                                            placeholder="e.g., -, _, or leave empty"
                                            maxLength="5"
                                        />
                                        <Form.Text className="text-muted">
                                            Separator between prefix parts (optional)
                                        </Form.Text>
                                    </Form.Group>
                                </Form>
                            </Tab>

                            <Tab eventKey="prefixes" title="Prefix Settings">
                                <Form>
                                    <div className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="use_company_prefix"
                                            checked={formData.use_company_prefix}
                                            onChange={handleInputChange}
                                            label="Use Company Prefix"
                                            className="mb-2"
                                        />
                                        <Form.Text className="text-muted d-block mb-3">
                                            Include company prefix in employee IDs
                                        </Form.Text>
                                    </div>

                                    <div className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="use_location_prefix"
                                            checked={formData.use_location_prefix}
                                            onChange={handleInputChange}
                                            label="Use Location Prefix"
                                            className="mb-2"
                                        />
                                        <Form.Text className="text-muted d-block mb-3">
                                            Include location prefix in employee IDs
                                        </Form.Text>
                                    </div>

                                    <div className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="use_department_prefix"
                                            checked={formData.use_department_prefix}
                                            onChange={handleInputChange}
                                            label="Use Department Prefix"
                                            className="mb-2"
                                        />
                                        <Form.Text className="text-muted d-block mb-3">
                                            Include department prefix in employee IDs
                                        </Form.Text>
                                    </div>
                                </Form>
                            </Tab>

                            <Tab eventKey="advanced" title="Advanced Settings">
                                <Form>
                                    <div className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="analyze_existing_ids"
                                            checked={formData.analyze_existing_ids}
                                            onChange={handleInputChange}
                                            label="Analyze Existing IDs"
                                            className="mb-2"
                                        />
                                        <Form.Text className="text-muted d-block mb-3">
                                            Analyze existing employee IDs to determine next sequence number
                                        </Form.Text>
                                    </div>

                                    <div className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="allow_duplicates"
                                            checked={formData.allow_duplicates}
                                            onChange={handleInputChange}
                                            label="Allow Duplicates"
                                            className="mb-2"
                                        />
                                        <Form.Text className="text-muted d-block mb-3">
                                            Allow duplicate employee IDs (not recommended)
                                        </Form.Text>
                                    </div>

                                    <div className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="is_active"
                                            checked={formData.is_active}
                                            onChange={handleInputChange}
                                            label="Active"
                                            className="mb-2"
                                        />
                                        <Form.Text className="text-muted d-block mb-3">
                                            Whether this setting is currently active
                                        </Form.Text>
                                    </div>
                                </Form>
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

                {/* Preview Modal */}
                <Modal show={showPreviewModal} onHide={() => setShowPreviewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                            Employee ID Preview
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedSettings && (
                            <div>
                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Company</label>
                                    <p className="text-muted mb-0">{selectedSettings.company_name}</p>
                                </div>

                                <div className="mb-3">
                                    <label className="form-label fw-semibold">ID Format</label>
                                    <p className="mb-0">
                                        <code className="text-primary">{selectedSettings.id_format}</code>
                                    </p>
                                </div>

                                <Form>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Location <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="location_id"
                                            value={previewForm.location_id}
                                            onChange={handlePreviewFormChange}
                                        >
                                            <option value="">Select Location</option>
                                            {getCompanyLocations(selectedSettings.company).map(location => (
                                                <option key={location.id} value={location.id}>
                                                    {location.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>

                                    {selectedSettings.use_department_prefix && (
                                        <Form.Group className="mb-3">
                                            <Form.Label>Department</Form.Label>
                                            <Form.Select
                                                name="department_id"
                                                value={previewForm.department_id}
                                                onChange={handlePreviewFormChange}
                                            >
                                                <option value="">Select Department (Optional)</option>
                                                {getCompanyDepartments(selectedSettings.company).map(department => (
                                                    <option key={department.id} value={department.id}>
                                                        {department.name}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    )}
                                </Form>

                                {previewData && (
                                    <div className="bg-light p-3 rounded mt-3">
                                        <label className="form-label fw-semibold">Preview Results</label>
                                        <div className="row">
                                            <div className="col-md-6">
                                                <div className="mb-2">
                                                    <small className="text-muted">Sample ID:</small>
                                                    <div>
                                                        <code className="fs-5 text-primary fw-bold">
                                                            {previewData.preview_id || 'N/A'}
                                                        </code>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="col-md-6">
                                                <div className="mb-2">
                                                    <small className="text-muted">Next ID Number:</small>
                                                    <div>
                                                        <Badge bg="info" className="fs-12">
                                                            {previewData.next_number || 'N/A'}
                                                        </Badge>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {previewData.prefix_breakdown && (
                                            <div className="mt-3">
                                                <small className="text-muted">Prefix Breakdown:</small>
                                                <div className="d-flex flex-wrap gap-2 mt-1">
                                                    {previewData.prefix_breakdown.company_prefix && (
                                                        <Badge bg="primary" className="fs-11">
                                                            Co: {previewData.prefix_breakdown.company_prefix}
                                                        </Badge>
                                                    )}
                                                    {previewData.prefix_breakdown.location_prefix && (
                                                        <Badge bg="warning" className="fs-11">
                                                            Loc: {previewData.prefix_breakdown.location_prefix}
                                                        </Badge>
                                                    )}
                                                    {previewData.prefix_breakdown.department_prefix && (
                                                        <Badge bg="info" className="fs-11">
                                                            Dept: {previewData.prefix_breakdown.department_prefix}
                                                        </Badge>
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                        {previewData.examples && previewData.examples.length > 0 && (
                                            <div className="mt-3">
                                                <small className="text-muted">Example IDs:</small>
                                                <div className="mt-1">
                                                    {previewData.examples.map((example, index) => (
                                                        <code key={index} className="d-block text-primary mb-1">
                                                            {example}
                                                        </code>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowPreviewModal(false)}>
                            Close
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleGeneratePreview}
                            disabled={submitLoading || !previewForm.location_id}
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
                                    <IconifyIcon icon="solar:document-text-broken" className="me-1" />
                                    Generate Preview
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Analysis Modal */}
                <Modal show={showAnalysisModal} onHide={() => setShowAnalysisModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:chart-2-broken" className="me-2" />
                            Employee ID Analysis
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        {selectedSettings && analysisData && (
                            <div>
                                <div className="mb-4">
                                    <h6 className="fw-semibold">Company: {analysisData.company || selectedSettings.company_name}</h6>
                                    <p className="text-muted mb-0">
                                        Analysis of existing employee IDs based on format:
                                        <code className="ms-1">{selectedSettings.id_format}</code>
                                    </p>
                                </div>

                                <Row className="mb-4">
                                    <Col md={6}>
                                        <Card className="bg-primary bg-opacity-10 border-primary border-opacity-25 mb-3">
                                            <CardBody className="text-center py-3">
                                                <h4 className="text-primary mb-1">{analysisData.total_combinations || 0}</h4>
                                                <p className="text-muted mb-0 fs-13">Total Location/Department Combinations</p>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                    <Col md={6}>
                                        <Card className="bg-success bg-opacity-10 border-success border-opacity-25 mb-3">
                                            <CardBody className="text-center py-3">
                                                <h4 className="text-success mb-1">
                                                    {analysisData.analysis_results ?
                                                        analysisData.analysis_results.reduce((sum, result) => sum + result.matching_count, 0) : 0}
                                                </h4>
                                                <p className="text-muted mb-0 fs-13">Total Matching Employee IDs</p>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                </Row>

                                {analysisData.analysis_results && analysisData.analysis_results.length > 0 && (
                                    <div className="mb-4">
                                        <h6 className="fw-semibold mb-3">Analysis Results by Location & Department</h6>
                                        <div className="table-responsive">
                                            <table className="table table-sm table-hover">
                                                <thead className="bg-light">
                                                    <tr>
                                                        <th>Location</th>
                                                        <th>Department</th>
                                                        <th>Expected Prefix</th>
                                                        <th>Matching IDs</th>
                                                        <th>Max Number Used</th>
                                                        <th>Next Available</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {analysisData.analysis_results.map((result, index) => (
                                                        <tr key={index}>
                                                            <td>
                                                                <span className="fw-medium">
                                                                    {result.location || 'N/A'}
                                                                </span>
                                                            </td>
                                                            <td>
                                                                <span className="text-muted">
                                                                    {result.department || 'No Department'}
                                                                </span>
                                                            </td>
                                                            <td>
                                                                <code className="text-primary fs-12">
                                                                    {result.expected_prefix}
                                                                </code>
                                                            </td>
                                                            <td>
                                                                <Badge bg={result.matching_count > 0 ? "success" : "secondary"} className="fs-12">
                                                                    {result.matching_count}
                                                                </Badge>
                                                            </td>
                                                            <td>
                                                                <Badge bg={result.max_number > 0 ? "info" : "light"} className="fs-12">
                                                                    {result.max_number > 0 ? result.max_number : 'None'}
                                                                </Badge>
                                                            </td>
                                                            <td>
                                                                <Badge bg="warning" className="fs-12">
                                                                    {result.next_number}
                                                                </Badge>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                )}

                                {/* Summary Information */}
                                <div className="mb-4">
                                    <h6 className="fw-semibold mb-3 text-info">
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                        Summary
                                    </h6>
                                    <div className="bg-info bg-opacity-10 p-3 rounded">
                                        <div className="row">
                                            <div className="col-md-4">
                                                <small className="text-muted">Active Locations:</small>
                                                <div className="fw-medium">
                                                    {analysisData.analysis_results ?
                                                        new Set(analysisData.analysis_results.map(r => r.location)).size : 0}
                                                </div>
                                            </div>
                                            <div className="col-md-4">
                                                <small className="text-muted">Locations with IDs:</small>
                                                <div className="fw-medium">
                                                    {analysisData.analysis_results ?
                                                        analysisData.analysis_results.filter(r => r.matching_count > 0).length : 0}
                                                </div>
                                            </div>
                                            <div className="col-md-4">
                                                <small className="text-muted">Unused Combinations:</small>
                                                <div className="fw-medium">
                                                    {analysisData.analysis_results ?
                                                        analysisData.analysis_results.filter(r => r.matching_count === 0).length : 0}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Show locations with existing IDs */}
                                {analysisData.analysis_results && analysisData.analysis_results.filter(r => r.matching_count > 0).length > 0 && (
                                    <div className="mb-4">
                                        <h6 className="fw-semibold mb-3 text-success">
                                            <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                            Locations with Existing Employee IDs
                                        </h6>
                                        <div className="row">
                                            {analysisData.analysis_results
                                                .filter(r => r.matching_count > 0)
                                                .map((result, index) => (
                                                    <div key={index} className="col-md-6 mb-3">
                                                        <div className="bg-success bg-opacity-10 p-3 rounded">
                                                            <div className="d-flex justify-content-between align-items-start">
                                                                <div>
                                                                    <h6 className="mb-1 text-success">{result.location}</h6>
                                                                    <small className="text-muted">{result.department}</small>
                                                                </div>
                                                                <Badge bg="success" className="fs-11">
                                                                    {result.matching_count} IDs
                                                                </Badge>
                                                            </div>
                                                            <div className="mt-2">
                                                                <small className="text-muted">Next ID will be: </small>
                                                                <code className="text-success">
                                                                    {result.expected_prefix}{String(result.next_number).padStart(selectedSettings.id_length, '0')}
                                                                </code>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowAnalysisModal(false)}>
                            Close
                        </Button>
                        {uiPermissions.canUpdate && (
                            <Button
                                variant="primary"
                                onClick={() => {
                                    setShowAnalysisModal(false);
                                    handleEditClick(selectedSettings);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Settings
                            </Button>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Generate Employee ID Modal */}
                <Modal show={showGenerateModal} onHide={() => setShowGenerateModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Generate Employee ID
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedSettings && (
                            <div>
                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Company</label>
                                    <p className="text-muted mb-0">{selectedSettings.company_name}</p>
                                </div>

                                <Form>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Location <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="location_id"
                                            value={generateForm.location_id}
                                            onChange={handleGenerateFormChange}
                                        >
                                            <option value="">Select Location</option>
                                            {getCompanyLocations(selectedSettings.company).map(location => (
                                                <option key={location.id} value={location.id}>
                                                    {location.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>

                                    {selectedSettings.use_department_prefix && (
                                        <Form.Group className="mb-3">
                                            <Form.Label>Department</Form.Label>
                                            <Form.Select
                                                name="department_id"
                                                value={generateForm.department_id}
                                                onChange={handleGenerateFormChange}
                                            >
                                                <option value="">Select Department (Optional)</option>
                                                {getCompanyDepartments(selectedSettings.company).map(department => (
                                                    <option key={department.id} value={department.id}>
                                                        {department.name}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    )}
                                </Form>

                                {generatedID && (
                                    <div className="bg-light p-3 rounded mt-3">
                                        <label className="form-label fw-semibold">Generated Employee ID</label>
                                        <div className="d-flex align-items-center gap-3">
                                            <code className="fs-4 text-primary fw-bold">{generatedID}</code>
                                            <Button
                                                variant="outline-primary"
                                                size="sm"
                                                onClick={() => navigator.clipboard.writeText(generatedID)}
                                            >
                                                <IconifyIcon icon="solar:copy-broken" className="me-1" />
                                                Copy
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowGenerateModal(false)}>
                            Close
                        </Button>
                        <Button
                            variant="success"
                            onClick={handleGenerateID}
                            disabled={submitLoading || !generateForm.location_id}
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
                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                    Generate ID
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
                            Employee ID Settings Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedSettings && (
                            <div>
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Company</label>
                                            <p className="text-muted mb-0">{selectedSettings.company_name}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Status</label>
                                            <p className="mb-0">
                                                <span className={`badge ${selectedSettings.is_active ? 'bg-success' : 'bg-danger'} fs-12 px-2 py-1`}>
                                                    {selectedSettings.is_active ? 'Active' : 'Inactive'}
                                                </span>
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={12}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">ID Format</label>
                                            <p className="mb-0">
                                                <code className="text-primary">{selectedSettings.id_format}</code>
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={4}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">ID Length</label>
                                            <p className="mb-0">
                                                <Badge bg="info" className="fs-12">
                                                    {selectedSettings.id_length} digits
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={4}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Starting Number</label>
                                            <p className="mb-0">
                                                <Badge bg="secondary" className="fs-12">
                                                    {selectedSettings.starting_number}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={4}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Case Format</label>
                                            <p className="text-muted mb-0">
                                                {CASE_FORMAT_CHOICES.find(c => c.value === selectedSettings.case_format)?.label || selectedSettings.case_format}
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Enabled Prefixes</label>
                                    <div className="d-flex flex-wrap gap-2">
                                        {selectedSettings.use_company_prefix && (
                                            <Badge bg="primary" className="fs-12">Company Prefix</Badge>
                                        )}
                                        {selectedSettings.use_location_prefix && (
                                            <Badge bg="warning" className="fs-12">Location Prefix</Badge>
                                        )}
                                        {selectedSettings.use_department_prefix && (
                                            <Badge bg="info" className="fs-12">Department Prefix</Badge>
                                        )}
                                    </div>
                                </div>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Padding Type</label>
                                            <p className="text-muted mb-0">
                                                {PADDING_CHOICES.find(p => p.value === selectedSettings.padding_type)?.label || selectedSettings.padding_type}
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Separator</label>
                                            <p className="text-muted mb-0">
                                                {selectedSettings.separator || 'None'}
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Advanced Options</label>
                                    <div className="d-flex flex-wrap gap-2">
                                        {selectedSettings.analyze_existing_ids && (
                                            <Badge bg="success" className="fs-12">Analyze Existing IDs</Badge>
                                        )}
                                        {selectedSettings.allow_duplicates && (
                                            <Badge bg="danger" className="fs-12">Allow Duplicates</Badge>
                                        )}
                                    </div>
                                </div>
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
                                <p className="mb-3">Are you sure you want to delete these employee ID settings? This action cannot be undone.</p>
                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="avatar-md bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:settings-minimalistic-broken" className="text-danger fs-24" />
                                        </div>
                                        <div>
                                            <h6 className="mb-1">{selectedSettings.company_name}</h6>
                                            <p className="text-muted mb-0">
                                                <code className="fs-12">{selectedSettings.id_format}</code>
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
        </PageAccessGuard>
    );
};

export default EmployeeIDSettingsManagementPage;