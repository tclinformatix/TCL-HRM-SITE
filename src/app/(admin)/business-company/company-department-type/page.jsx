'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import { secureTokenManager } from '@/utils/secureTokenManager';

const CompanyDepartmentTypeManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    const [departmentTypes, setDepartmentTypes] = useState([]);
    const [companies, setCompanies] = useState([]);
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

    // Form states
    const [selectedDepartmentType, setSelectedDepartmentType] = useState(null);
    const [formData, setFormData] = useState({
        company: '',
        department_type: '',
        description: ''
    });
    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // PERMISSIONS: Hook for company-department-type permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('company-department-type', ['view', 'create', 'update', 'delete']);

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

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 4000);
    }, []);

    // API Functions
    const fetchDepartmentTypes = useCallback(async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-department-type/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setDepartmentTypes(data);
            } else {
                throw new Error('Failed to fetch department types');
            }
        } catch (error) {
            // console.error('Error fetching department types:', error);
            showAlert('Failed to fetch department types', 'danger');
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
    }, [API_BASE_URL, API_TOKEN, setCompanies]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchDepartmentTypes();
            fetchCompanies();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchDepartmentTypes, fetchCompanies]);

    const createDepartmentType = async (departmentTypeData) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-department-type/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(departmentTypeData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create department type');
        }

        return response.json();
    };

    const updateDepartmentType = async (id, departmentTypeData) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-department-type/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(departmentTypeData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update department type');
        }

        return response.json();
    };

    const deleteDepartmentType = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-department-type/${id}/delete/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete department type');
        }
    };

    const resetForm = () => {
        setFormData({
            company: '',
            department_type: '',
            description: ''
        });
        setFormErrors({});
        setSelectedDepartmentType(null);
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.company) {
            errors.company = 'Company is required';
        }

        if (!formData.department_type.trim()) {
            errors.department_type = 'Department type name is required';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // Modal Handlers
    const handleAddClick = () => {
        resetForm();
        setShowAddModal(true);
    };

    const handleEditClick = (departmentType) => {
        setSelectedDepartmentType(departmentType);
        setFormData({
            company: departmentType.company || '',
            department_type: departmentType.department_type || '',
            description: departmentType.description || ''
        });
        setFormErrors({});
        setShowEditModal(true);
    };

    const handleViewClick = (departmentType) => {
        setSelectedDepartmentType(departmentType);
        setShowViewModal(true);
    };

    const handleDeleteClick = (departmentType) => {
        setSelectedDepartmentType(departmentType);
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
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create department types', 'warning');
            return;
        }

        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await createDepartmentType(formData);
            setShowAddModal(false);
            resetForm();
            await fetchDepartmentTypes();
            showAlert('Department type created successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleEditSubmit = async () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update department types', 'warning');
            return;
        }

        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await updateDepartmentType(selectedDepartmentType.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchDepartmentTypes();
            showAlert('Department type updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete department types', 'warning');
            return;
        }

        setSubmitLoading(true);
        try {
            await deleteDepartmentType(selectedDepartmentType.id);
            setShowDeleteModal(false);
            await fetchDepartmentTypes();
            showAlert('Department type deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedDepartmentType(null);
        }
    };

    // Get unique values for filters
    const filterOptions = useMemo(() => {
        const companyNames = [...new Set(departmentTypes.map(type => type.company_name).filter(Boolean))];
        return { companyNames };
    }, [departmentTypes]);

    // Filter and search
    const filteredDepartmentTypes = useMemo(() => {
        return departmentTypes.filter(departmentType => {
            const matchesSearch = searchTerm === '' ||
                departmentType.department_type?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                departmentType.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                departmentType.description?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCompany = companyFilter === '' || departmentType.company_name === companyFilter;

            return matchesSearch && matchesCompany;
        });
    }, [departmentTypes, searchTerm, companyFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredDepartmentTypes.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentDepartmentTypes = filteredDepartmentTypes.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, companyFilter]);

    // Clear all filters
    const clearFilters = () => {
        setSearchTerm('');
        setCompanyFilter('');
        setCurrentPage(1);
    };

    // PERMISSIONS: Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Company Management" title="Department Type Management" />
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
                <PageTitle subName="Company Management" title="Department Type Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading department types...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="company-department-type" requiredAction="view">
            <>
                <PageTitle subName="Company Management" title="Department Type Management" />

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
                                    <CardTitle as={'h4'} className="mb-0">Department Type List</CardTitle>
                                    {uiPermissions.canCreate && (
                                        <Button variant="primary" size="sm" onClick={handleAddClick}>
                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                            Add Department Type
                                        </Button>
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
                                                placeholder="Search department types..."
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

                                {/* Filter Summary */}
                                {(searchTerm || companyFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredDepartmentTypes.length} of {departmentTypes.length} department types
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {companyFilter && <span className="ms-1">• Company: {companyFilter}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentDepartmentTypes.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:document-add-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Department Types Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredDepartmentTypes.length === 0 && departmentTypes.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "Get started by adding your first department type"
                                            }
                                        </p>
                                        {filteredDepartmentTypes.length === 0 && departmentTypes.length > 0 ? (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        ) : (
                                            <>
                                                {uiPermissions.canCreate && (
                                                    <Button variant="primary" onClick={handleAddClick}>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Add Department Type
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
                                                    <th>Department Type</th>
                                                    <th>Company</th>
                                                    <th>Description</th>
                                                    <th>Created Date</th>
                                                    <th style={{ width: '120px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentDepartmentTypes.map((departmentType, idx) => (
                                                    <tr key={departmentType.id}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="avatar-sm bg-info bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon icon="solar:document-add-broken" className="text-info fs-18" />
                                                                </div>
                                                                <span className="text-dark fw-medium fs-15">
                                                                    {departmentType.department_type}
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <span className="text-muted">
                                                                {departmentType.company_name || 'N/A'}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <span className="text-muted">
                                                                {departmentType.description ?
                                                                    (departmentType.description.length > 50 ?
                                                                        departmentType.description.substring(0, 50) + '...' :
                                                                        departmentType.description
                                                                    ) :
                                                                    'No description'
                                                                }
                                                            </span>
                                                        </td>
                                                        <td>
                                                            {departmentType.created_at
                                                                ? new Date(departmentType.created_at).toLocaleDateString('en-US', {
                                                                    day: '2-digit',
                                                                    month: 'short',
                                                                    year: 'numeric'
                                                                })
                                                                : 'N/A'
                                                            }
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-2">
                                                                <Button
                                                                    variant="light"
                                                                    size="sm"
                                                                    title="View Department Type"
                                                                    onClick={() => handleViewClick(departmentType)}
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" className="align-middle fs-18" />
                                                                </Button>
                                                                {uiPermissions.canUpdate && (
                                                                    <Button
                                                                        variant="soft-primary"
                                                                        size="sm"
                                                                        title="Edit Department Type"
                                                                        onClick={() => handleEditClick(departmentType)}
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" className="align-middle fs-18" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        title="Delete Department Type"
                                                                        onClick={() => handleDeleteClick(departmentType)}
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredDepartmentTypes.length)} of {filteredDepartmentTypes.length} department types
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

                {/* Add Department Type Modal */}
                <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Add New Department Type
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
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
                                <Form.Label>Department Type Name <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    name="department_type"
                                    value={formData.department_type}
                                    onChange={handleInputChange}
                                    placeholder="Enter department type name (e.g., Sales, Marketing, IT)"
                                    isInvalid={!!formErrors.department_type}
                                />
                                <Form.Control.Feedback type="invalid">
                                    {formErrors.department_type}
                                </Form.Control.Feedback>
                                <Form.Text className="text-muted">
                                    This will be used to categorize departments within your company
                                </Form.Text>
                            </Form.Group>

                            <Form.Group className="mb-3">
                                <Form.Label>Description</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    name="description"
                                    value={formData.description}
                                    onChange={handleInputChange}
                                    placeholder="Enter department type description (optional)"
                                />
                                <Form.Text className="text-muted">
                                    Provide additional details about this department type
                                </Form.Text>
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
                                    Create Department Type
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Edit Department Type Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Department Type
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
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
                                <Form.Label>Department Type Name <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    name="department_type"
                                    value={formData.department_type}
                                    onChange={handleInputChange}
                                    placeholder="Enter department type name (e.g., Sales, Marketing, IT)"
                                    isInvalid={!!formErrors.department_type}
                                />
                                <Form.Control.Feedback type="invalid">
                                    {formErrors.department_type}
                                </Form.Control.Feedback>
                                <Form.Text className="text-muted">
                                    This will be used to categorize departments within your company
                                </Form.Text>
                            </Form.Group>

                            <Form.Group className="mb-3">
                                <Form.Label>Description</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    name="description"
                                    value={formData.description}
                                    onChange={handleInputChange}
                                    placeholder="Enter department type description (optional)"
                                />
                                <Form.Text className="text-muted">
                                    Provide additional details about this department type
                                </Form.Text>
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
                                    Update Department Type
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* View Department Type Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Department Type Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedDepartmentType && (
                            <div>
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Department Type</label>
                                            <p className="text-muted mb-0">{selectedDepartmentType.department_type}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Company</label>
                                            <p className="text-muted mb-0">{selectedDepartmentType.company_name || 'Not provided'}</p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Created Date</label>
                                            <p className="text-muted mb-0">
                                                {selectedDepartmentType.created_at ?
                                                    new Date(selectedDepartmentType.created_at).toLocaleDateString('en-US', {
                                                        day: '2-digit',
                                                        month: 'long',
                                                        year: 'numeric'
                                                    }) :
                                                    'Not available'
                                                }
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Last Updated</label>
                                            <p className="text-muted mb-0">
                                                {selectedDepartmentType.updated_at ?
                                                    new Date(selectedDepartmentType.updated_at).toLocaleDateString('en-US', {
                                                        day: '2-digit',
                                                        month: 'long',
                                                        year: 'numeric'
                                                    }) :
                                                    'Not available'
                                                }
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                {selectedDepartmentType.description && (
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Description</label>
                                        <p className="text-muted mb-0">{selectedDepartmentType.description}</p>
                                    </div>
                                )}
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
                                    handleEditClick(selectedDepartmentType);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Department Type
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
                        {selectedDepartmentType && (
                            <div>
                                <p className="mb-3">Are you sure you want to delete this department type? This action cannot be undone and may affect existing departments using this type.</p>
                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="avatar-md bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:document-add-broken" className="text-danger fs-24" />
                                        </div>
                                        <div>
                                            <h6 className="mb-1">{selectedDepartmentType.department_type}</h6>
                                            <p className="text-muted mb-0">
                                                {selectedDepartmentType.company_name}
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
                                    Delete Department Type
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default CompanyDepartmentTypeManagementPage;