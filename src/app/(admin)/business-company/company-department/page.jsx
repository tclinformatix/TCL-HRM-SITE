'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge } from 'react-bootstrap';
import { useState, useEffect, useMemo } from 'react';

const CompanyDepartmentManagementPage = () => {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000';
    const API_TOKEN = localStorage.getItem('access_token') || '';

    const [departments, setDepartments] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [locations, setLocations] = useState([]);
    const [departmentTypes, setDepartmentTypes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [companyFilter, setCompanyFilter] = useState('');
    const [locationFilter, setLocationFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal states
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);

    // Form states
    const [selectedDepartment, setSelectedDepartment] = useState(null);
    const [formData, setFormData] = useState({
        company: '',
        location: '',
        name: '',
        description: '',
        parent_department: '',
        department_type: [],
        department_id_prefix: '0'
    });
    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Filtered locations based on selected company
    const [filteredLocations, setFilteredLocations] = useState([]);

    // Filtered department types based on selected company
    const [filteredDepartmentTypes, setFilteredDepartmentTypes] = useState([]);

    useEffect(() => {
        fetchDepartments();
        fetchCompanies();
        fetchLocations();
        fetchDepartmentTypes();
    }, []);

    // Filter locations when company changes
    useEffect(() => {
        if (formData.company) {
            const companyLocations = locations.filter(loc => loc.company == formData.company);
            setFilteredLocations(companyLocations);
        } else {
            setFilteredLocations([]);
        }
    }, [formData.company, locations]);

    // Filter department types when company changes
    useEffect(() => {
        if (formData.company) {
            const companyDepartmentTypes = departmentTypes.filter(type => type.company == formData.company);
            setFilteredDepartmentTypes(companyDepartmentTypes);
        } else {
            setFilteredDepartmentTypes(departmentTypes);
        }
    }, [formData.company, departmentTypes]);

    // API Functions
    const fetchDepartments = async () => {
        try {
            setLoading(true);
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
            } else {
                throw new Error('Failed to fetch departments');
            }
        } catch (error) {
            console.error('Error fetching departments:', error);
            showAlert('Failed to fetch departments', 'danger');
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

    const fetchLocations = async () => {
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
            console.error('Error fetching locations:', error);
        }
    };

    const fetchDepartmentTypes = async () => {
        try {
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
            }
        } catch (error) {
            console.error('Error fetching department types:', error);
        }
    };

    const createDepartment = async (departmentData) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-department/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(departmentData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create department');
        }

        return response.json();
    };

    const updateDepartment = async (id, departmentData) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-department/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(departmentData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update department');
        }

        return response.json();
    };

    const deleteDepartment = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-department/${id}/delete/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete department');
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
            location: '',
            name: '',
            description: '',
            parent_department: '',
            department_type: [],
            department_id_prefix: '0'
        });
        setFormErrors({});
        setSelectedDepartment(null);
        setFilteredLocations([]);
        setFilteredDepartmentTypes([]);
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.company) {
            errors.company = 'Company is required';
        }

        if (!formData.name.trim()) {
            errors.name = 'Department name is required';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // Modal Handlers
    const handleAddClick = () => {
        resetForm();
        setShowAddModal(true);
    };

    const handleEditClick = (department) => {
        setSelectedDepartment(department);
        setFormData({
            company: department.company || '',
            location: department.location || '',
            name: department.name || '',
            description: department.description || '',
            parent_department: department.parent_department || '',
            department_type: department.department_type || [],
            department_id_prefix: department.department_id_prefix || '0'
        });
        setFormErrors({});
        setShowEditModal(true);
    };

    const handleViewClick = (department) => {
        setSelectedDepartment(department);
        setShowViewModal(true);
    };

    const handleDeleteClick = (department) => {
        setSelectedDepartment(department);
        setShowDeleteModal(true);
    };

    // Form Handlers
    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));

        // Clear location and department types when company changes
        if (name === 'company') {
            setFormData(prev => ({
                ...prev,
                location: '',
                department_type: []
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

    const handleDepartmentTypeChange = (e) => {
        const typeId = parseInt(e.target.value);
        const isChecked = e.target.checked;

        setFormData(prev => ({
            ...prev,
            department_type: isChecked
                ? [...prev.department_type, typeId]
                : prev.department_type.filter(id => id !== typeId)
        }));
    };

    const handleAddSubmit = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await createDepartment(formData);
            setShowAddModal(false);
            resetForm();
            await fetchDepartments();
            showAlert('Department created successfully!', 'success');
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
            await updateDepartment(selectedDepartment.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchDepartments();
            showAlert('Department updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        setSubmitLoading(true);
        try {
            await deleteDepartment(selectedDepartment.id);
            setShowDeleteModal(false);
            await fetchDepartments();
            showAlert('Department deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedDepartment(null);
        }
    };

    // Get unique values for filters
    const filterOptions = useMemo(() => {
        const companyNames = [...new Set(departments.map(dept => dept.company_name).filter(Boolean))];
        const locationNames = [...new Set(departments.map(dept => dept.location_name).filter(Boolean))];
        return { companyNames, locationNames };
    }, [departments]);

    // Filter and search
    const filteredDepartments = useMemo(() => {
        return departments.filter(department => {
            const matchesSearch = searchTerm === '' ||
                department.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                department.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                department.location_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                department.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                department.parent_department_name?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCompany = companyFilter === '' || department.company_name === companyFilter;
            const matchesLocation = locationFilter === '' || department.location_name === locationFilter;

            return matchesSearch && matchesCompany && matchesLocation;
        });
    }, [departments, searchTerm, companyFilter, locationFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredDepartments.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentDepartments = filteredDepartments.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, companyFilter, locationFilter]);

    // Clear all filters
    const clearFilters = () => {
        setSearchTerm('');
        setCompanyFilter('');
        setLocationFilter('');
        setCurrentPage(1);
    };

    // Get departments for parent department selection (excluding current department when editing)
    const getParentDepartmentOptions = () => {
        return departments.filter(dept =>
            dept.company == formData.company &&
            dept.id !== (selectedDepartment ? selectedDepartment.id : null)
        );
    };

    if (loading) {
        return (
            <>
                <PageTitle subName="Company Management" title="Company Department Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading departments...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <>
            <PageTitle subName="Company Management" title="Company Department Management" />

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
                                <CardTitle as={'h4'} className="mb-0">Company Department List</CardTitle>
                                <Button variant="primary" size="sm" onClick={handleAddClick}>
                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                    Add Department
                                </Button>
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
                                            placeholder="Search departments..."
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
                                        value={locationFilter}
                                        onChange={(e) => setLocationFilter(e.target.value)}
                                    >
                                        <option value="">All Locations</option>
                                        {filterOptions.locationNames.map(location => (
                                            <option key={location} value={location}>{location}</option>
                                        ))}
                                    </Form.Select>
                                </Col>
                                <Col md={2}>
                                    <Button
                                        variant="outline-secondary"
                                        className="w-100"
                                        onClick={clearFilters}
                                        disabled={!searchTerm && !companyFilter && !locationFilter}
                                    >
                                        <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                        Clear
                                    </Button>
                                </Col>
                            </Row>

                            {/* Filter Summary */}
                            {(searchTerm || companyFilter || locationFilter) && (
                                <div className="mt-3">
                                    <small className="text-muted">
                                        Showing {filteredDepartments.length} of {departments.length} departments
                                        {searchTerm && <span className="ms-1">• Search: "{searchTerm}"</span>}
                                        {companyFilter && <span className="ms-1">• Company: {companyFilter}</span>}
                                        {locationFilter && <span className="ms-1">• Location: {locationFilter}</span>}
                                    </small>
                                </div>
                            )}
                        </CardHeader>

                        <CardBody className="p-0">
                            {currentDepartments.length === 0 ? (
                                <div className="text-center py-5">
                                    <IconifyIcon icon="solar:buildings-3-broken" className="fs-48 text-muted mb-3" />
                                    <h5 className="text-muted">No Departments Found</h5>
                                    <p className="text-muted mb-3">
                                        {filteredDepartments.length === 0 && departments.length > 0
                                            ? "Try adjusting your search or filter criteria"
                                            : "Get started by adding your first company department"
                                        }
                                    </p>
                                    {filteredDepartments.length === 0 && departments.length > 0 ? (
                                        <Button variant="outline-primary" onClick={clearFilters}>
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear Filters
                                        </Button>
                                    ) : (
                                        <Button variant="primary" onClick={handleAddClick}>
                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                            Add Department
                                        </Button>
                                    )}
                                </div>
                            ) : (
                                <div className="table-responsive">
                                    <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                        <thead className="bg-light-subtle">
                                            <tr>
                                                <th style={{ width: '50px' }}>#</th>
                                                <th>Department Name</th>
                                                <th>Company</th>
                                                <th>Location</th>
                                                <th>Parent Department</th>
                                                <th>ID Prefix</th>
                                                <th>Types</th>
                                                <th style={{ width: '120px' }}>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {currentDepartments.map((department, idx) => (
                                                <tr key={department.id}>
                                                    <td>{startIndex + idx + 1}</td>
                                                    <td>
                                                        <div className="d-flex align-items-center gap-2">
                                                            <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                <IconifyIcon icon="solar:buildings-3-broken" className="text-primary fs-18" />
                                                            </div>
                                                            <div>
                                                                <span className="text-dark fw-medium fs-15">
                                                                    {department.name}
                                                                </span>
                                                                {department.description && (
                                                                    <p className="text-muted mb-0 fs-12">
                                                                        {department.description.length > 30 ?
                                                                            department.description.substring(0, 30) + '...' :
                                                                            department.description
                                                                        }
                                                                    </p>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <span className="text-muted">
                                                            {department.company_name || 'N/A'}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        <span className="text-muted">
                                                            {department.location_name || 'Not assigned'}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        <span className="text-muted">
                                                            {department.parent_department_name || 'None'}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        <Badge bg="secondary" className="fs-12">
                                                            {department.department_id_prefix}
                                                        </Badge>
                                                    </td>
                                                    <td>
                                                        {department.department_type_names && department.department_type_names.length > 0 ? (
                                                            <div className="d-flex flex-wrap gap-1">
                                                                {department.department_type_names.slice(0, 2).map((type, idx) => (
                                                                    <Badge key={idx} bg="info" className="fs-12">
                                                                        {type}
                                                                    </Badge>
                                                                ))}
                                                                {department.department_type_names.length > 2 && (
                                                                    <Badge bg="secondary" className="fs-12">
                                                                        +{department.department_type_names.length - 2}
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <span className="text-muted">No types</span>
                                                        )}
                                                    </td>
                                                    <td>
                                                        <div className="d-flex gap-2">
                                                            <Button
                                                                variant="light"
                                                                size="sm"
                                                                title="View Department"
                                                                onClick={() => handleViewClick(department)}
                                                            >
                                                                <IconifyIcon icon="solar:eye-broken" className="align-middle fs-18" />
                                                            </Button>
                                                            <Button
                                                                variant="soft-primary"
                                                                size="sm"
                                                                title="Edit Department"
                                                                onClick={() => handleEditClick(department)}
                                                            >
                                                                <IconifyIcon icon="solar:pen-2-broken" className="align-middle fs-18" />
                                                            </Button>
                                                            <Button
                                                                variant="soft-danger"
                                                                size="sm"
                                                                title="Delete Department"
                                                                onClick={() => handleDeleteClick(department)}
                                                            >
                                                                <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="align-middle fs-18" />
                                                            </Button>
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
                                        Showing {startIndex + 1} to {Math.min(endIndex, filteredDepartments.length)} of {filteredDepartments.length} departments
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

            {/* Add Department Modal */}
            <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="lg" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                        Add New Department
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
                                    <Form.Label>Location</Form.Label>
                                    <Form.Select
                                        name="location"
                                        value={formData.location}
                                        onChange={handleInputChange}
                                        disabled={!formData.company}
                                    >
                                        <option value="">Select Location (Optional)</option>
                                        {filteredLocations.map(location => (
                                            <option key={location.id} value={location.id}>
                                                {location.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Text className="text-muted">
                                        {!formData.company ? 'Select a company first' : 'Optional - Department can span multiple locations'}
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Department Name <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleInputChange}
                                        placeholder="Enter department name"
                                        isInvalid={!!formErrors.name}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.name}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Department ID Prefix</Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="department_id_prefix"
                                        value={formData.department_id_prefix}
                                        onChange={handleInputChange}
                                        placeholder="Enter department ID prefix"
                                    />
                                    <Form.Text className="text-muted">
                                        Used for generating employee IDs
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Form.Group className="mb-3">
                            <Form.Label>Parent Department</Form.Label>
                            <Form.Select
                                name="parent_department"
                                value={formData.parent_department}
                                onChange={handleInputChange}
                                disabled={!formData.company}
                            >
                                <option value="">Select Parent Department (Optional)</option>
                                {getParentDepartmentOptions().map(dept => (
                                    <option key={dept.id} value={dept.id}>
                                        {dept.name}
                                    </option>
                                ))}
                            </Form.Select>
                            <Form.Text className="text-muted">
                                {!formData.company ? 'Select a company first' : 'Optional - Creates department hierarchy'}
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
                                placeholder="Enter department description (optional)"
                            />
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Department Types</Form.Label>
                            {filteredDepartmentTypes.length > 0 ? (
                                <div className="row">
                                    {filteredDepartmentTypes.map(type => (
                                        <div key={type.id} className="col-md-6 col-lg-4 mb-2">
                                            <Form.Check
                                                type="checkbox"
                                                id={`dept-type-${type.id}`}
                                                value={type.id}
                                                checked={formData.department_type.includes(type.id)}
                                                onChange={handleDepartmentTypeChange}
                                                label={type.department_type}
                                            />
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="alert alert-info">
                                    {!formData.company
                                        ? 'Select a company first to see available department types'
                                        : 'No department types available for this company. Please create department types first.'
                                    }
                                </div>
                            )}
                            <Form.Text className="text-muted">
                                Select one or more types that describe this department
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
                                Create Department
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Edit Department Modal */}
            <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                        Edit Department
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
                                    <Form.Label>Location</Form.Label>
                                    <Form.Select
                                        name="location"
                                        value={formData.location}
                                        onChange={handleInputChange}
                                        disabled={!formData.company}
                                    >
                                        <option value="">Select Location (Optional)</option>
                                        {filteredLocations.map(location => (
                                            <option key={location.id} value={location.id}>
                                                {location.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Text className="text-muted">
                                        {!formData.company ? 'Select a company first' : 'Optional - Department can span multiple locations'}
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Department Name <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleInputChange}
                                        placeholder="Enter department name"
                                        isInvalid={!!formErrors.name}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.name}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Department ID Prefix</Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="department_id_prefix"
                                        value={formData.department_id_prefix}
                                        onChange={handleInputChange}
                                        placeholder="Enter department ID prefix"
                                    />
                                    <Form.Text className="text-muted">
                                        Used for generating employee IDs
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Form.Group className="mb-3">
                            <Form.Label>Parent Department</Form.Label>
                            <Form.Select
                                name="parent_department"
                                value={formData.parent_department}
                                onChange={handleInputChange}
                                disabled={!formData.company}
                            >
                                <option value="">Select Parent Department (Optional)</option>
                                {getParentDepartmentOptions().map(dept => (
                                    <option key={dept.id} value={dept.id}>
                                        {dept.name}
                                    </option>
                                ))}
                            </Form.Select>
                            <Form.Text className="text-muted">
                                {!formData.company ? 'Select a company first' : 'Optional - Creates department hierarchy'}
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
                                placeholder="Enter department description (optional)"
                            />
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Department Types</Form.Label>
                            {filteredDepartmentTypes.length > 0 ? (
                                <div className="row">
                                    {filteredDepartmentTypes.map(type => (
                                        <div key={type.id} className="col-md-6 col-lg-4 mb-2">
                                            <Form.Check
                                                type="checkbox"
                                                id={`dept-type-edit-${type.id}`}
                                                value={type.id}
                                                checked={formData.department_type.includes(type.id)}
                                                onChange={handleDepartmentTypeChange}
                                                label={type.department_type}
                                            />
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="alert alert-info">
                                    {!formData.company
                                        ? 'Select a company first to see available department types'
                                        : 'No department types available for this company. Please create department types first.'
                                    }
                                </div>
                            )}
                            <Form.Text className="text-muted">
                                Select one or more types that describe this department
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
                                Update Department
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* View Department Modal */}
            <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:eye-broken" className="me-2" />
                        Department Details
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedDepartment && (
                        <div>
                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Department Name</label>
                                        <p className="text-muted mb-0">{selectedDepartment.name}</p>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Company</label>
                                        <p className="text-muted mb-0">{selectedDepartment.company_name || 'Not provided'}</p>
                                    </div>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Location</label>
                                        <p className="text-muted mb-0">{selectedDepartment.location_name || 'Not assigned'}</p>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">ID Prefix</label>
                                        <p className="mb-0">
                                            <Badge bg="secondary" className="fs-12">
                                                {selectedDepartment.department_id_prefix}
                                            </Badge>
                                        </p>
                                    </div>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Parent Department</label>
                                        <p className="text-muted mb-0">{selectedDepartment.parent_department_name || 'None'}</p>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Department Types</label>
                                        {selectedDepartment.department_type_names && selectedDepartment.department_type_names.length > 0 ? (
                                            <div className="d-flex flex-wrap gap-1">
                                                {selectedDepartment.department_type_names.map((type, idx) => (
                                                    <Badge key={idx} bg="info" className="fs-12">
                                                        {type}
                                                    </Badge>
                                                ))}
                                            </div>
                                        ) : (
                                            <p className="text-muted mb-0">No types assigned</p>
                                        )}
                                    </div>
                                </Col>
                            </Row>

                            {selectedDepartment.description && (
                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Description</label>
                                    <p className="text-muted mb-0">{selectedDepartment.description}</p>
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
                            handleEditClick(selectedDepartment);
                        }}
                    >
                        <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                        Edit Department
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
                    {selectedDepartment && (
                        <div>
                            <p className="mb-3">Are you sure you want to delete this department? This action cannot be undone.</p>
                            <div className="bg-light p-3 rounded">
                                <div className="d-flex align-items-center gap-3">
                                    <div className="avatar-md bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                        <IconifyIcon icon="solar:buildings-3-broken" className="text-danger fs-24" />
                                    </div>
                                    <div>
                                        <h6 className="mb-1">{selectedDepartment.name}</h6>
                                        <p className="text-muted mb-0">
                                            {selectedDepartment.company_name} • {selectedDepartment.location_name || 'No location'}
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
                                Delete Department
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>
        </>
    );
};

export default CompanyDepartmentManagementPage;