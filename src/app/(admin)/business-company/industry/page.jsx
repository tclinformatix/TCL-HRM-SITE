'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import { secureTokenManager } from '@/utils/secureTokenManager';

const IndustryManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    const [industries, setIndustries] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [typeFilter, setTypeFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(5); // Change from const to state


    // Modal states
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);

    // Form states
    const [selectedIndustry, setSelectedIndustry] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        industry_type: 'Other',
        description: ''
    });
    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // ✅ PERMISSIONS: Hook for industry permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('industry', ['view', 'create', 'update', 'delete']);

    // ✅ PERMISSIONS: UI permissions object
    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // Industry type options
    const INDUSTRY_TYPES = [
        { value: 'IT', label: 'Information Technology' },
        { value: 'Finance', label: 'Finance' },
        { value: 'Healthcare', label: 'Healthcare' },
        { value: 'Manufacturing', label: 'Manufacturing' },
        { value: 'Retail', label: 'Retail' },
        { value: 'Construction', label: 'Construction' },
        { value: 'Telecommunications', label: 'Telecommunications' },
        { value: 'Energy', label: 'Energy' },
        { value: 'Transportation', label: 'Transportation' },
        { value: 'Hospitality', label: 'Hospitality' },
        { value: 'Education', label: 'Education' },
        { value: 'Agriculture', label: 'Agriculture' },
        { value: 'Real Estate', label: 'Real Estate' },
        { value: 'Entertainment', label: 'Entertainment' },
        { value: 'Media', label: 'Media' },
        { value: 'Pharmaceuticals', label: 'Pharmaceuticals' },
        { value: 'Automotive', label: 'Automotive' },
        { value: 'Food & Beverage', label: 'Food & Beverage' },
        { value: 'Other', label: 'Other' }
    ];

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 4000);
    }, []);

    // API Functions
    const fetchIndustries = useCallback(async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/business_company/industry/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`, // Adjust based on your auth
                },
            });

            if (response.ok) {
                const data = await response.json();
                setIndustries(data);
            } else {
                throw new Error('Failed to fetch industries');
            }
        } catch (error) {
            // console.error('Error fetching industries:', error);
            showAlert('Failed to fetch industries', 'danger');
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const handleItemsPerPageChange = (newItemsPerPage) => {
        setItemsPerPage(newItemsPerPage);
        setCurrentPage(1);
    };

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            // console.log('✅ User has view permission, loading industries...');
            fetchIndustries();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            // console.log('❌ User does not have view permission, skipping data load');
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchIndustries]);

    const createIndustry = async (industryData) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/industry/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(industryData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create industry');
        }

        return response.json();
    };

    const updateIndustry = async (id, industryData) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/industry/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(industryData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update industry');
        }

        return response.json();
    };

    const deleteIndustry = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/industry/${id}/delete/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete industry');
        }
    };

    const resetForm = () => {
        setFormData({
            name: '',
            industry_type: 'Other',
            description: ''
        });
        setFormErrors({});
        setSelectedIndustry(null);
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.name.trim()) {
            errors.name = 'Industry name is required';
        }

        if (!formData.industry_type) {
            errors.industry_type = 'Industry type is required';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // Modal Handlers
    const handleAddClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create industries', 'warning');
            return;
        }
        resetForm();
        setShowAddModal(true);
    };

    const handleEditClick = (industry) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update industries', 'warning');
            return;
        }
        setSelectedIndustry(industry);
        setFormData({
            name: industry.name,
            industry_type: industry.industry_type,
            description: industry.description || ''
        });
        setFormErrors({});
        setShowEditModal(true);
    };

    const handleViewClick = (industry) => {
        setSelectedIndustry(industry);
        setShowViewModal(true);
    };

    const handleDeleteClick = (industry) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete industries', 'warning');
            return;
        }
        setSelectedIndustry(industry);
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

    const handleAddSubmit = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await createIndustry(formData);
            setShowAddModal(false);
            resetForm();
            await fetchIndustries();
            showAlert('Industry created successfully!', 'success');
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
            await updateIndustry(selectedIndustry.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchIndustries();
            showAlert('Industry updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        setSubmitLoading(true);
        try {
            await deleteIndustry(selectedIndustry.id);
            setShowDeleteModal(false);
            await fetchIndustries();
            showAlert('Industry deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedIndustry(null);
        }
    };

    // Get unique industry types for filter
    const filterOptions = useMemo(() => {
        const types = [...new Set(industries.map(industry => industry.industry_type).filter(Boolean))];
        return types;
    }, [industries]);

    // Filter and search
    const filteredIndustries = useMemo(() => {
        return industries.filter(industry => {
            const matchesSearch = searchTerm === '' ||
                industry.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                industry.description?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesType = typeFilter === '' || industry.industry_type === typeFilter;

            return matchesSearch && matchesType;
        });
    }, [industries, searchTerm, typeFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredIndustries.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentIndustries = filteredIndustries.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, typeFilter, itemsPerPage]);

    // Clear all filters
    const clearFilters = () => {
        setSearchTerm('');
        setTypeFilter('');
        setCurrentPage(1);
    };

    // PERMISSIONS: Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Business & Company Management" title="Industry Management" />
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
                <PageTitle subName="Business & Company Management" title="Industry Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading industries...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="industry" requiredAction="view">
            <>
                <PageTitle subName="Business & Company Management" title="Industry Management" />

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
                                    <CardTitle as={'h4'} className="mb-0">Industry List</CardTitle>
                                    <div className="d-flex gap-2">
                                        {uiPermissions.canCreate && (
                                            <Button variant="primary" size="sm" onClick={handleAddClick}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Add Industry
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
                                                placeholder="Search industries..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>
                                    <Col md={4}>
                                        <Form.Select
                                            value={typeFilter}
                                            onChange={(e) => setTypeFilter(e.target.value)}
                                        >
                                            <option value="">All Types</option>
                                            {filterOptions.map(type => (
                                                <option key={type} value={type}>
                                                    {INDUSTRY_TYPES.find(t => t.value === type)?.label || type}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Button
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                            disabled={!searchTerm && !typeFilter}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" />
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
                                {(searchTerm || typeFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredIndustries.length} of {industries.length} industries
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {typeFilter && <span className="ms-1">• Type: {INDUSTRY_TYPES.find(t => t.value === typeFilter)?.label || typeFilter}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentIndustries.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:buildings-2-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Industries Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredIndustries.length === 0 && industries.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "Get started by adding your first industry"
                                            }
                                        </p>
                                        {filteredIndustries.length === 0 && industries.length > 0 ? (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        ) : uiPermissions.canCreate && (
                                            <Button variant="primary" onClick={handleAddClick}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Add Industry
                                            </Button>
                                        )}
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th style={{ width: '50px' }}>#</th>
                                                    <th>Industry Name</th>
                                                    <th>Type</th>
                                                    <th>Description</th>
                                                    <th style={{ width: '120px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentIndustries.map((industry, idx) => (
                                                    <tr key={industry.id}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon icon="solar:buildings-2-broken" className="text-primary fs-18" />
                                                                </div>
                                                                <div>
                                                                    <span className="text-dark fw-medium fs-15">
                                                                        {industry.name}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <span className="badge bg-info bg-opacity-10 text-info fs-12 px-2 py-1">
                                                                {INDUSTRY_TYPES.find(t => t.value === industry.industry_type)?.label || industry.industry_type}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <span className="text-muted">
                                                                {industry.description ?
                                                                    (industry.description.length > 50 ?
                                                                        industry.description.substring(0, 50) + '...' :
                                                                        industry.description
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
                                                                    title="View Industry"
                                                                    onClick={() => handleViewClick(industry)}
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" className="align-middle fs-18" />
                                                                </Button>
                                                                {uiPermissions.canUpdate && (
                                                                    <Button
                                                                        variant="soft-primary"
                                                                        size="sm"
                                                                        title="Edit Industry"
                                                                        onClick={() => handleEditClick(industry)}
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" className="align-middle fs-18" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        title="Delete Industry"
                                                                        onClick={() => handleDeleteClick(industry)}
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
                                                Showing {startIndex + 1} to {Math.min(endIndex, filteredIndustries.length)} of {filteredIndustries.length} industrie{filteredIndustries.length !== 1 ? 's' : ''}
                                                {filteredIndustries.length !== industries.length && (
                                                    <span className="text-info ms-1">
                                                        (filtered from {industries.length} total)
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

                                                        {/* Page numbers */}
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

                {/* Add Industry Modal */}
                <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Add New Industry
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Industry Name <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleInputChange}
                                            placeholder="Enter industry name"
                                            isInvalid={!!formErrors.name}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.name}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Industry Type <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="industry_type"
                                            value={formData.industry_type}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.industry_type}
                                        >
                                            {INDUSTRY_TYPES.map(type => (
                                                <option key={type.value} value={type.value}>
                                                    {type.label}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.industry_type}
                                        </Form.Control.Feedback>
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
                                    placeholder="Enter industry description (optional)"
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
                                    Create Industry
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Edit Industry Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Industry
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Industry Name <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleInputChange}
                                            placeholder="Enter industry name"
                                            isInvalid={!!formErrors.name}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.name}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Industry Type <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="industry_type"
                                            value={formData.industry_type}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.industry_type}
                                        >
                                            {INDUSTRY_TYPES.map(type => (
                                                <option key={type.value} value={type.value}>
                                                    {type.label}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.industry_type}
                                        </Form.Control.Feedback>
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
                                    placeholder="Enter industry description (optional)"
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
                                    Update Industry
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* View Industry Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Industry Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedIndustry && (
                            <div>
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Industry Name</label>
                                            <p className="text-muted mb-0">{selectedIndustry.name}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Industry Type</label>
                                            <p className="mb-0">
                                                <span className="badge bg-info bg-opacity-10 text-info fs-12 px-2 py-1">
                                                    {INDUSTRY_TYPES.find(t => t.value === selectedIndustry.industry_type)?.label || selectedIndustry.industry_type}
                                                </span>
                                            </p>
                                        </div>
                                    </Col>
                                </Row>
                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Description</label>
                                    <p className="text-muted mb-0" style={{ whiteSpace: 'pre-wrap' }}>
                                        {selectedIndustry.description || 'No description provided'}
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
                                    handleEditClick(selectedIndustry);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Industry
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
                        {selectedIndustry && (
                            <div>
                                <p className="mb-3">Are you sure you want to delete this industry? This action cannot be undone.</p>
                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="avatar-md bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:buildings-2-broken" className="text-danger fs-24" />
                                        </div>
                                        <div>
                                            <h6 className="mb-1">{selectedIndustry.name}</h6>
                                            <p className="text-muted mb-0">
                                                {INDUSTRY_TYPES.find(t => t.value === selectedIndustry.industry_type)?.label || selectedIndustry.industry_type}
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
                                    Delete Industry
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default IndustryManagementPage;