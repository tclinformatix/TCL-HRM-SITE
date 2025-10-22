'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import Image from 'next/image';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import { secureTokenManager } from '@/utils/secureTokenManager';

const CompanyGroupManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    const [companyGroups, setCompanyGroups] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal states
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);

    // Form states
    const [selectedCompany, setSelectedCompany] = useState([]);
    const [selectedCompanyGroup, setSelectedCompanyGroup] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        website: '',
        founded_date: '',
        headquarters_country: '',
        headquarters_city: '',
        logo: null,
        big_logo: null,
        small_logo: null,
        favicon: null
    });
    const [logoPreview, setLogoPreview] = useState('');
    const [bigLogoPreview, setBigLogoPreview] = useState('');
    const [smallLogoPreview, setSmallLogoPreview] = useState('');
    const [faviconPreview, setFaviconPreview] = useState('');
    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // PERMISSIONS: Hook for company-group permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('company-group', ['view', 'create', 'update', 'delete']);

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

    // Countries list (you might want to import this from a separate file)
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

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 4000);
    }, []);


    const fetchCompanies = useCallback(async (id) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });
            const data = await response.json();
            setSelectedCompany(data.filter(company => company.company_group === id));
        } catch (error) {
            // console.error(error);
            showAlert('Failed to fetch companies', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchCompanyGroups = useCallback(async () => {
        try {
            setLoading(true);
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
                if (data.length > 0) {
                    fetchCompanies(data[0].id); // Fetch companies for the first group
                }
            } else {
                throw new Error('Failed to fetch company groups');
            }
        } catch (error) {
            // console.error('Error fetching company groups:', error);
            showAlert('Failed to fetch company groups', 'danger');
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert, fetchCompanies]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchCompanyGroups();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchCompanyGroups]);

    const createCompanyGroup = async (companyGroupData) => {
        const formData = new FormData();

        // Append all form fields
        Object.keys(companyGroupData).forEach(key => {
            if (companyGroupData[key] !== null && companyGroupData[key] !== '') {
                if (['logo', 'big_logo', 'small_logo', 'favicon'].includes(key) && companyGroupData[key] instanceof File) {
                    formData.append(key, companyGroupData[key]);
                } else if (!['logo', 'big_logo', 'small_logo', 'favicon'].includes(key)) {
                    formData.append(key, companyGroupData[key]);
                }
            }
        });

        const response = await fetch(`${API_BASE_URL}/api/business_company/company-group/create/`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: formData,
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create company group');
        }

        return response.json();
    };

    const updateCompanyGroup = async (id, companyGroupData) => {
        const formData = new FormData();

        // Append all form fields
        Object.keys(companyGroupData).forEach(key => {
            if (companyGroupData[key] !== null && companyGroupData[key] !== '') {
                if (['logo', 'big_logo', 'small_logo', 'favicon'].includes(key) && companyGroupData[key] instanceof File) {
                    formData.append(key, companyGroupData[key]);
                } else if (!['logo', 'big_logo', 'small_logo', 'favicon'].includes(key)) {
                    formData.append(key, companyGroupData[key]);
                }
            }
        });

        const response = await fetch(`${API_BASE_URL}/api/business_company/company-group/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: formData,
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update company group');
        }

        return response.json();
    };

    const deleteCompanyGroup = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-group/${id}/delete/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete company group');
        }
    };

    const resetForm = () => {
        setFormData({
            name: '',
            description: '',
            website: '',
            founded_date: '',
            headquarters_country: '',
            headquarters_city: '',
            logo: null,
            big_logo: null,
            small_logo: null,
            favicon: null
        });
        setLogoPreview('');
        setBigLogoPreview('');
        setSmallLogoPreview('');
        setFaviconPreview('');
        setFormErrors({});
        setSelectedCompanyGroup(null);
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.name.trim()) {
            errors.name = 'Company group name is required';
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

    const handleEditClick = (companyGroup) => {
        setSelectedCompanyGroup(companyGroup);
        setFormData({
            name: companyGroup.name || '',
            description: companyGroup.description || '',
            website: companyGroup.website || '',
            founded_date: companyGroup.founded_date || '',
            headquarters_country: companyGroup.headquarters_country || '',
            headquarters_city: companyGroup.headquarters_city || '',
            logo: null,
            big_logo: null,
            small_logo: null,
            favicon: null
        });
        setLogoPreview(companyGroup.logo || '');
        setBigLogoPreview(companyGroup.big_logo || '');
        setSmallLogoPreview(companyGroup.small_logo || '');
        setFaviconPreview(companyGroup.favicon || '');
        setFormErrors({});
        setShowEditModal(true);
    };

    const handleViewClick = (companyGroup) => {
        setSelectedCompanyGroup(companyGroup);
        setShowViewModal(true);
    };

    const handleDeleteClick = (companyGroup) => {
        setSelectedCompanyGroup(companyGroup);
        setShowDeleteModal(true);
    };

    // Form Handlers
    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));

        // Clear error when user starts typing
        if (formErrors[name]) {
            setFormErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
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
            showAlert('You do not have permission to create company groups', 'warning');
            return;
        }

        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await createCompanyGroup(formData);
            setShowAddModal(false);
            resetForm();
            await fetchCompanyGroups();
            showAlert('Company group created successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleEditSubmit = async () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update company groups', 'warning');
            return;
        }

        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await updateCompanyGroup(selectedCompanyGroup.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchCompanyGroups();
            showAlert('Company group updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete company groups', 'warning');
            return;
        }

        setSubmitLoading(true);
        try {
            await deleteCompanyGroup(selectedCompanyGroup.id);
            setShowDeleteModal(false);
            await fetchCompanyGroups();
            showAlert('Company group deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedCompanyGroup(null);
        }
    };

    // Filter and search
    const filteredCompanyGroups = useMemo(() => {
        return companyGroups.filter(group => {
            const matchesSearch = searchTerm === '' ||
                group.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                group.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                group.headquarters_city?.toLowerCase().includes(searchTerm.toLowerCase());

            return matchesSearch;
        });
    }, [companyGroups, searchTerm]);

    // Pagination
    const totalPages = Math.ceil(filteredCompanyGroups.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentCompanyGroups = filteredCompanyGroups.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm]);

    // Clear all filters
    const clearFilters = () => {
        setSearchTerm('');
        setCurrentPage(1);
    };

    // PERMISSIONS: Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Company Management" title="Company Group Management" />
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
                <PageTitle subName="Company Management" title="Company Group Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading company groups...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="company-group" requiredAction="view">
            <>
                <PageTitle subName="Company Management" title="Company Group Management" />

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
                                    <CardTitle as={'h4'} className="mb-0">Company Group List</CardTitle>
                                    {/* Only show Add button if company groups length is not 1 */}
                                    {((companyGroups.length !== 1 && uiPermissions.canCreate) || uiPermissions.isSuperUser) && (
                                        <Button variant="primary" size="sm" onClick={handleAddClick}>
                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                            Add Company Group
                                        </Button>
                                    )}
                                </div>

                                {/* Search */}
                                <Row className="g-3">
                                    <Col md={12}>
                                        <InputGroup>
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-broken" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search company groups..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>
                                    {/* <Col md={4}>
                                    <Button
                                        variant="outline-secondary"
                                        className="w-100"
                                        onClick={clearFilters}
                                        disabled={!searchTerm}
                                    >
                                        <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                        Clear
                                    </Button>
                                </Col> */}
                                </Row>

                                {/* Filter Summary */}
                                {searchTerm && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredCompanyGroups.length} of {companyGroups.length} company groups
                                            <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentCompanyGroups.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:buildings-3-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Company Groups Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredCompanyGroups.length === 0 && companyGroups.length > 0
                                                ? "Try adjusting your search criteria"
                                                : "Get started by adding your first company group"
                                            }
                                        </p>
                                        {filteredCompanyGroups.length === 0 && companyGroups.length > 0 ? (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        ) : (
                                            companyGroups.length !== 1 && uiPermissions.canCreate && (
                                                <Button variant="primary" onClick={handleAddClick}>
                                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                    Add Company Group
                                                </Button>
                                            )
                                        )}
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th style={{ width: '50px' }}>#</th>
                                                    <th>Group Name & Logo</th>
                                                    <th>Description</th>
                                                    <th>Headquarters</th>
                                                    <th>Founded</th>
                                                    <th>Total Companies</th>
                                                    <th>Website</th>
                                                    <th style={{ width: '120px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentCompanyGroups.map((group, idx) => (
                                                    <tr key={group.id}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-3">
                                                                <div>
                                                                    {group.logo ? (
                                                                        <Image
                                                                            src={group.logo}
                                                                            alt="group logo"
                                                                            className="avatar-md rounded"
                                                                            width={48}
                                                                            height={48}
                                                                        />
                                                                    ) : (
                                                                        <div className="avatar-md bg-primary bg-opacity-10 rounded d-flex align-items-center justify-content-center">
                                                                            <IconifyIcon icon="solar:buildings-3-broken" className="text-primary fs-24" />
                                                                        </div>
                                                                    )}
                                                                </div>
                                                                <div>
                                                                    <span className="text-dark fw-medium fs-15">
                                                                        {group.name}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <span className="text-muted">
                                                                {group.description ?
                                                                    (group.description.length > 60 ?
                                                                        group.description.substring(0, 60) + '...' :
                                                                        group.description
                                                                    ) :
                                                                    'No description'
                                                                }
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex flex-column">
                                                                <span className="fs-13 text-dark">
                                                                    {group.headquarters_city || 'Not set'}
                                                                </span>
                                                                <span className="fs-12 text-muted">
                                                                    {group.headquarters_country ?
                                                                        COUNTRIES.find(c => c.code === group.headquarters_country)?.name || group.headquarters_country
                                                                        : 'Not set'
                                                                    }
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            {group.founded_date
                                                                ? new Date(group.founded_date).toLocaleDateString('en-US', {
                                                                    day: '2-digit',
                                                                    month: 'short',
                                                                    year: 'numeric'
                                                                })
                                                                : 'Not set'
                                                            }
                                                        </td>
                                                        <td>
                                                            <div className="d-flex flex-column align-items-center">
                                                                <span className="fs-20 fw-bold text-primary">
                                                                    {selectedCompany.length || 0}
                                                                </span>
                                                                <span className="fs-12 text-muted">
                                                                    {(selectedCompany.length || 0) === 1 ? 'Company' : 'Companies'}
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            {group.website ? (
                                                                <a
                                                                    href={group.website}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="text-primary text-decoration-none"
                                                                >
                                                                    <IconifyIcon icon="solar:link-broken" className="me-1" />
                                                                    Visit
                                                                </a>
                                                            ) : (
                                                                <span className="text-muted">No website</span>
                                                            )}
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-2">
                                                                <Button
                                                                    variant="light"
                                                                    size="sm"
                                                                    title="View Group"
                                                                    onClick={() => handleViewClick(group)}
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" className="align-middle fs-18" />
                                                                </Button>
                                                                {uiPermissions.canUpdate && (
                                                                    <Button
                                                                        variant="soft-primary"
                                                                        size="sm"
                                                                        title="Edit Group"
                                                                        onClick={() => handleEditClick(group)}
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" className="align-middle fs-18" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        title="Delete Group"
                                                                        onClick={() => handleDeleteClick(group)}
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredCompanyGroups.length)} of {filteredCompanyGroups.length} company groups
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

                {/* Add Company Group Modal */}
                <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Add New Company Group
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Group Name <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleInputChange}
                                            placeholder="Enter company group name"
                                            isInvalid={!!formErrors.name}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.name}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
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
                                        <Form.Label>Headquarters Country</Form.Label>
                                        <Form.Select
                                            name="headquarters_country"
                                            value={formData.headquarters_country}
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

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Headquarters City</Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="headquarters_city"
                                            value={formData.headquarters_city}
                                            onChange={handleInputChange}
                                            placeholder="Enter city name"
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>

                            {/* Logo Upload Section */}
                            <Row>
                                <Col md={6}>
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
                                            Upload company group logo (Max 5MB)
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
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
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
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
                                </Col>
                                <Col md={6}>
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
                                </Col>
                            </Row>

                            {/* Logo Previews */}
                            {(logoPreview || bigLogoPreview || smallLogoPreview || faviconPreview) && (
                                <Row>
                                    <Col md={12}>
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
                                    </Col>
                                </Row>
                            )}

                            <Form.Group className="mb-3">
                                <Form.Label>Description</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    name="description"
                                    value={formData.description}
                                    onChange={handleInputChange}
                                    placeholder="Enter company group description (optional)"
                                />
                            </Form.Group>
                        </Form>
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
                                    Create Company Group
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Edit Company Group Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Company Group
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Group Name <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleInputChange}
                                            placeholder="Enter company group name"
                                            isInvalid={!!formErrors.name}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.name}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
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
                                        <Form.Label>Headquarters Country</Form.Label>
                                        <Form.Select
                                            name="headquarters_country"
                                            value={formData.headquarters_country}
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

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Headquarters City</Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="headquarters_city"
                                            value={formData.headquarters_city}
                                            onChange={handleInputChange}
                                            placeholder="Enter city name"
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>

                            {/* Logo Upload Section */}
                            <Row>
                                <Col md={6}>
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
                                            Upload new logo to replace existing (Max 5MB)
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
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
                                            Upload new big logo to replace existing (Max 5MB)
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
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
                                            Upload new small logo to replace existing (Max 5MB)
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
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
                                            Upload new favicon to replace existing (Max 5MB)
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            {/* Logo Previews */}
                            {(logoPreview || bigLogoPreview || smallLogoPreview || faviconPreview) && (
                                <Row>
                                    <Col md={12}>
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
                                    </Col>
                                </Row>
                            )}

                            <Form.Group className="mb-3">
                                <Form.Label>Description</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    name="description"
                                    value={formData.description}
                                    onChange={handleInputChange}
                                    placeholder="Enter company group description (optional)"
                                />
                            </Form.Group>
                        </Form>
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
                                    Update Company Group
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* View Company Group Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Company Group Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedCompanyGroup && (
                            <div>
                                {(selectedCompanyGroup.logo || selectedCompanyGroup.big_logo || selectedCompanyGroup.small_logo || selectedCompanyGroup.favicon) && (
                                    <div className="text-center mb-4">
                                        <Row>
                                            {selectedCompanyGroup.logo && (
                                                <Col md={3}>
                                                    <div className="text-center">
                                                        <p className="mb-1"><small>Logo</small></p>
                                                        <Image
                                                            src={selectedCompanyGroup.logo}
                                                            alt="Company group logo"
                                                            width={80}
                                                            height={80}
                                                            className="rounded border"
                                                            style={{ objectFit: 'contain' }}
                                                        />
                                                    </div>
                                                </Col>
                                            )}
                                            {selectedCompanyGroup.big_logo && (
                                                <Col md={3}>
                                                    <div className="text-center">
                                                        <p className="mb-1"><small>Big Logo</small></p>
                                                        <Image
                                                            src={selectedCompanyGroup.big_logo}
                                                            alt="Company group big logo"
                                                            width={80}
                                                            height={80}
                                                            className="rounded border"
                                                            style={{ objectFit: 'contain' }}
                                                        />
                                                    </div>
                                                </Col>
                                            )}
                                            {selectedCompanyGroup.small_logo && (
                                                <Col md={3}>
                                                    <div className="text-center">
                                                        <p className="mb-1"><small>Small Logo</small></p>
                                                        <Image
                                                            src={selectedCompanyGroup.small_logo}
                                                            alt="Company group small logo"
                                                            width={80}
                                                            height={80}
                                                            className="rounded border"
                                                            style={{ objectFit: 'contain' }}
                                                        />
                                                    </div>
                                                </Col>
                                            )}
                                            {selectedCompanyGroup.favicon && (
                                                <Col md={3}>
                                                    <div className="text-center">
                                                        <p className="mb-1"><small>Favicon</small></p>
                                                        <Image
                                                            src={selectedCompanyGroup.favicon}
                                                            alt="Company group favicon"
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

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Group Name</label>
                                            <p className="text-muted mb-0">{selectedCompanyGroup.name}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Website</label>
                                            <p className="mb-0">
                                                {selectedCompanyGroup.website ? (
                                                    <a
                                                        href={selectedCompanyGroup.website}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-primary"
                                                    >
                                                        {selectedCompanyGroup.website}
                                                    </a>
                                                ) : (
                                                    <span className="text-muted">Not provided</span>
                                                )}
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Founded Date</label>
                                            <p className="text-muted mb-0">
                                                {selectedCompanyGroup.founded_date ?
                                                    new Date(selectedCompanyGroup.founded_date).toLocaleDateString('en-US', {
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
                                            <label className="form-label fw-semibold">Total Companies</label>
                                            <p className="mb-0">
                                                <div className="d-flex align-items-center">
                                                    <span className="fs-20 fw-bold text-primary me-2">
                                                        {selectedCompany.length || 0}
                                                    </span>
                                                    <span className="text-muted">
                                                        {(selectedCompany.length || 0) === 1 ? 'Company' : 'Companies'}
                                                    </span>
                                                </div>
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Headquarters City</label>
                                            <p className="text-muted mb-0">
                                                {selectedCompanyGroup.headquarters_city || 'Not provided'}
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Headquarters Country</label>
                                            <p className="text-muted mb-0">
                                                {selectedCompanyGroup.headquarters_country ?
                                                    COUNTRIES.find(c => c.code === selectedCompanyGroup.headquarters_country)?.name || selectedCompanyGroup.headquarters_country
                                                    : 'Not provided'
                                                }
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Description</label>
                                    <p className="text-muted mb-0">
                                        {selectedCompanyGroup.description || 'No description provided'}
                                    </p>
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
                                    handleEditClick(selectedCompanyGroup);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Company Group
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
                        {selectedCompanyGroup && (
                            <div>
                                <p className="mb-3">Are you sure you want to delete this company group? This action cannot be undone.</p>
                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center gap-3">
                                        <div>
                                            {selectedCompanyGroup.logo ? (
                                                <Image
                                                    src={selectedCompanyGroup.logo}
                                                    alt="group logo"
                                                    className="avatar-md rounded"
                                                    width={48}
                                                    height={48}
                                                />
                                            ) : (
                                                <div className="avatar-md bg-danger bg-opacity-10 rounded d-flex align-items-center justify-content-center">
                                                    <IconifyIcon icon="solar:buildings-3-broken" className="text-danger fs-24" />
                                                </div>
                                            )}
                                        </div>
                                        <div>
                                            <h6 className="mb-1">{selectedCompanyGroup.name}</h6>
                                            <p className="text-muted mb-0">
                                                {selectedCompany.length || 0} Companies • {selectedCompanyGroup.headquarters_city || 'No city'}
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
                                    Delete Company Group
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default CompanyGroupManagementPage;