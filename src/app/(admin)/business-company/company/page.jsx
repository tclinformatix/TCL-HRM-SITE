'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Tab, Tabs } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import Image from 'next/image';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import { secureTokenManager } from '@/utils/secureTokenManager';

const CompanyManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    const [companies, setCompanies] = useState([]);
    const [industries, setIndustries] = useState([]);
    const [companyGroups, setCompanyGroups] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [typeFilter, setTypeFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal states
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);

    // Form states
    const [selectedCompany, setSelectedCompany] = useState(null);
    const [formData, setFormData] = useState({
        // Basic Information
        name: '',
        legal_name: '',
        trading_name: '',
        short_name: '',
        employee_id_prefix: '',
        company_type: 'LLC',
        registration_number: '',
        tax_id: '',
        company_group: '',
        is_parent_company: false,

        // Contact and Location
        email: '',
        phone: '',
        website: '',

        // Address
        address_line1: '',
        address_line2: '',
        city: '',
        state_province: '',
        postal_code: '',
        country: '',

        // Business Details
        description: '',
        mission_statement: '',
        vision_statement: '',
        tag_line: '',
        founded_date: '',
        industries: [],
        logo: null,
        big_logo: null,
        small_logo: null,
        favicon: null,

        // Status
        status: 'ACTIVE'
    });
    const [logoPreview, setLogoPreview] = useState('');
    const [bigLogoPreview, setBigLogoPreview] = useState('');
    const [smallLogoPreview, setSmallLogoPreview] = useState('');
    const [faviconPreview, setFaviconPreview] = useState('');

    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // PERMISSIONS: Hook for company permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('company', ['view', 'create', 'update', 'delete']);

    // PERMISSIONS: UI permissions object
    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // Company types
    const COMPANY_TYPES = [
        { value: 'PLC', label: 'Private Limited Company' },
        { value: 'LC', label: 'Limited Company' },
        { value: 'LLC', label: 'Limited Liability Company' },
        { value: 'LLP', label: 'Limited Liability Partnership' },
        { value: 'PART', label: 'Partnership' },
        { value: 'JV', label: 'Joint Venture' },
        { value: 'SP', label: 'Sole Proprietorship' },
        { value: 'COOP', label: 'Cooperative' },
        { value: 'NPO', label: 'Non-Profit Organization' },
        { value: 'GOV', label: 'Government Agency' },
        { value: 'NGO', label: 'Non-Governmental Organization' },
        { value: 'CORP', label: 'Corporation' },
        { value: 'INC', label: 'Incorporated' },
        { value: 'S-CORP', label: 'S Corporation' },
        { value: 'C-CORP', label: 'C Corporation' },
        { value: 'B-CORP', label: 'Benefit Corporation' },
        { value: 'OTHER', label: 'Other' }
    ];

    // Status choices
    const STATUS_CHOICES = [
        { value: 'ACTIVE', label: 'Active' },
        { value: 'INACTIVE', label: 'Inactive' },
        { value: 'SUSPENDED', label: 'Suspended' },
        { value: 'DISSOLVED', label: 'Dissolved' },
        { value: 'PENDING', label: 'Pending Approval' }
    ];

    // Countries list
    const COUNTRIES = [
        { code: 'US', name: 'United States' },
        { code: 'CA', name: 'Canada' },
        { code: 'GB', name: 'United Kingdom' },
        { code: 'AU', name: 'Australia' },
        { code: 'DE', name: 'Germany' },
        { code: 'FR', name: 'France' },
        { code: 'JP', name: 'Japan' },
        { code: 'CN', name: 'China' },
        { code: 'IN', name: 'India' },
        { code: 'BD', name: 'Bangladesh' },
        // Add more countries as needed
    ];

    // Helper Functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 4000);
    }, []);

    // API Functions
    const fetchCompanies = useCallback(async () => {
        try {
            setLoading(true);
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
            } else {
                throw new Error('Failed to fetch companies');
            }
        } catch (error) {
            // console.error('Error fetching companies:', error);
            showAlert('Failed to fetch companies', 'danger');
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchIndustries = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/industry/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setIndustries(data);
            }
        } catch (error) {
            // console.error('Error fetching industries:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchCompanyGroups = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-group/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setCompanyGroups(data);
            }
        } catch (error) {
            // console.error('Error fetching company groups:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchCompanies();
            fetchIndustries();
            fetchCompanyGroups();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchCompanies, fetchIndustries, fetchCompanyGroups]);

    const createCompany = async (companyData) => {
        const formData = new FormData();

        // Append all form fields
        Object.keys(companyData).forEach(key => {
            if (companyData[key] !== null && companyData[key] !== '') {
                if (['logo', 'big_logo', 'small_logo', 'favicon'].includes(key) && companyData[key] instanceof File) {
                    formData.append(key, companyData[key]);
                } else if (key === 'industries' && Array.isArray(companyData[key])) {
                    companyData[key].forEach(industryId => {
                        formData.append('industries', industryId);
                    });
                } else if (!['logo', 'big_logo', 'small_logo', 'favicon'].includes(key)) {
                    formData.append(key, companyData[key]);
                }
            }
        });

        const response = await fetch(`${API_BASE_URL}/api/business_company/company/create/`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: formData,
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create company');
        }

        return response.json();
    };

    const updateCompany = async (id, companyData) => {
        const formData = new FormData();

        // Append all form fields
        Object.keys(companyData).forEach(key => {
            if (companyData[key] !== null && companyData[key] !== '') {
                if (['logo', 'big_logo', 'small_logo', 'favicon'].includes(key) && companyData[key] instanceof File) {
                    formData.append(key, companyData[key]);
                } else if (key === 'industries' && Array.isArray(companyData[key])) {
                    companyData[key].forEach(industryId => {
                        formData.append('industries', industryId);
                    });
                } else if (!['logo', 'big_logo', 'small_logo', 'favicon'].includes(key)) {
                    formData.append(key, companyData[key]);
                }
            }
        });

        const response = await fetch(`${API_BASE_URL}/api/business_company/company/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: formData,
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update company');
        }

        return response.json();
    };

    const deleteCompany = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company/${id}/delete/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete company');
        }
    };



    const resetForm = () => {
        setFormData({
            name: '',
            legal_name: '',
            trading_name: '',
            short_name: '',
            employee_id_prefix: '',
            company_type: 'LLC',
            registration_number: '',
            tax_id: '',
            company_group: '',
            is_parent_company: false,
            email: '',
            phone: '',
            website: '',
            address_line1: '',
            address_line2: '',
            city: '',
            state_province: '',
            postal_code: '',
            country: '',
            description: '',
            mission_statement: '',
            vision_statement: '',
            tag_line: '',
            founded_date: '',
            industries: [],
            logo: null,
            big_logo: null,
            small_logo: null,
            favicon: null,
            status: 'ACTIVE'
        });
        setLogoPreview('');
        setBigLogoPreview('');
        setSmallLogoPreview('');
        setFaviconPreview('');
        setFormErrors({});
        setSelectedCompany(null);
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.name.trim()) {
            errors.name = 'Company name is required';
        }

        if (formData.email && !isValidEmail(formData.email)) {
            errors.email = 'Please enter a valid email address';
        }

        if (formData.website && !isValidUrl(formData.website)) {
            errors.website = 'Please enter a valid website URL';
        }

        if (formData.founded_date && new Date(formData.founded_date) > new Date()) {
            errors.founded_date = 'Founded date cannot be in the future';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const isValidEmail = (email) => {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    };

    const isValidUrl = (string) => {
        try {
            new URL(string);
            return true;
        } catch (_) {
            return false;
        }
    };

    // Modal Handlers
    const handleAddClick = () => {
        resetForm();
        setShowAddModal(true);
    };

    const handleEditClick = (company) => {
        setSelectedCompany(company);
        setFormData({
            name: company.name || '',
            legal_name: company.legal_name || '',
            trading_name: company.trading_name || '',
            short_name: company.short_name || '',
            employee_id_prefix: company.employee_id_prefix || '',
            company_type: company.company_type || 'LLC',
            registration_number: company.registration_number || '',
            tax_id: company.tax_id || '',
            company_group: company.company_group || '',
            is_parent_company: company.is_parent_company || false,
            email: company.email || '',
            phone: company.phone || '',
            website: company.website || '',
            address_line1: company.address_line1 || '',
            address_line2: company.address_line2 || '',
            city: company.city || '',
            state_province: company.state_province || '',
            postal_code: company.postal_code || '',
            country: company.country || '',
            description: company.description || '',
            mission_statement: company.mission_statement || '',
            vision_statement: company.vision_statement || '',
            tag_line: company.tag_line || '',
            founded_date: company.founded_date || '',
            industries: company.industries || [],
            logo: null,
            big_logo: null,
            small_logo: null,
            favicon: null,
            status: company.status || 'ACTIVE'
        });
        setLogoPreview(company.logo || '');
        setBigLogoPreview(company.big_logo || '');
        setSmallLogoPreview(company.small_logo || '');
        setFaviconPreview(company.favicon || '');
        setFormErrors({});
        setShowEditModal(true);
    };

    const handleViewClick = (company) => {
        setSelectedCompany(company);
        setShowViewModal(true);
    };

    const handleDeleteClick = (company) => {
        setSelectedCompany(company);
        setShowDeleteModal(true);
    };

    // Form Handlers
    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));

        // Clear error when user starts typing
        if (formErrors[name]) {
            setFormErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    const handleIndustryChange = (e) => {
        const industryId = parseInt(e.target.value);
        const isChecked = e.target.checked;

        setFormData(prev => ({
            ...prev,
            industries: isChecked
                ? [...prev.industries, industryId]
                : prev.industries.filter(id => id !== industryId)
        }));
    };

    const handleLogoChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) { // 5MB limit
                setFormErrors(prev => ({
                    ...prev,
                    logo: 'Logo file size must be less than 5MB'
                }));
                return;
            }

            setFormData(prev => ({
                ...prev,
                logo: file
            }));

            // Create preview
            const reader = new FileReader();
            reader.onloadend = () => {
                setLogoPreview(reader.result);
            };
            reader.readAsDataURL(file);

            // Clear error
            if (formErrors.logo) {
                setFormErrors(prev => ({
                    ...prev,
                    logo: ''
                }));
            }
        }
    };

    const handleBigLogoChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                setFormErrors(prev => ({
                    ...prev,
                    big_logo: 'Big logo file size must be less than 5MB'
                }));
                return;
            }

            setFormData(prev => ({
                ...prev,
                big_logo: file
            }));

            const reader = new FileReader();
            reader.onloadend = () => {
                setBigLogoPreview(reader.result);
            };
            reader.readAsDataURL(file);

            if (formErrors.big_logo) {
                setFormErrors(prev => ({
                    ...prev,
                    big_logo: ''
                }));
            }
        }
    };

    const handleSmallLogoChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                setFormErrors(prev => ({
                    ...prev,
                    small_logo: 'Small logo file size must be less than 5MB'
                }));
                return;
            }

            setFormData(prev => ({
                ...prev,
                small_logo: file
            }));

            const reader = new FileReader();
            reader.onloadend = () => {
                setSmallLogoPreview(reader.result);
            };
            reader.readAsDataURL(file);

            if (formErrors.small_logo) {
                setFormErrors(prev => ({
                    ...prev,
                    small_logo: ''
                }));
            }
        }
    };

    const handleFaviconChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                setFormErrors(prev => ({
                    ...prev,
                    favicon: 'Favicon file size must be less than 5MB'
                }));
                return;
            }

            setFormData(prev => ({
                ...prev,
                favicon: file
            }));

            const reader = new FileReader();
            reader.onloadend = () => {
                setFaviconPreview(reader.result);
            };
            reader.readAsDataURL(file);

            if (formErrors.favicon) {
                setFormErrors(prev => ({
                    ...prev,
                    favicon: ''
                }));
            }
        }
    };

    const handleAddSubmit = async () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create companies', 'warning');
            return;
        }
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await createCompany(formData);
            setShowAddModal(false);
            resetForm();
            await fetchCompanies();
            showAlert('Company created successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleEditSubmit = async () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update companies', 'warning');
            return;
        }
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await updateCompany(selectedCompany.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchCompanies();
            showAlert('Company updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete companies', 'warning');
            return;
        }
        setSubmitLoading(true);
        try {
            await deleteCompany(selectedCompany.id);
            setShowDeleteModal(false);
            await fetchCompanies();
            showAlert('Company deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedCompany(null);
        }
    };

    // Get unique values for filters
    const filterOptions = useMemo(() => {
        const statuses = [...new Set(companies.map(company => company.status).filter(Boolean))];
        const types = [...new Set(companies.map(company => company.company_type).filter(Boolean))];
        return { statuses, types };
    }, [companies]);

    // Filter and search
    const filteredCompanies = useMemo(() => {
        return companies.filter(company => {
            const matchesSearch = searchTerm === '' ||
                company.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                company.legal_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                company.trading_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                company.short_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                company.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                company.city?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesStatus = statusFilter === '' || company.status === statusFilter;
            const matchesType = typeFilter === '' || company.company_type === typeFilter;

            return matchesSearch && matchesStatus && matchesType;
        });
    }, [companies, searchTerm, statusFilter, typeFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredCompanies.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentCompanies = filteredCompanies.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, statusFilter, typeFilter]);

    // Clear all filters
    const clearFilters = () => {
        setSearchTerm('');
        setStatusFilter('');
        setTypeFilter('');
        setCurrentPage(1);
    };

    // Get status badge class
    const getStatusBadgeClass = (status) => {
        switch (status) {
            case 'ACTIVE':
                return 'bg-success text-white';
            case 'INACTIVE':
                return 'bg-secondary text-white';
            case 'SUSPENDED':
                return 'bg-warning text-dark';
            case 'DISSOLVED':
                return 'bg-danger text-white';
            case 'PENDING':
                return 'bg-info text-white';
            default:
                return 'bg-light text-dark';
        }
    };

    // PERMISSIONS: Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Company Management" title="Company Management" />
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
                <PageTitle subName="Company Management" title="Company Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading companies...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="company" requiredAction="view">
            <>
                <PageTitle subName="Company Management" title="Company Management" />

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
                                    <CardTitle as={'h4'} className="mb-0">Company List</CardTitle>
                                    {uiPermissions.canCreate && (
                                        <Button variant="primary" size="sm" onClick={handleAddClick}>
                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                            Add Company
                                        </Button>
                                    )}
                                </div>

                                {/* Search and Filters */}
                                <Row className="g-3">
                                    <Col md={4}>
                                        <InputGroup>
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-broken" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search companies..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Select
                                            value={statusFilter}
                                            onChange={(e) => setStatusFilter(e.target.value)}
                                        >
                                            <option value="">All Status</option>
                                            {filterOptions.statuses.map(status => (
                                                <option key={status} value={status}>
                                                    {STATUS_CHOICES.find(s => s.value === status)?.label || status}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Select
                                            value={typeFilter}
                                            onChange={(e) => setTypeFilter(e.target.value)}
                                        >
                                            <option value="">All Types</option>
                                            {filterOptions.types.map(type => (
                                                <option key={type} value={type}>
                                                    {COMPANY_TYPES.find(t => t.value === type)?.label || type}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Button
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                            disabled={!searchTerm && !statusFilter && !typeFilter}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear
                                        </Button>
                                    </Col>
                                </Row>

                                {/* Filter Summary */}
                                {(searchTerm || statusFilter || typeFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredCompanies.length} of {companies.length} companies
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {statusFilter && <span className="ms-1">• Status: {STATUS_CHOICES.find(s => s.value === statusFilter)?.label || statusFilter}</span>}
                                            {typeFilter && <span className="ms-1">• Type: {COMPANY_TYPES.find(t => t.value === typeFilter)?.label || typeFilter}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentCompanies.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:buildings-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Companies Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredCompanies.length === 0 && companies.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "Get started by adding your first company"
                                            }
                                        </p>
                                        {filteredCompanies.length === 0 && companies.length > 0 ? (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        ) : (
                                            <>
                                                {uiPermissions.canCreate && (
                                                    <Button variant="primary" onClick={handleAddClick}>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Add Company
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
                                                    <th>Company Name & Logo</th>
                                                    <th>Type</th>
                                                    <th>Location</th>
                                                    <th>Contact</th>
                                                    <th>Status</th>
                                                    <th>Founded</th>
                                                    <th style={{ width: '120px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentCompanies.map((company, idx) => (
                                                    <tr key={company.id}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-3">
                                                                <div>
                                                                    {company.logo ? (
                                                                        <Image
                                                                            src={company.logo}
                                                                            alt="company logo"
                                                                            className="avatar-md rounded"
                                                                            width={48}
                                                                            height={48}
                                                                        />
                                                                    ) : (
                                                                        <div className="avatar-md bg-primary bg-opacity-10 rounded d-flex align-items-center justify-content-center">
                                                                            <IconifyIcon icon="solar:buildings-broken" className="text-primary fs-24" />
                                                                        </div>
                                                                    )}
                                                                </div>
                                                                <div>
                                                                    <span className="text-dark fw-medium fs-15">
                                                                        {company.name}
                                                                    </span>
                                                                    {company.short_name && (
                                                                        <p className="text-muted mb-0 fs-12">
                                                                            {company.short_name}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <span className="badge bg-info bg-opacity-10 text-info fs-12 px-2 py-1">
                                                                {COMPANY_TYPES.find(t => t.value === company.company_type)?.label || company.company_type}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex flex-column">
                                                                <span className="fs-13 text-dark">
                                                                    {company.city || 'Not set'}
                                                                </span>
                                                                <span className="fs-12 text-muted">
                                                                    {company.country ?
                                                                        COUNTRIES.find(c => c.code === company.country)?.name || company.country
                                                                        : 'Not set'
                                                                    }
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex flex-column">
                                                                <span className="fs-13 text-dark">
                                                                    {company.email || 'N/A'}
                                                                </span>
                                                                <span className="fs-12 text-muted">
                                                                    {company.phone || 'N/A'}
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <span className={`badge ${getStatusBadgeClass(company.status)} fs-12 px-2 py-1`}>
                                                                {STATUS_CHOICES.find(s => s.value === company.status)?.label || company.status}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            {company.founded_date
                                                                ? new Date(company.founded_date).toLocaleDateString('en-US', {
                                                                    day: '2-digit',
                                                                    month: 'short',
                                                                    year: 'numeric'
                                                                })
                                                                : 'Not set'
                                                            }
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-2">
                                                                <Button
                                                                    variant="light"
                                                                    size="sm"
                                                                    title="View Company"
                                                                    onClick={() => handleViewClick(company)}
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" className="align-middle fs-18" />
                                                                </Button>
                                                                {uiPermissions.canUpdate && (
                                                                    <Button
                                                                        variant="soft-primary"
                                                                        size="sm"
                                                                        title="Edit Company"
                                                                        onClick={() => handleEditClick(company)}
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" className="align-middle fs-18" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        title="Delete Company"
                                                                        onClick={() => handleDeleteClick(company)}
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredCompanies.length)} of {filteredCompanies.length} companies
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

                {/* Add Company Modal */}
                <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Add New Company
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        <Tabs defaultActiveKey="basic" className="mb-3">
                            <Tab eventKey="basic" title="Basic Information">
                                <Form>
                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Company Name <span className="text-danger">*</span></Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="name"
                                                    value={formData.name}
                                                    onChange={handleInputChange}
                                                    placeholder="Enter company name"
                                                    isInvalid={!!formErrors.name}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.name}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Legal Name</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="legal_name"
                                                    value={formData.legal_name}
                                                    onChange={handleInputChange}
                                                    placeholder="Enter legal name"
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Trading Name</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="trading_name"
                                                    value={formData.trading_name}
                                                    onChange={handleInputChange}
                                                    placeholder="Enter trading name"
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Short Name</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="short_name"
                                                    value={formData.short_name}
                                                    onChange={handleInputChange}
                                                    placeholder="Enter short name"
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Company Type</Form.Label>
                                                <Form.Select
                                                    name="company_type"
                                                    value={formData.company_type}
                                                    onChange={handleInputChange}
                                                >
                                                    {COMPANY_TYPES.map(type => (
                                                        <option key={type.value} value={type.value}>
                                                            {type.label}
                                                        </option>
                                                    ))}
                                                </Form.Select>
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
                                                    {STATUS_CHOICES.map(status => (
                                                        <option key={status.value} value={status.value}>
                                                            {status.label}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Registration Number</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="registration_number"
                                                    value={formData.registration_number}
                                                    onChange={handleInputChange}
                                                    placeholder="Enter registration number"
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Tax ID</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="tax_id"
                                                    value={formData.tax_id}
                                                    onChange={handleInputChange}
                                                    placeholder="Enter tax ID"
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Employee ID Prefix</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="employee_id_prefix"
                                                    value={formData.employee_id_prefix}
                                                    onChange={handleInputChange}
                                                    placeholder="Enter employee ID prefix"
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Company Group</Form.Label>
                                                <Form.Select
                                                    name="company_group"
                                                    value={formData.company_group}
                                                    onChange={handleInputChange}
                                                >
                                                    <option value="">Select Company Group</option>
                                                    {companyGroups.map(group => (
                                                        <option key={group.id} value={group.id}>
                                                            {group.name}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Founded Date</Form.Label>
                                                <Form.Control
                                                    type="date"
                                                    name="founded_date"
                                                    value={formData.founded_date}
                                                    onChange={handleInputChange}
                                                    isInvalid={!!formErrors.founded_date}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.founded_date}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Check
                                                    type="checkbox"
                                                    name="is_parent_company"
                                                    checked={formData.is_parent_company}
                                                    onChange={handleInputChange}
                                                    label="Is Parent Company"
                                                    className="mt-4"
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>
                                </Form>
                            </Tab>

                            <Tab eventKey="contact" title="Contact & Address">
                                <Form>
                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Email</Form.Label>
                                                <Form.Control
                                                    type="email"
                                                    name="email"
                                                    value={formData.email}
                                                    onChange={handleInputChange}
                                                    placeholder="Enter email address"
                                                    isInvalid={!!formErrors.email}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.email}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Phone</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="phone"
                                                    value={formData.phone}
                                                    onChange={handleInputChange}
                                                    placeholder="Enter phone number"
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Website</Form.Label>
                                        <Form.Control
                                            type="url"
                                            name="website"
                                            value={formData.website}
                                            onChange={handleInputChange}
                                            placeholder="https://example.com"
                                            isInvalid={!!formErrors.website}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.website}
                                        </Form.Control.Feedback>
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Address Line 1</Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="address_line1"
                                            value={formData.address_line1}
                                            onChange={handleInputChange}
                                            placeholder="Enter address line 1"
                                        />
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Address Line 2</Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="address_line2"
                                            value={formData.address_line2}
                                            onChange={handleInputChange}
                                            placeholder="Enter address line 2"
                                        />
                                    </Form.Group>

                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>City</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="city"
                                                    value={formData.city}
                                                    onChange={handleInputChange}
                                                    placeholder="Enter city"
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>State/Province</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="state_province"
                                                    value={formData.state_province}
                                                    onChange={handleInputChange}
                                                    placeholder="Enter state/province"
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Postal Code</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="postal_code"
                                                    value={formData.postal_code}
                                                    onChange={handleInputChange}
                                                    placeholder="Enter postal code"
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Country</Form.Label>
                                                <Form.Select
                                                    name="country"
                                                    value={formData.country}
                                                    onChange={handleInputChange}
                                                >
                                                    <option value="">Select Country</option>
                                                    {COUNTRIES.map(country => (
                                                        <option key={country.code} value={country.code}>
                                                            {country.name}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                            </Form.Group>
                                        </Col>
                                    </Row>
                                </Form>
                            </Tab>

                            <Tab eventKey="details" title="Business Details">
                                <Form>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Tag Line</Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="tag_line"
                                            value={formData.tag_line}
                                            onChange={handleInputChange}
                                            placeholder="Enter company tag line"
                                        />
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Description</Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={3}
                                            name="description"
                                            value={formData.description}
                                            onChange={handleInputChange}
                                            placeholder="Enter company description"
                                        />
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Mission Statement</Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={3}
                                            name="mission_statement"
                                            value={formData.mission_statement}
                                            onChange={handleInputChange}
                                            placeholder="Enter mission statement"
                                        />
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Vision Statement</Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={3}
                                            name="vision_statement"
                                            value={formData.vision_statement}
                                            onChange={handleInputChange}
                                            placeholder="Enter vision statement"
                                        />
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Industries</Form.Label>
                                        <div className="row">
                                            {industries.map(industry => (
                                                <div key={industry.id} className="col-md-6 col-lg-4 mb-2">
                                                    <Form.Check
                                                        type="checkbox"
                                                        id={`industry-${industry.id}`}
                                                        value={industry.id}
                                                        checked={formData.industries.includes(industry.id)}
                                                        onChange={handleIndustryChange}
                                                        label={industry.name}
                                                    />
                                                </div>
                                            ))}
                                        </div>
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Logo</Form.Label>
                                        <Form.Control
                                            type="file"
                                            accept="image/*"
                                            onChange={handleLogoChange}
                                            isInvalid={!!formErrors.logo}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.logo}
                                        </Form.Control.Feedback>
                                        <Form.Text className="text-muted">
                                            Upload company logo (Max 5MB)
                                        </Form.Text>
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Big Logo</Form.Label>
                                        <Form.Control
                                            type="file"
                                            accept="image/*"
                                            onChange={handleBigLogoChange}
                                            isInvalid={!!formErrors.big_logo}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.big_logo}
                                        </Form.Control.Feedback>
                                        <Form.Text className="text-muted">
                                            Upload big logo (Max 5MB)
                                        </Form.Text>
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Small Logo</Form.Label>
                                        <Form.Control
                                            type="file"
                                            accept="image/*"
                                            onChange={handleSmallLogoChange}
                                            isInvalid={!!formErrors.small_logo}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.small_logo}
                                        </Form.Control.Feedback>
                                        <Form.Text className="text-muted">
                                            Upload small logo (Max 5MB)
                                        </Form.Text>
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Favicon</Form.Label>
                                        <Form.Control
                                            type="file"
                                            accept=".ico"
                                            onChange={handleFaviconChange}
                                            isInvalid={!!formErrors.favicon}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.favicon}
                                        </Form.Control.Feedback>
                                        <Form.Text className="text-muted">
                                            Upload favicon (Max 5MB)
                                        </Form.Text>
                                    </Form.Group>

                                    {/* Logo Previews */}
                                    {(logoPreview || bigLogoPreview || smallLogoPreview || faviconPreview) && (
                                        <div className="mb-3">
                                            <Form.Label>Logo Previews</Form.Label>
                                            <Row>
                                                {logoPreview && (
                                                    <Col md={3}>
                                                        <div className="text-center">
                                                            <p className="mb-1"><small>Logo</small></p>
                                                            <Image
                                                                src={logoPreview}
                                                                alt="Logo preview"
                                                                width={80}
                                                                height={80}
                                                                className="rounded border"
                                                                style={{ objectFit: 'contain' }}
                                                            />
                                                        </div>
                                                    </Col>
                                                )}
                                                {bigLogoPreview && (
                                                    <Col md={3}>
                                                        <div className="text-center">
                                                            <p className="mb-1"><small>Big Logo</small></p>
                                                            <Image
                                                                src={bigLogoPreview}
                                                                alt="Big logo preview"
                                                                width={80}
                                                                height={80}
                                                                className="rounded border"
                                                                style={{ objectFit: 'contain' }}
                                                            />
                                                        </div>
                                                    </Col>
                                                )}
                                                {smallLogoPreview && (
                                                    <Col md={3}>
                                                        <div className="text-center">
                                                            <p className="mb-1"><small>Small Logo</small></p>
                                                            <Image
                                                                src={smallLogoPreview}
                                                                alt="Small logo preview"
                                                                width={80}
                                                                height={80}
                                                                className="rounded border"
                                                                style={{ objectFit: 'contain' }}
                                                            />
                                                        </div>
                                                    </Col>
                                                )}
                                                {faviconPreview && (
                                                    <Col md={3}>
                                                        <div className="text-center">
                                                            <p className="mb-1"><small>Favicon</small></p>
                                                            <Image
                                                                src={faviconPreview}
                                                                alt="Favicon preview"
                                                                width={80}
                                                                height={80}
                                                                className="rounded border"
                                                                style={{ objectFit: 'contain' }}
                                                            />
                                                        </div>
                                                    </Col>
                                                )}
                                            </Row>
                                        </div>
                                    )}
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
                                    Create Company
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Edit Company Modal - Same structure as Add modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Company
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        {/* Same tabs structure as Add modal - content is identical */}
                        <Tabs defaultActiveKey="basic" className="mb-3">
                            <Tab eventKey="basic" title="Basic Information">
                                {/* Same form as Add modal */}
                                <Form>
                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Company Name <span className="text-danger">*</span></Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="name"
                                                    value={formData.name}
                                                    onChange={handleInputChange}
                                                    placeholder="Enter company name"
                                                    isInvalid={!!formErrors.name}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.name}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Legal Name</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="legal_name"
                                                    value={formData.legal_name}
                                                    onChange={handleInputChange}
                                                    placeholder="Enter legal name"
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Trading Name</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="trading_name"
                                                    value={formData.trading_name}
                                                    onChange={handleInputChange}
                                                    placeholder="Enter trading name"
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Short Name</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="short_name"
                                                    value={formData.short_name}
                                                    onChange={handleInputChange}
                                                    placeholder="Enter short name"
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Company Type</Form.Label>
                                                <Form.Select
                                                    name="company_type"
                                                    value={formData.company_type}
                                                    onChange={handleInputChange}
                                                >
                                                    {COMPANY_TYPES.map(type => (
                                                        <option key={type.value} value={type.value}>
                                                            {type.label}
                                                        </option>
                                                    ))}
                                                </Form.Select>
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
                                                    {STATUS_CHOICES.map(status => (
                                                        <option key={status.value} value={status.value}>
                                                            {status.label}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Registration Number</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="registration_number"
                                                    value={formData.registration_number}
                                                    onChange={handleInputChange}
                                                    placeholder="Enter registration number"
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Tax ID</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="tax_id"
                                                    value={formData.tax_id}
                                                    onChange={handleInputChange}
                                                    placeholder="Enter tax ID"
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Employee ID Prefix</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="employee_id_prefix"
                                                    value={formData.employee_id_prefix}
                                                    onChange={handleInputChange}
                                                    placeholder="Enter employee ID prefix"
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Company Group</Form.Label>
                                                <Form.Select
                                                    name="company_group"
                                                    value={formData.company_group}
                                                    onChange={handleInputChange}
                                                >
                                                    <option value="">Select Company Group</option>
                                                    {companyGroups.map(group => (
                                                        <option key={group.id} value={group.id}>
                                                            {group.name}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Founded Date</Form.Label>
                                                <Form.Control
                                                    type="date"
                                                    name="founded_date"
                                                    value={formData.founded_date}
                                                    onChange={handleInputChange}
                                                    isInvalid={!!formErrors.founded_date}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.founded_date}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Check
                                                    type="checkbox"
                                                    name="is_parent_company"
                                                    checked={formData.is_parent_company}
                                                    onChange={handleInputChange}
                                                    label="Is Parent Company"
                                                    className="mt-4"
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>
                                </Form>
                            </Tab>

                            <Tab eventKey="contact" title="Contact & Address">
                                <Form>
                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Email</Form.Label>
                                                <Form.Control
                                                    type="email"
                                                    name="email"
                                                    value={formData.email}
                                                    onChange={handleInputChange}
                                                    placeholder="Enter email address"
                                                    isInvalid={!!formErrors.email}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.email}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Phone</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="phone"
                                                    value={formData.phone}
                                                    onChange={handleInputChange}
                                                    placeholder="Enter phone number"
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Website</Form.Label>
                                        <Form.Control
                                            type="url"
                                            name="website"
                                            value={formData.website}
                                            onChange={handleInputChange}
                                            placeholder="https://example.com"
                                            isInvalid={!!formErrors.website}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.website}
                                        </Form.Control.Feedback>
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Address Line 1</Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="address_line1"
                                            value={formData.address_line1}
                                            onChange={handleInputChange}
                                            placeholder="Enter address line 1"
                                        />
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Address Line 2</Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="address_line2"
                                            value={formData.address_line2}
                                            onChange={handleInputChange}
                                            placeholder="Enter address line 2"
                                        />
                                    </Form.Group>

                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>City</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="city"
                                                    value={formData.city}
                                                    onChange={handleInputChange}
                                                    placeholder="Enter city"
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>State/Province</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="state_province"
                                                    value={formData.state_province}
                                                    onChange={handleInputChange}
                                                    placeholder="Enter state/province"
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Postal Code</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="postal_code"
                                                    value={formData.postal_code}
                                                    onChange={handleInputChange}
                                                    placeholder="Enter postal code"
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Country</Form.Label>
                                                <Form.Select
                                                    name="country"
                                                    value={formData.country}
                                                    onChange={handleInputChange}
                                                >
                                                    <option value="">Select Country</option>
                                                    {COUNTRIES.map(country => (
                                                        <option key={country.code} value={country.code}>
                                                            {country.name}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                            </Form.Group>
                                        </Col>
                                    </Row>
                                </Form>
                            </Tab>

                            <Tab eventKey="details" title="Business Details">
                                <Form>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Tag Line</Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="tag_line"
                                            value={formData.tag_line}
                                            onChange={handleInputChange}
                                            placeholder="Enter company tag line"
                                        />
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Description</Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={3}
                                            name="description"
                                            value={formData.description}
                                            onChange={handleInputChange}
                                            placeholder="Enter company description"
                                        />
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Mission Statement</Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={3}
                                            name="mission_statement"
                                            value={formData.mission_statement}
                                            onChange={handleInputChange}
                                            placeholder="Enter mission statement"
                                        />
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Vision Statement</Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={3}
                                            name="vision_statement"
                                            value={formData.vision_statement}
                                            onChange={handleInputChange}
                                            placeholder="Enter vision statement"
                                        />
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Industries</Form.Label>
                                        <div className="row">
                                            {industries.map(industry => (
                                                <div key={industry.id} className="col-md-6 col-lg-4 mb-2">
                                                    <Form.Check
                                                        type="checkbox"
                                                        id={`industry-edit-${industry.id}`}
                                                        value={industry.id}
                                                        checked={formData.industries.includes(industry.id)}
                                                        onChange={handleIndustryChange}
                                                        label={industry.name}
                                                    />
                                                </div>
                                            ))}
                                        </div>
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Logo</Form.Label>
                                        <Form.Control
                                            type="file"
                                            accept="image/*"
                                            onChange={handleLogoChange}
                                            isInvalid={!!formErrors.logo}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.logo}
                                        </Form.Control.Feedback>
                                        <Form.Text className="text-muted">
                                            Upload company logo (Max 5MB)
                                        </Form.Text>
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Big Logo</Form.Label>
                                        <Form.Control
                                            type="file"
                                            accept="image/*"
                                            onChange={handleBigLogoChange}
                                            isInvalid={!!formErrors.big_logo}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.big_logo}
                                        </Form.Control.Feedback>
                                        <Form.Text className="text-muted">
                                            Upload big logo (Max 5MB)
                                        </Form.Text>
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Small Logo</Form.Label>
                                        <Form.Control
                                            type="file"
                                            accept="image/*"
                                            onChange={handleSmallLogoChange}
                                            isInvalid={!!formErrors.small_logo}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.small_logo}
                                        </Form.Control.Feedback>
                                        <Form.Text className="text-muted">
                                            Upload small logo (Max 5MB)
                                        </Form.Text>
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Favicon</Form.Label>
                                        <Form.Control
                                            type="file"
                                            accept=".ico"
                                            onChange={handleFaviconChange}
                                            isInvalid={!!formErrors.favicon}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.favicon}
                                        </Form.Control.Feedback>
                                        <Form.Text className="text-muted">
                                            Upload favicon (Max 5MB)
                                        </Form.Text>
                                    </Form.Group>

                                    {/* Logo Previews */}
                                    {(logoPreview || bigLogoPreview || smallLogoPreview || faviconPreview) && (
                                        <div className="mb-3">
                                            <Form.Label>Logo Previews</Form.Label>
                                            <Row>
                                                {logoPreview && (
                                                    <Col md={3}>
                                                        <div className="text-center">
                                                            <p className="mb-1"><small>Logo</small></p>
                                                            <Image
                                                                src={logoPreview}
                                                                alt="Logo preview"
                                                                width={80}
                                                                height={80}
                                                                className="rounded border"
                                                                style={{ objectFit: 'contain' }}
                                                            />
                                                        </div>
                                                    </Col>
                                                )}
                                                {bigLogoPreview && (
                                                    <Col md={3}>
                                                        <div className="text-center">
                                                            <p className="mb-1"><small>Big Logo</small></p>
                                                            <Image
                                                                src={bigLogoPreview}
                                                                alt="Big logo preview"
                                                                width={80}
                                                                height={80}
                                                                className="rounded border"
                                                                style={{ objectFit: 'contain' }}
                                                            />
                                                        </div>
                                                    </Col>
                                                )}
                                                {smallLogoPreview && (
                                                    <Col md={3}>
                                                        <div className="text-center">
                                                            <p className="mb-1"><small>Small Logo</small></p>
                                                            <Image
                                                                src={smallLogoPreview}
                                                                alt="Small logo preview"
                                                                width={80}
                                                                height={80}
                                                                className="rounded border"
                                                                style={{ objectFit: 'contain' }}
                                                            />
                                                        </div>
                                                    </Col>
                                                )}
                                                {faviconPreview && (
                                                    <Col md={3}>
                                                        <div className="text-center">
                                                            <p className="mb-1"><small>Favicon</small></p>
                                                            <Image
                                                                src={faviconPreview}
                                                                alt="Favicon preview"
                                                                width={80}
                                                                height={80}
                                                                className="rounded border"
                                                                style={{ objectFit: 'contain' }}
                                                            />
                                                        </div>
                                                    </Col>
                                                )}
                                            </Row>
                                        </div>
                                    )}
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
                                    Update Company
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* View Company Modal - Complete Details */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Company Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        {selectedCompany && (
                            <div>
                                {(selectedCompany.logo || selectedCompany.big_logo || selectedCompany.small_logo || selectedCompany.favicon) && (
                                    <div className="text-center mb-4">
                                        <Row>
                                            {selectedCompany.logo && (
                                                <Col md={3}>
                                                    <div className="text-center">
                                                        <p className="mb-1"><small>Logo</small></p>
                                                        <Image
                                                            src={selectedCompany.logo}
                                                            alt="Company logo"
                                                            width={80}
                                                            height={80}
                                                            className="rounded border"
                                                            style={{ objectFit: 'contain' }}
                                                        />
                                                    </div>
                                                </Col>
                                            )}
                                            {selectedCompany.big_logo && (
                                                <Col md={3}>
                                                    <div className="text-center">
                                                        <p className="mb-1"><small>Big Logo</small></p>
                                                        <Image
                                                            src={selectedCompany.big_logo}
                                                            alt="Company big logo"
                                                            width={80}
                                                            height={80}
                                                            className="rounded border"
                                                            style={{ objectFit: 'contain' }}
                                                        />
                                                    </div>
                                                </Col>
                                            )}
                                            {selectedCompany.small_logo && (
                                                <Col md={3}>
                                                    <div className="text-center">
                                                        <p className="mb-1"><small>Small Logo</small></p>
                                                        <Image
                                                            src={selectedCompany.small_logo}
                                                            alt="Company small logo"
                                                            width={80}
                                                            height={80}
                                                            className="rounded border"
                                                            style={{ objectFit: 'contain' }}
                                                        />
                                                    </div>
                                                </Col>
                                            )}
                                            {selectedCompany.favicon && (
                                                <Col md={3}>
                                                    <div className="text-center">
                                                        <p className="mb-1"><small>Favicon</small></p>
                                                        <Image
                                                            src={selectedCompany.favicon}
                                                            alt="Company favicon"
                                                            width={80}
                                                            height={80}
                                                            className="rounded border"
                                                            style={{ objectFit: 'contain' }}
                                                        />
                                                    </div>
                                                </Col>
                                            )}
                                        </Row>
                                    </div>
                                )}

                                <Tabs defaultActiveKey="basic" className="mb-3">
                                    <Tab eventKey="basic" title="Basic Information">
                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Company Name</label>
                                                    <p className="text-muted mb-0">{selectedCompany.name}</p>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Legal Name</label>
                                                    <p className="text-muted mb-0">{selectedCompany.legal_name || 'Not provided'}</p>
                                                </div>
                                            </Col>
                                        </Row>

                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Trading Name</label>
                                                    <p className="text-muted mb-0">{selectedCompany.trading_name || 'Not provided'}</p>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Short Name</label>
                                                    <p className="text-muted mb-0">{selectedCompany.short_name || 'Not provided'}</p>
                                                </div>
                                            </Col>
                                        </Row>

                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Company Type</label>
                                                    <p className="mb-0">
                                                        <span className="badge bg-info bg-opacity-10 text-info fs-12 px-2 py-1">
                                                            {COMPANY_TYPES.find(t => t.value === selectedCompany.company_type)?.label || selectedCompany.company_type}
                                                        </span>
                                                    </p>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Status</label>
                                                    <p className="mb-0">
                                                        <span className={`badge ${getStatusBadgeClass(selectedCompany.status)} fs-12 px-2 py-1`}>
                                                            {STATUS_CHOICES.find(s => s.value === selectedCompany.status)?.label || selectedCompany.status}
                                                        </span>
                                                    </p>
                                                </div>
                                            </Col>
                                        </Row>

                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Registration Number</label>
                                                    <p className="text-muted mb-0">{selectedCompany.registration_number || 'Not provided'}</p>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Tax ID</label>
                                                    <p className="text-muted mb-0">{selectedCompany.tax_id || 'Not provided'}</p>
                                                </div>
                                            </Col>
                                        </Row>

                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Employee ID Prefix</label>
                                                    <p className="text-muted mb-0">{selectedCompany.employee_id_prefix || 'Not provided'}</p>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Company Group</label>
                                                    <p className="text-muted mb-0">
                                                        {selectedCompany.company_group_name || 'Not assigned to any group'}
                                                    </p>
                                                </div>
                                            </Col>
                                        </Row>

                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Founded Date</label>
                                                    <p className="text-muted mb-0">
                                                        {selectedCompany.founded_date ?
                                                            new Date(selectedCompany.founded_date).toLocaleDateString('en-US', {
                                                                day: '2-digit',
                                                                month: 'long',
                                                                year: 'numeric'
                                                            }) :
                                                            'Not provided'
                                                        }
                                                    </p>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Parent Company</label>
                                                    <p className="mb-0">
                                                        <span className={`badge ${selectedCompany.is_parent_company ? 'bg-success' : 'bg-secondary'} fs-12 px-2 py-1`}>
                                                            {selectedCompany.is_parent_company ? 'Yes' : 'No'}
                                                        </span>
                                                    </p>
                                                </div>
                                            </Col>
                                        </Row>
                                    </Tab>

                                    <Tab eventKey="contact" title="Contact & Address">
                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Email</label>
                                                    <p className="text-muted mb-0">{selectedCompany.email || 'Not provided'}</p>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Phone</label>
                                                    <p className="text-muted mb-0">{selectedCompany.phone || 'Not provided'}</p>
                                                </div>
                                            </Col>
                                        </Row>
                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">City</label>
                                                    <p className="text-muted mb-0">{selectedCompany.city || 'Not provided'}</p>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">State/Province</label>
                                                    <p className="text-muted mb-0">{selectedCompany.state_province || 'Not provided'}</p>
                                                </div>
                                            </Col>
                                        </Row>

                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Postal Code</label>
                                                    <p className="text-muted mb-0">{selectedCompany.postal_code || 'Not provided'}</p>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Country</label>
                                                    <p className="text-muted mb-0">
                                                        {selectedCompany.country ?
                                                            COUNTRIES.find(c => c.code === selectedCompany.country)?.name || selectedCompany.country
                                                            : 'Not provided'
                                                        }
                                                    </p>
                                                </div>
                                            </Col>
                                        </Row>

                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Address Line 1</label>
                                            <p className="text-muted mb-0">{selectedCompany.address_line1 || 'Not provided'}</p>
                                        </div>

                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Address Line 2</label>
                                            <p className="text-muted mb-0">{selectedCompany.address_line2 || 'Not provided'}</p>
                                        </div>

                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Website</label>
                                            <p className="mb-0">
                                                {selectedCompany.website ? (
                                                    <a
                                                        href={selectedCompany.website}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-primary"
                                                    >
                                                        {selectedCompany.website}
                                                    </a>
                                                ) : (
                                                    <span className="text-muted">Not provided</span>
                                                )}
                                            </p>
                                        </div>


                                    </Tab>

                                    <Tab eventKey="details" title="Business Details">
                                        {selectedCompany.tag_line && (
                                            <div className="mb-3">
                                                <label className="form-label fw-semibold">Tag Line</label>
                                                <p className="text-muted mb-0 fst-italic">&quot;{selectedCompany.tag_line}&quot;</p>
                                            </div>
                                        )}

                                        {selectedCompany.description && (
                                            <div className="mb-3">
                                                <label className="form-label fw-semibold">Description</label>
                                                <p className="text-muted mb-0">{selectedCompany.description}</p>
                                            </div>
                                        )}

                                        {selectedCompany.mission_statement && (
                                            <div className="mb-3">
                                                <label className="form-label fw-semibold">Mission Statement</label>
                                                <p className="text-muted mb-0">{selectedCompany.mission_statement}</p>
                                            </div>
                                        )}

                                        {selectedCompany.vision_statement && (
                                            <div className="mb-3">
                                                <label className="form-label fw-semibold">Vision Statement</label>
                                                <p className="text-muted mb-0">{selectedCompany.vision_statement}</p>
                                            </div>
                                        )}

                                        {selectedCompany.industries && selectedCompany.industries.length > 0 && (
                                            <div className="mb-3">
                                                <label className="form-label fw-semibold">Industries</label>
                                                <div className="d-flex flex-wrap gap-2">
                                                    {selectedCompany.industries.map(industryId => {
                                                        const industry = industries.find(ind => ind.id === industryId);
                                                        return industry ? (
                                                            <span key={industryId} className="badge bg-primary bg-opacity-10 text-primary fs-12 px-2 py-1">
                                                                {industry.name}
                                                            </span>
                                                        ) : null;
                                                    })}
                                                </div>
                                            </div>
                                        )}
                                    </Tab>
                                </Tabs>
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
                                    handleEditClick(selectedCompany);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Company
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
                        {selectedCompany && (
                            <div>
                                <p className="mb-3">Are you sure you want to delete this company? This action cannot be undone.</p>
                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center gap-3">
                                        <div>
                                            {selectedCompany.logo ? (
                                                <Image
                                                    src={selectedCompany.logo}
                                                    alt="company logo"
                                                    className="avatar-md rounded"
                                                    width={48}
                                                    height={48}
                                                />
                                            ) : (
                                                <div className="avatar-md bg-danger bg-opacity-10 rounded d-flex align-items-center justify-content-center">
                                                    <IconifyIcon icon="solar:buildings-broken" className="text-danger fs-24" />
                                                </div>
                                            )}
                                        </div>
                                        <div>
                                            <h6 className="mb-1">{selectedCompany.name}</h6>
                                            <p className="text-muted mb-0">
                                                {COMPANY_TYPES.find(t => t.value === selectedCompany.company_type)?.label || selectedCompany.company_type} • {selectedCompany.city || 'No city'}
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
                                    Delete Company
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default CompanyManagementPage;