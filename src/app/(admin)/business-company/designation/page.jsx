'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge } from 'react-bootstrap';
import { useState, useEffect, useMemo } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';

const DesignationManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    const [designations, setDesignations] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [companyFilter, setCompanyFilter] = useState('');
    const [departmentFilter, setDepartmentFilter] = useState('');
    const [levelFilter, setLevelFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal states
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);

    // Form states
    const [selectedDesignation, setSelectedDesignation] = useState(null);
    const [formData, setFormData] = useState({
        company: '',
        department: '',
        title: '',
        description: '',
        designation_weight: 0,
        is_management: false,
        is_executive: false
    });
    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Filtered departments based on selected company
    const [filteredDepartments, setFilteredDepartments] = useState([]);

    // ✅ PERMISSIONS: Hook for designation permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('designation', ['view', 'create', 'update', 'delete']);

    // ✅ PERMISSIONS: UI permissions object
    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [permissions, isSuperUser]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            console.log('✅ User has view permission, loading designations...');
            fetchDesignations();
            fetchCompanies();
            fetchDepartments();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            console.log('❌ User does not have view permission, skipping data load');
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView]);

    // Filter departments when company changes
    useEffect(() => {
        if (formData.company) {
            const companyDepartments = departments.filter(dept => dept.company == formData.company);
            setFilteredDepartments(companyDepartments);
        } else {
            setFilteredDepartments([]);
        }
    }, [formData.company, departments]);

    // API Functions
    const fetchDesignations = async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-designation/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setDesignations(data);
            } else {
                throw new Error('Failed to fetch designations');
            }
        } catch (error) {
            console.error('Error fetching designations:', error);
            showAlert('Failed to fetch designations', 'danger');
        } finally {
            setLoading(false);
        }
    };

    const fetchCompanies = async () => {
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
            console.error('Error fetching companies:', error);
        }
    };

    const fetchDepartments = async () => {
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
            console.error('Error fetching departments:', error);
        }
    };

    const createDesignation = async (designationData) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-designation/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(designationData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create designation');
        }

        return response.json();
    };

    const updateDesignation = async (id, designationData) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-designation/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(designationData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update designation');
        }

        return response.json();
    };

    const deleteDesignation = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-designation/${id}/delete/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete designation');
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
            department: '',
            title: '',
            description: '',
            designation_weight: 0,
            is_management: false,
            is_executive: false
        });
        setFormErrors({});
        setSelectedDesignation(null);
        setFilteredDepartments([]);
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.company) {
            errors.company = 'Company is required';
        }

        if (!formData.title.trim()) {
            errors.title = 'Designation title is required';
        }

        if (formData.designation_weight < 0) {
            errors.designation_weight = 'Designation weight cannot be negative';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // Modal Handlers
    const handleAddClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create designations', 'warning');
            return;
        }
        resetForm();
        setShowAddModal(true);
    };

    const handleEditClick = (designation) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update designations', 'warning');
            return;
        }
        setSelectedDesignation(designation);
        setFormData({
            company: designation.company || '',
            department: designation.department || '',
            title: designation.title || '',
            description: designation.description || '',
            designation_weight: designation.designation_weight || 0,
            is_management: designation.is_management || false,
            is_executive: designation.is_executive || false
        });
        setFormErrors({});
        setShowEditModal(true);
    };

    const handleViewClick = (designation) => {
        setSelectedDesignation(designation);
        setShowViewModal(true);
    };

    const handleDeleteClick = (designation) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete designations', 'warning');
            return;
        }
        setSelectedDesignation(designation);
        setShowDeleteModal(true);
    };

    // Form Handlers
    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : (type === 'number' ? parseInt(value) || 0 : value)
        }));

        // Clear department when company changes
        if (name === 'company') {
            setFormData(prev => ({
                ...prev,
                department: ''
            }));
        }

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
            await createDesignation(formData);
            setShowAddModal(false);
            resetForm();
            await fetchDesignations();
            showAlert('Designation created successfully!', 'success');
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
            await updateDesignation(selectedDesignation.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchDesignations();
            showAlert('Designation updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        setSubmitLoading(true);
        try {
            await deleteDesignation(selectedDesignation.id);
            setShowDeleteModal(false);
            await fetchDesignations();
            showAlert('Designation deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedDesignation(null);
        }
    };

    // Get designation level based on flags
    const getDesignationLevel = (designation) => {
        if (designation.is_executive) return 'Executive';
        if (designation.is_management) return 'Management';
        return 'Staff';
    };

    // Get level badge class
    const getLevelBadgeClass = (designation) => {
        if (designation.is_executive) return 'bg-danger text-white';
        if (designation.is_management) return 'bg-warning text-dark';
        return 'bg-info text-white';
    };

    // Get unique values for filters
    const filterOptions = useMemo(() => {
        const companyNames = [...new Set(designations.map(des => des.company_name).filter(Boolean))];
        const departmentNames = [...new Set(designations.map(des => des.department_name).filter(Boolean))];
        const levels = ['Executive', 'Management', 'Staff'];
        return { companyNames, departmentNames, levels };
    }, [designations]);

    // Filter and search
    const filteredDesignations = useMemo(() => {
        return designations.filter(designation => {
            const matchesSearch = searchTerm === '' ||
                designation.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                designation.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                designation.department_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                designation.description?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCompany = companyFilter === '' || designation.company_name === companyFilter;
            const matchesDepartment = departmentFilter === '' || designation.department_name === departmentFilter;

            const level = getDesignationLevel(designation);
            const matchesLevel = levelFilter === '' || level === levelFilter;

            return matchesSearch && matchesCompany && matchesDepartment && matchesLevel;
        });
    }, [designations, searchTerm, companyFilter, departmentFilter, levelFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredDesignations.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentDesignations = filteredDesignations.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, companyFilter, departmentFilter, levelFilter]);

    // Clear all filters
    const clearFilters = () => {
        setSearchTerm('');
        setCompanyFilter('');
        setDepartmentFilter('');
        setLevelFilter('');
        setCurrentPage(1);
    };

    // PERMISSIONS: Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Company Management" title="Designation Management" />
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
                <PageTitle subName="Company Management" title="Designation Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading designations...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="designation" requiredAction="view">
            <>
                <PageTitle subName="Company Management" title="Designation Management" />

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
                                    <CardTitle as={'h4'} className="mb-0">Designation List</CardTitle>
                                    {uiPermissions.canCreate && (
                                        <Button variant="primary" size="sm" onClick={handleAddClick}>
                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                            Add Designation
                                        </Button>
                                    )}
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
                                                placeholder="Search designations..."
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
                                            {filterOptions.companyNames.map(company => (
                                                <option key={company} value={company}>{company}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={departmentFilter}
                                            onChange={(e) => setDepartmentFilter(e.target.value)}
                                        >
                                            <option value="">All Departments</option>
                                            {filterOptions.departmentNames.map(department => (
                                                <option key={department} value={department}>{department}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={levelFilter}
                                            onChange={(e) => setLevelFilter(e.target.value)}
                                        >
                                            <option value="">All Levels</option>
                                            {filterOptions.levels.map(level => (
                                                <option key={level} value={level}>{level}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={3}>
                                        <Button
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                            disabled={!searchTerm && !companyFilter && !departmentFilter && !levelFilter}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear Filters
                                        </Button>
                                    </Col>
                                </Row>

                                {/* Filter Summary */}
                                {(searchTerm || companyFilter || departmentFilter || levelFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredDesignations.length} of {designations.length} designations
                                            {searchTerm && <span className="ms-1">• Search: "{searchTerm}"</span>}
                                            {companyFilter && <span className="ms-1">• Company: {companyFilter}</span>}
                                            {departmentFilter && <span className="ms-1">• Department: {departmentFilter}</span>}
                                            {levelFilter && <span className="ms-1">• Level: {levelFilter}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentDesignations.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:user-id-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Designations Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredDesignations.length === 0 && designations.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "Get started by adding your first designation"
                                            }
                                        </p>
                                        {filteredDesignations.length === 0 && designations.length > 0 ? (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        ) : (
                                            <>
                                                {uiPermissions.canCreate && (
                                                    <Button variant="primary" onClick={handleAddClick}>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Add Designation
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
                                                    <th>Designation Title</th>
                                                    <th>Company</th>
                                                    <th>Department</th>
                                                    <th>Level</th>
                                                    <th>Weight</th>
                                                    <th>Description</th>
                                                    <th style={{ width: '120px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentDesignations.map((designation, idx) => (
                                                    <tr key={designation.id}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon icon="solar:user-id-broken" className="text-primary fs-18" />
                                                                </div>
                                                                <div>
                                                                    <span className="text-dark fw-medium fs-15">
                                                                        {designation.title}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <span className="text-muted">
                                                                {designation.company_name || 'N/A'}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <span className="text-muted">
                                                                {designation.department_name || 'Not assigned'}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <span className={`badge ${getLevelBadgeClass(designation)} fs-12 px-2 py-1`}>
                                                                {getDesignationLevel(designation)}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <Badge bg="secondary" className="fs-12">
                                                                {designation.designation_weight}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <span className="text-muted">
                                                                {designation.description ?
                                                                    (designation.description.length > 40 ?
                                                                        designation.description.substring(0, 40) + '...' :
                                                                        designation.description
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
                                                                    title="View Designation"
                                                                    onClick={() => handleViewClick(designation)}
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" className="align-middle fs-18" />
                                                                </Button>
                                                                {uiPermissions.canUpdate && (
                                                                    <Button
                                                                        variant="soft-primary"
                                                                        size="sm"
                                                                        title="Edit Designation"
                                                                        onClick={() => handleEditClick(designation)}
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" className="align-middle fs-18" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        title="Delete Designation"
                                                                        onClick={() => handleDeleteClick(designation)}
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredDesignations.length)} of {filteredDesignations.length} designations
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

                {/* Add Designation Modal */}
                <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Add New Designation
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        <Form>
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
                                        <Form.Label>Department</Form.Label>
                                        <Form.Select
                                            name="department"
                                            value={formData.department}
                                            onChange={handleInputChange}
                                            disabled={!formData.company}
                                        >
                                            <option value="">Select Department (Optional)</option>
                                            {filteredDepartments.map(department => (
                                                <option key={department.id} value={department.id}>
                                                    {department.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Text className="text-muted">
                                            {!formData.company ? 'Select a company first' : 'Optional - Can be company-wide designation'}
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={8}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Designation Title <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="title"
                                            value={formData.title}
                                            onChange={handleInputChange}
                                            placeholder="Enter designation title"
                                            isInvalid={!!formErrors.title}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.title}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Designation Weight</Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="designation_weight"
                                            value={formData.designation_weight}
                                            onChange={handleInputChange}
                                            placeholder="0"
                                            min="0"
                                            isInvalid={!!formErrors.designation_weight}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.designation_weight}
                                        </Form.Control.Feedback>
                                        <Form.Text className="text-muted">
                                            Higher number = Higher position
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
                                    placeholder="Enter designation description (optional)"
                                />
                            </Form.Group>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="is_management"
                                            checked={formData.is_management}
                                            onChange={handleInputChange}
                                            label="Management Position"
                                            className="mb-2"
                                        />
                                        <Form.Text className="text-muted d-block">
                                            Check if this is a management-level position
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="is_executive"
                                            checked={formData.is_executive}
                                            onChange={handleInputChange}
                                            label="Executive Position"
                                            className="mb-2"
                                        />
                                        <Form.Text className="text-muted d-block">
                                            Check if this is an executive-level position
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>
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
                                    Create Designation
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Edit Designation Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Designation
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        {/* Same form as Add modal */}
                        <Form>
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
                                        <Form.Label>Department</Form.Label>
                                        <Form.Select
                                            name="department"
                                            value={formData.department}
                                            onChange={handleInputChange}
                                            disabled={!formData.company}
                                        >
                                            <option value="">Select Department (Optional)</option>
                                            {filteredDepartments.map(department => (
                                                <option key={department.id} value={department.id}>
                                                    {department.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Text className="text-muted">
                                            {!formData.company ? 'Select a company first' : 'Optional - Can be company-wide designation'}
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={8}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Designation Title <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="title"
                                            value={formData.title}
                                            onChange={handleInputChange}
                                            placeholder="Enter designation title"
                                            isInvalid={!!formErrors.title}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.title}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Designation Weight</Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="designation_weight"
                                            value={formData.designation_weight}
                                            onChange={handleInputChange}
                                            placeholder="0"
                                            min="0"
                                            isInvalid={!!formErrors.designation_weight}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.designation_weight}
                                        </Form.Control.Feedback>
                                        <Form.Text className="text-muted">
                                            Higher number = Higher position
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
                                    placeholder="Enter designation description (optional)"
                                />
                            </Form.Group>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="is_management"
                                            checked={formData.is_management}
                                            onChange={handleInputChange}
                                            label="Management Position"
                                            className="mb-2"
                                        />
                                        <Form.Text className="text-muted d-block">
                                            Check if this is a management-level position
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="is_executive"
                                            checked={formData.is_executive}
                                            onChange={handleInputChange}
                                            label="Executive Position"
                                            className="mb-2"
                                        />
                                        <Form.Text className="text-muted d-block">
                                            Check if this is an executive-level position
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>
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
                                    Update Designation
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* View Designation Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Designation Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedDesignation && (
                            <div>
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Designation Title</label>
                                            <p className="text-muted mb-0">{selectedDesignation.title}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Company</label>
                                            <p className="text-muted mb-0">{selectedDesignation.company_name || 'Not provided'}</p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Department</label>
                                            <p className="text-muted mb-0">{selectedDesignation.department_name || 'Not assigned'}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Designation Weight</label>
                                            <p className="mb-0">
                                                <Badge bg="secondary" className="fs-12">
                                                    {selectedDesignation.designation_weight}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Level</label>
                                            <p className="mb-0">
                                                <span className={`badge ${getLevelBadgeClass(selectedDesignation)} fs-12 px-2 py-1`}>
                                                    {getDesignationLevel(selectedDesignation)}
                                                </span>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Position Type</label>
                                            <div className="d-flex gap-2">
                                                {selectedDesignation.is_management && (
                                                    <Badge bg="warning" className="fs-12">Management</Badge>
                                                )}
                                                {selectedDesignation.is_executive && (
                                                    <Badge bg="danger" className="fs-12">Executive</Badge>
                                                )}
                                                {!selectedDesignation.is_management && !selectedDesignation.is_executive && (
                                                    <Badge bg="info" className="fs-12">Staff</Badge>
                                                )}
                                            </div>
                                        </div>
                                    </Col>
                                </Row>

                                {selectedDesignation.description && (
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Description</label>
                                        <p className="text-muted mb-0">{selectedDesignation.description}</p>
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
                                    handleEditClick(selectedDesignation);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Designation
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
                        {selectedDesignation && (
                            <div>
                                <p className="mb-3">Are you sure you want to delete this designation? This action cannot be undone.</p>
                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="avatar-md bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:user-id-broken" className="text-danger fs-24" />
                                        </div>
                                        <div>
                                            <h6 className="mb-1">{selectedDesignation.title}</h6>
                                            <p className="text-muted mb-0">
                                                {selectedDesignation.company_name} • {getDesignationLevel(selectedDesignation)}
                                                {selectedDesignation.department_name && <> • {selectedDesignation.department_name}</>}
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
                                    Delete Designation
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default DesignationManagementPage;