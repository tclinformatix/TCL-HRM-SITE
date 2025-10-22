'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import { secureTokenManager } from '@/utils/secureTokenManager';

const CompanyRelationshipManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    const [relationships, setRelationships] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [typeFilter, setTypeFilter] = useState('');
    const [companyFilter, setCompanyFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(5);

    // Modal states
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);

    // Form states
    const [selectedRelationship, setSelectedRelationship] = useState(null);
    const [formData, setFormData] = useState({
        from_company: '',
        to_company: '',
        relationship_type: 'PARTNER',
        ownership_percentage: '',
        start_date: '',
        end_date: '',
        description: ''
    });
    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // PERMISSIONS: Hook for company relationship permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('company-relationship', ['view', 'create', 'update', 'delete']);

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

    // Relationship types
    const RELATIONSHIP_TYPES = [
        { value: 'SUBSIDIARY', label: 'Subsidiary' },
        { value: 'SISTER', label: 'Sister Concern' },
        { value: 'PARTNER', label: 'Business Partner' },
        { value: 'VENDOR', label: 'Vendor' },
        { value: 'CLIENT', label: 'Client' },
        { value: 'COMPETITOR', label: 'Competitor' },
        { value: 'OTHER', label: 'Other' }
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
    const fetchRelationships = useCallback(async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-relationship/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setRelationships(data);
            } else {
                throw new Error('Failed to fetch company relationships');
            }
        } catch (error) {
            // console.error('Error fetching relationships:', error);
            showAlert('Failed to fetch company relationships', 'danger');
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
            // console.log('✅ User has view permission, loading company relationships...');
            fetchRelationships();
            fetchCompanies();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            // console.log('❌ User does not have view permission, skipping data load');
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchRelationships, fetchCompanies]);

    const createRelationship = async (relationshipData) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-relationship/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(relationshipData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || errorData.detail || 'Failed to create company relationship');
        }

        return response.json();
    };

    const updateRelationship = async (id, relationshipData) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-relationship/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(relationshipData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update company relationship');
        }

        return response.json();
    };

    const deleteRelationship = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-relationship/${id}/delete/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete company relationship');
        }
    };

    const resetForm = () => {
        setFormData({
            from_company: '',
            to_company: '',
            relationship_type: 'PARTNER',
            ownership_percentage: '',
            start_date: '',
            end_date: '',
            description: ''
        });
        setFormErrors({});
        setSelectedRelationship(null);
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.from_company) {
            errors.from_company = 'From company is required';
        }

        if (!formData.to_company) {
            errors.to_company = 'To company is required';
        }

        if (formData.from_company === formData.to_company) {
            errors.to_company = 'From and To company cannot be the same';
        }

        if (formData.ownership_percentage && (formData.ownership_percentage < 0 || formData.ownership_percentage > 100)) {
            errors.ownership_percentage = 'Ownership percentage must be between 0 and 100';
        }

        if (formData.start_date && formData.end_date && new Date(formData.end_date) < new Date(formData.start_date)) {
            errors.end_date = 'End date cannot be before start date';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // Modal Handlers
    const handleAddClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create company relationships', 'warning');
            return;
        }
        resetForm();
        setShowAddModal(true);
    };

    const formatDateForInput = (dateString) => {
        if (!dateString) return '';

        try {
            // Create date object from the string
            const date = new Date(dateString);

            // Check if date is valid
            if (isNaN(date.getTime())) {
                return '';
            }

            // Format as YYYY-MM-DD for HTML date input
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');

            return `${year}-${month}-${day}`;
        } catch (error) {
            // console.error('Error formatting date:', error);
            return '';
        }
    };

    const handleEditClick = (relationship) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update company relationships', 'warning');
            return;
        }
        setSelectedRelationship(relationship);
        setFormData({
            from_company: relationship.from_company || '',
            to_company: relationship.to_company || '',
            relationship_type: relationship.relationship_type || 'PARTNER',
            ownership_percentage: relationship.ownership_percentage || '',
            start_date: formatDateForInput(relationship.start_date),
            end_date: formatDateForInput(relationship.end_date),
            description: relationship.description || ''
        });
        setFormErrors({});
        setShowEditModal(true);
    };

    const handleViewClick = (relationship) => {
        setSelectedRelationship(relationship);
        setShowViewModal(true);
    };

    const handleDeleteClick = (relationship) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete company relationships', 'warning');
            return;
        }
        setSelectedRelationship(relationship);
        setShowDeleteModal(true);
    };

    // Form Handlers
    const handleInputChange = (e) => {
        const { name, value, type } = e.target;
        let processedValue = value;

        if (type === 'number') {
            processedValue = value === '' ? '' : parseFloat(value);
        }

        setFormData(prev => ({
            ...prev,
            [name]: processedValue
        }));

        // Clear error when user starts typing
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
            await createRelationship(formData);
            setShowAddModal(false);
            resetForm();
            await fetchRelationships();
            showAlert('Company relationship created successfully!', 'success');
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
            await updateRelationship(selectedRelationship.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchRelationships();
            showAlert('Company relationship updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        setSubmitLoading(true);
        try {
            await deleteRelationship(selectedRelationship.id);
            setShowDeleteModal(false);
            await fetchRelationships();
            showAlert('Company relationship deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedRelationship(null);
        }
    };

    // Get relationship badge class
    const getRelationshipBadgeClass = (type) => {
        switch (type) {
            case 'SUBSIDIARY':
                return 'bg-primary text-white';
            case 'SISTER':
                return 'bg-info text-white';
            case 'PARTNER':
                return 'bg-success text-white';
            case 'VENDOR':
                return 'bg-warning text-dark';
            case 'CLIENT':
                return 'bg-secondary text-white';
            case 'COMPETITOR':
                return 'bg-danger text-white';
            default:
                return 'bg-light text-dark';
        }
    };

    // Get unique values for filters
    const filterOptions = useMemo(() => {
        const types = [...new Set(relationships.map(rel => rel.relationship_type).filter(Boolean))];
        const companyNames = [...new Set([
            ...relationships.map(rel => rel.from_company_name),
            ...relationships.map(rel => rel.to_company_name)
        ].filter(Boolean))];
        return { types, companyNames };
    }, [relationships]);

    // Filter and search
    const filteredRelationships = useMemo(() => {
        return relationships.filter(relationship => {
            const matchesSearch = searchTerm === '' ||
                relationship.from_company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                relationship.to_company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                relationship.description?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesType = typeFilter === '' || relationship.relationship_type === typeFilter;

            const matchesCompany = companyFilter === '' ||
                relationship.from_company_name === companyFilter ||
                relationship.to_company_name === companyFilter;

            return matchesSearch && matchesType && matchesCompany;
        });
    }, [relationships, searchTerm, typeFilter, companyFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredRelationships.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentRelationships = filteredRelationships.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, typeFilter, companyFilter, itemsPerPage]);

    // Clear all filters
    const clearFilters = () => {
        setSearchTerm('');
        setTypeFilter('');
        setCompanyFilter('');
        setCurrentPage(1);
    };

    // PERMISSIONS: Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Company Management" title="Company Relationship Management" />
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
                <PageTitle subName="Company Management" title="Company Relationship Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading company relationships...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="company-relationship" requiredAction="view">
            <>
                <PageTitle subName="Company Management" title="Company Relationship Management" />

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
                                    <CardTitle as={'h4'} className="mb-0">Company Relationship List</CardTitle>
                                    <div className="d-flex gap-2">
                                        {uiPermissions.canCreate && (
                                            <Button variant="primary" size="sm" onClick={handleAddClick}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Add Relationship
                                            </Button>
                                        )}
                                    </div>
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
                                                placeholder="Search relationships..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Select
                                            value={typeFilter}
                                            onChange={(e) => setTypeFilter(e.target.value)}
                                        >
                                            <option value="">All Types</option>
                                            {filterOptions.types.map(type => (
                                                <option key={type} value={type}>
                                                    {RELATIONSHIP_TYPES.find(t => t.value === type)?.label || type}
                                                </option>
                                            ))}
                                        </Form.Select>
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
                                    <Col md={2}>
                                        <Button
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                            disabled={!searchTerm && !typeFilter && !companyFilter}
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
                                {(searchTerm || typeFilter || companyFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredRelationships.length} of {relationships.length} relationships
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {typeFilter && <span className="ms-1">• Type: {RELATIONSHIP_TYPES.find(t => t.value === typeFilter)?.label || typeFilter}</span>}
                                            {companyFilter && <span className="ms-1">• Company: {companyFilter}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentRelationships.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:share-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Company Relationships Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredRelationships.length === 0 && relationships.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "Get started by adding your first company relationship"
                                            }
                                        </p>
                                        {filteredRelationships.length === 0 && relationships.length > 0 ? (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        ) : (
                                            <>
                                                {uiPermissions.canCreate && (
                                                    <Button variant="primary" onClick={handleAddClick}>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Add Relationship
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
                                                    <th>From Company</th>
                                                    <th>Relationship</th>
                                                    <th>To Company</th>
                                                    <th>Ownership</th>
                                                    <th>Duration</th>
                                                    <th>Description</th>
                                                    <th style={{ width: '120px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentRelationships.map((relationship, idx) => (
                                                    <tr key={relationship.id}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon icon="solar:buildings-broken" className="text-primary fs-18" />
                                                                </div>
                                                                <div>
                                                                    <span className="text-dark fw-medium fs-15">
                                                                        {relationship.from_company_name || 'Unknown'}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex align-items-center justify-content-center">
                                                                <span className={`badge ${getRelationshipBadgeClass(relationship.relationship_type)} fs-12 px-2 py-1`}>
                                                                    {RELATIONSHIP_TYPES.find(t => t.value === relationship.relationship_type)?.label || relationship.relationship_type}
                                                                </span>
                                                                <IconifyIcon icon="solar:arrow-right-broken" className="mx-2 text-muted" />
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="avatar-sm bg-secondary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon icon="solar:buildings-broken" className="text-secondary fs-18" />
                                                                </div>
                                                                <div>
                                                                    <span className="text-dark fw-medium fs-15">
                                                                        {relationship.to_company_name || 'Unknown'}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            {relationship.ownership_percentage ? (
                                                                <Badge bg="info" className="fs-12">
                                                                    {relationship.ownership_percentage}%
                                                                </Badge>
                                                            ) : (
                                                                <span className="text-muted">N/A</span>
                                                            )}
                                                        </td>
                                                        <td>
                                                            <div className="d-flex flex-column">
                                                                <span className="fs-13 text-dark">
                                                                    {relationship.start_date ?
                                                                        new Date(relationship.start_date).toLocaleDateString('en-US', {
                                                                            day: '2-digit',
                                                                            month: 'short',
                                                                            year: 'numeric'
                                                                        }) :
                                                                        'Not set'
                                                                    }
                                                                </span>
                                                                {relationship.end_date && (
                                                                    <span className="fs-12 text-muted">
                                                                        to {new Date(relationship.end_date).toLocaleDateString('en-US', {
                                                                            day: '2-digit',
                                                                            month: 'short',
                                                                            year: 'numeric'
                                                                        })}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <span className="text-muted">
                                                                {relationship.description ?
                                                                    (relationship.description.length > 30 ?
                                                                        relationship.description.substring(0, 30) + '...' :
                                                                        relationship.description
                                                                    ) :
                                                                    'No description'
                                                                }
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-2">
                                                                <Button
                                                                    variant="light"
                                                                    size="sm"
                                                                    title="View Relationship"
                                                                    onClick={() => handleViewClick(relationship)}
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" className="align-middle fs-18" />
                                                                </Button>
                                                                {uiPermissions.canUpdate && (
                                                                    <Button
                                                                        variant="soft-primary"
                                                                        size="sm"
                                                                        title="Edit Relationship"
                                                                        onClick={() => handleEditClick(relationship)}
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" className="align-middle fs-18" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        title="Delete Relationship"
                                                                        onClick={() => handleDeleteClick(relationship)}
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
                                        <div className="d-flex align-items-center gap-3">
                                            <div className="text-muted">
                                                Showing {startIndex + 1} to {Math.min(endIndex, filteredRelationships.length)} of {filteredRelationships.length} relationship{filteredRelationships.length !== 1 && 's'}
                                                {filteredRelationships.length !== relationships.length && (
                                                    <span className="text-info ms-1">
                                                        (filtered from {relationships.length} total)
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

                {/* Add Relationship Modal */}
                <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Add Company Relationship
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        <Form>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>From Company <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="from_company"
                                            value={formData.from_company}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.from_company}
                                        >
                                            <option value="">Select From Company</option>
                                            {companies.map(company => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.from_company}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>To Company <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="to_company"
                                            value={formData.to_company}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.to_company}
                                        >
                                            <option value="">Select To Company</option>
                                            {companies.filter(company => company.id != formData.from_company).map(company => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.to_company}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Relationship Type</Form.Label>
                                        <Form.Select
                                            name="relationship_type"
                                            value={formData.relationship_type}
                                            onChange={handleInputChange}
                                        >
                                            {RELATIONSHIP_TYPES.map(type => (
                                                <option key={type.value} value={type.value}>
                                                    {type.label}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Ownership Percentage</Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="ownership_percentage"
                                            value={formData.ownership_percentage}
                                            onChange={handleInputChange}
                                            placeholder="0.00"
                                            min="0"
                                            max="100"
                                            step="0.01"
                                            isInvalid={!!formErrors.ownership_percentage}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.ownership_percentage}
                                        </Form.Control.Feedback>
                                        <Form.Text className="text-muted">
                                            Optional - Percentage of ownership (0-100%)
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Start Date</Form.Label>
                                        <Form.Control
                                            type="date"
                                            name="start_date"
                                            value={formData.start_date}
                                            onChange={handleInputChange}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>End Date</Form.Label>
                                        <Form.Control
                                            type="date"
                                            name="end_date"
                                            value={formData.end_date}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.end_date}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.end_date}
                                        </Form.Control.Feedback>
                                        <Form.Text className="text-muted">
                                            Optional - Leave empty for ongoing relationships
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Form.Group className="mb-3">
                                <Form.Label>Description</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    name="description"
                                    value={formData.description}
                                    onChange={handleInputChange}
                                    placeholder="Enter relationship description (optional)"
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
                                    Create Relationship
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Edit Relationship Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Company Relationship
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        {/* Same form as Add modal */}
                        <Form>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>From Company <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="from_company"
                                            value={formData.from_company}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.from_company}
                                        >
                                            <option value="">Select From Company</option>
                                            {companies.map(company => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.from_company}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>To Company <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="to_company"
                                            value={formData.to_company}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.to_company}
                                        >
                                            <option value="">Select To Company</option>
                                            {companies.filter(company => company.id != formData.from_company).map(company => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.to_company}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Relationship Type</Form.Label>
                                        <Form.Select
                                            name="relationship_type"
                                            value={formData.relationship_type}
                                            onChange={handleInputChange}
                                        >
                                            {RELATIONSHIP_TYPES.map(type => (
                                                <option key={type.value} value={type.value}>
                                                    {type.label}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Ownership Percentage</Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="ownership_percentage"
                                            value={formData.ownership_percentage}
                                            onChange={handleInputChange}
                                            placeholder="0.00"
                                            min="0"
                                            max="100"
                                            step="0.01"
                                            isInvalid={!!formErrors.ownership_percentage}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.ownership_percentage}
                                        </Form.Control.Feedback>
                                        <Form.Text className="text-muted">
                                            Optional - Percentage of ownership (0-100%)
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Start Date</Form.Label>
                                        <Form.Control
                                            type="date"
                                            name="start_date"
                                            value={formData.start_date}
                                            onChange={handleInputChange}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>End Date</Form.Label>
                                        <Form.Control
                                            type="date"
                                            name="end_date"
                                            value={formData.end_date}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.end_date}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.end_date}
                                        </Form.Control.Feedback>
                                        <Form.Text className="text-muted">
                                            Optional - Leave empty for ongoing relationships
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Form.Group className="mb-3">
                                <Form.Label>Description</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    name="description"
                                    value={formData.description}
                                    onChange={handleInputChange}
                                    placeholder="Enter relationship description (optional)"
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
                                    Update Relationship
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* View Relationship Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Company Relationship Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedRelationship && (
                            <div>
                                <div className="text-center mb-4">
                                    <div className="d-flex align-items-center justify-content-center gap-3">
                                        <div className="text-center">
                                            <div className="avatar-lg bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-2">
                                                <IconifyIcon icon="solar:buildings-broken" className="text-primary fs-32" />
                                            </div>
                                            <p className="fw-semibold mb-0">{selectedRelationship.from_company_name}</p>
                                        </div>
                                        <div className="text-center">
                                            <span className={`badge ${getRelationshipBadgeClass(selectedRelationship.relationship_type)} fs-12 px-3 py-2 mb-2`}>
                                                {RELATIONSHIP_TYPES.find(t => t.value === selectedRelationship.relationship_type)?.label || selectedRelationship.relationship_type}
                                            </span>
                                            <div>
                                                <IconifyIcon icon="solar:arrow-right-broken" className="fs-24 text-muted" />
                                            </div>
                                        </div>
                                        <div className="text-center">
                                            <div className="avatar-lg bg-secondary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-2">
                                                <IconifyIcon icon="solar:buildings-broken" className="text-secondary fs-32" />
                                            </div>
                                            <p className="fw-semibold mb-0">{selectedRelationship.to_company_name}</p>
                                        </div>
                                    </div>
                                </div>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Ownership Percentage</label>
                                            <p className="mb-0">
                                                {selectedRelationship.ownership_percentage ? (
                                                    <Badge bg="info" className="fs-12">
                                                        {selectedRelationship.ownership_percentage}%
                                                    </Badge>
                                                ) : (
                                                    <span className="text-muted">Not specified</span>
                                                )}
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Relationship Status</label>
                                            <p className="mb-0">
                                                <span className={`badge ${selectedRelationship.end_date ? 'bg-secondary' : 'bg-success'} fs-12 px-2 py-1`}>
                                                    {selectedRelationship.end_date ? 'Ended' : 'Active'}
                                                </span>
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Start Date</label>
                                            <p className="text-muted mb-0">
                                                {selectedRelationship.start_date ?
                                                    new Date(selectedRelationship.start_date).toLocaleDateString('en-US', {
                                                        day: '2-digit',
                                                        month: 'long',
                                                        year: 'numeric'
                                                    }) :
                                                    'Not specified'
                                                }
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">End Date</label>
                                            <p className="text-muted mb-0">
                                                {selectedRelationship.end_date ?
                                                    new Date(selectedRelationship.end_date).toLocaleDateString('en-US', {
                                                        day: '2-digit',
                                                        month: 'long',
                                                        year: 'numeric'
                                                    }) :
                                                    'Ongoing'
                                                }
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                {selectedRelationship.description && (
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Description</label>
                                        <p className="text-muted mb-0">{selectedRelationship.description}</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowViewModal(false)}>
                            Close
                        </Button>
                        <Button
                            variant="primary"
                            onClick={() => {
                                setShowViewModal(false);
                                handleEditClick(selectedRelationship);
                            }}
                        >
                            <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                            Edit Relationship
                        </Button>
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
                        {selectedRelationship && (
                            <div>
                                <p className="mb-3">Are you sure you want to delete this company relationship? This action cannot be undone.</p>
                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center justify-content-center gap-2">
                                        <span className="fw-semibold">{selectedRelationship.from_company_name}</span>
                                        <IconifyIcon icon="solar:arrow-right-broken" className="text-muted" />
                                        <span className={`badge ${getRelationshipBadgeClass(selectedRelationship.relationship_type)} fs-12`}>
                                            {RELATIONSHIP_TYPES.find(t => t.value === selectedRelationship.relationship_type)?.label || selectedRelationship.relationship_type}
                                        </span>
                                        <IconifyIcon icon="solar:arrow-right-broken" className="text-muted" />
                                        <span className="fw-semibold">{selectedRelationship.to_company_name}</span>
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
                                    Delete Relationship
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default CompanyRelationshipManagementPage;