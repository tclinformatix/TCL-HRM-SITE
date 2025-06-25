

'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';

const StoreManagementPage = () => {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000';
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // States
    const [stores, setStores] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [locations, setLocations] = useState([]);
    const [filteredLocations, setFilteredLocations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitLoading, setSubmitLoading] = useState(false);

    // Modal states
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [selectedStore, setSelectedStore] = useState(null);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteLoading, setDeleteLoading] = useState(false);

    // Form states
    const [formData, setFormData] = useState({
        name: '',
        company: '',
        location: '',
        is_active: true
    });
    const [formErrors, setFormErrors] = useState({});
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Filter states
    const [searchTerm, setSearchTerm] = useState('');
    const [companyFilter, setCompanyFilter] = useState('');
    const [locationFilter, setLocationFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Helper functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    const getStatusBadge = (isActive) => {
        return isActive ? 'success' : 'danger';
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        try {
            return new Date(dateString).toLocaleDateString('en-US', {
                day: '2-digit',
                month: 'short',
                year: 'numeric'
            });
        } catch {
            return 'Invalid Date';
        }
    };

    // API Functions
    const fetchCompanies = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                const companies = Array.isArray(data) ? data : (data.results || data.data || []);
                setCompanies(companies);
                return companies;
            }
            throw new Error('Failed to fetch companies');
        } catch (error) {
            console.error('Error fetching companies:', error);
            showAlert('Failed to load companies', 'danger');
            return [];
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchLocations = useCallback(async (companyId = null) => {
        try {
            let url = `${API_BASE_URL}/api/business_company/company-location/fetch-all/`;
            if (companyId) {
                url += `?company_id=${companyId}`;
            }

            const response = await fetch(url, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                const locations = Array.isArray(data) ? data : (data.results || data.data || []);
                if (companyId) {
                    setFilteredLocations(locations);
                } else {
                    setLocations(locations);
                }
                return locations;
            }
            throw new Error('Failed to fetch locations');
        } catch (error) {
            console.error('Error fetching locations:', error);
            showAlert('Failed to load locations', 'danger');
            return [];
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchStores = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_inventory/store/get-all-stores/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                const stores = Array.isArray(data) ? data : (data.stores || data.results || data.data || []);
                setStores(stores);
            } else {
                throw new Error('Failed to fetch stores');
            }
        } catch (error) {
            console.error('Error fetching stores:', error);
            showAlert('Failed to fetch stores', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchInitialData = useCallback(async () => {
        try {
            setLoading(true);
            await Promise.all([fetchCompanies(), fetchLocations(), fetchStores()]);
        } catch (error) {
            console.error('Error fetching initial data:', error);
            showAlert('Failed to load data', 'danger');
        } finally {
            setLoading(false);
        }
    }, [fetchCompanies, fetchLocations, fetchStores, showAlert]);

    // Effects
    useEffect(() => {
        fetchInitialData();
    }, [fetchInitialData]);

    // Update filtered locations when company changes
    useEffect(() => {
        if (formData.company) {
            fetchLocations(formData.company);
        } else {
            setFilteredLocations([]);
        }
    }, [formData.company, fetchLocations]);

    // Form Functions
    const resetForm = () => {
        setFormData({
            name: '',
            company: '',
            location: '',
            is_active: true
        });
        setFormErrors({});
        setSelectedStore(null);
        setFilteredLocations([]);
    };

    const validateForm = () => {
        const errors = {};
        if (!formData.name || formData.name.trim().length < 2) {
            errors.name = 'Store name must be at least 2 characters long';
        }
        if (!formData.company) errors.company = 'Company is required';
        if (!formData.location) errors.location = 'Location is required';
        
        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        let processedValue = value;
        
        if (type === 'checkbox') {
            processedValue = checked;
        }
        
        setFormData({
            ...formData,
            [name]: processedValue
        });

        // Clear location when company changes
        if (name === 'company') {
            setFormData(prev => ({ ...prev, [name]: processedValue, location: '' }));
        }

        if (formErrors[name]) {
            setFormErrors(prev => ({ ...prev, [name]: '' }));
        }
    };

    // CRUD Operations
    const handleCreate = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_inventory/store/create-store/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(formData),
            });

            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    setShowCreateModal(false);
                    resetForm();
                    await fetchStores();
                    showAlert('Store created successfully!', 'success');
                } else {
                    showAlert(data.error || 'Failed to create store', 'danger');
                }
            } else {
                const errorData = await response.json();
                if (errorData.errors) {
                    setFormErrors(errorData.errors);
                }
                showAlert(errorData.error || 'Failed to create store', 'danger');
            }
        } catch (error) {
            showAlert('Failed to create store', 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleEdit = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_inventory/store/${selectedStore.id}/update-store/`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(formData),
            });

            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    setShowEditModal(false);
                    resetForm();
                    await fetchStores();
                    showAlert('Store updated successfully!', 'success');
                } else {
                    showAlert(data.error || 'Failed to update store', 'danger');
                }
            } else {
                const errorData = await response.json();
                if (errorData.errors) {
                    setFormErrors(errorData.errors);
                }
                showAlert(errorData.error || 'Failed to update store', 'danger');
            }
        } catch (error) {
            showAlert('Failed to update store', 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!selectedStore) return;

        setDeleteLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_inventory/store/${selectedStore.id}/delete-store/`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    setShowDeleteModal(false);
                    await fetchStores();
                    showAlert('Store deleted successfully!', 'success');
                } else {
                    showAlert(data.error || 'Failed to delete store', 'danger');
                }
            } else {
                const errorData = await response.json();
                showAlert(errorData.error || 'Failed to delete store', 'danger');
            }
        } catch (error) {
            showAlert('Failed to delete store', 'danger');
        } finally {
            setDeleteLoading(false);
            setSelectedStore(null);
        }
    };

    // Modal Handlers
    const handleCreateClick = () => {
        resetForm();
        setShowCreateModal(true);
    };

    const handleEditClick = (store) => {
        setSelectedStore(store);
        setFormData({
            name: store.name || '',
            company: store.company || '',
            location: store.location || '',
            is_active: store.is_active !== undefined ? store.is_active : true
        });
        setShowEditModal(true);
    };

    const handleViewClick = (store) => {
        setSelectedStore(store);
        setShowViewModal(true);
    };

    const handleDeleteClick = (store) => {
        setSelectedStore(store);
        setShowDeleteModal(true);
    };

    // Helper functions for display
    const getCompanyName = (companyId) => {
        const company = companies.find(comp => comp.id === companyId);
        return company ? company.name : companyId;
    };

    const getLocationName = (locationId) => {
        const location = locations.find(loc => loc.id === locationId);
        return location ? location.name : locationId;
    };

    // Filtering
    const filteredStores = useMemo(() => {
        return stores.filter(store => {
            const matchesSearch = searchTerm === '' ||
                (store.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                getCompanyName(store.company).toLowerCase().includes(searchTerm.toLowerCase()) ||
                getLocationName(store.location).toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCompany = companyFilter === '' || store.company === parseInt(companyFilter);
            const matchesLocation = locationFilter === '' || store.location === parseInt(locationFilter);
            const matchesStatus = statusFilter === '' || 
                (statusFilter === 'active' && store.is_active) ||
                (statusFilter === 'inactive' && !store.is_active);

            return matchesSearch && matchesCompany && matchesLocation && matchesStatus;
        });
    }, [stores, searchTerm, companyFilter, locationFilter, statusFilter, companies, locations]);

    // Pagination
    const totalPages = Math.ceil(filteredStores.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentStores = filteredStores.slice(startIndex, endIndex);

    if (loading) {
        return (
            <>
                <PageTitle subName="Inventory Management" title="Store Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading store data...</span>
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
            <PageTitle subName="Inventory Management" title="Store Management" />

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
                                <CardTitle as={'h4'} className="mb-0">Store Management</CardTitle>
                                <div className="d-flex gap-2 align-items-center">
                                    <Button variant="primary" size="sm" onClick={handleCreateClick}>
                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                        Create Store
                                    </Button>
                                    <Badge bg="info" className="fs-12">
                                        Total: {stores.length}
                                    </Badge>
                                </div>
                            </div>

                            {/* Filters */}
                            <Row className="g-3">
                                <Col md={3}>
                                    <InputGroup>
                                        <InputGroup.Text>
                                            <IconifyIcon icon="solar:magnifer-broken" />
                                        </InputGroup.Text>
                                        <Form.Control
                                            type="text"
                                            placeholder="Search stores..."
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                        />
                                    </InputGroup>
                                </Col>
                                <Col md={2}>
                                    <Form.Select value={companyFilter} onChange={(e) => setCompanyFilter(e.target.value)}>
                                        <option value="">All Companies</option>
                                        {companies.map(company => (
                                            <option key={company.id} value={company.id}>{company.name}</option>
                                        ))}
                                    </Form.Select>
                                </Col>
                                <Col md={2}>
                                    <Form.Select value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)}>
                                        <option value="">All Locations</option>
                                        {locations.map(location => (
                                            <option key={location.id} value={location.id}>{location.name}</option>
                                        ))}
                                    </Form.Select>
                                </Col>
                                <Col md={2}>
                                    <Form.Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                                        <option value="">All Status</option>
                                        <option value="active">Active</option>
                                        <option value="inactive">Inactive</option>
                                    </Form.Select>
                                </Col>
                                <Col md={1}>
                                    <Button
                                        variant="outline-secondary"
                                        className="w-100"
                                        onClick={() => {
                                            setSearchTerm('');
                                            setCompanyFilter('');
                                            setLocationFilter('');
                                            setStatusFilter('');
                                        }}
                                    >
                                        Clear
                                    </Button>
                                </Col>
                            </Row>
                        </CardHeader>

                        <CardBody className="p-0">
                            {currentStores.length === 0 ? (
                                <div className="text-center py-5">
                                    <IconifyIcon icon="solar:shop-broken" className="fs-48 text-muted mb-3" />
                                    <h5 className="text-muted">No Stores Found</h5>
                                    <p className="text-muted mb-3">Get started by creating your first store</p>
                                    <Button variant="primary" onClick={handleCreateClick}>
                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                        Add Store
                                    </Button>
                                </div>
                            ) : (
                                <div className="table-responsive">
                                    <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                        <thead className="bg-light-subtle">
                                            <tr>
                                                <th style={{ width: '50px' }}>#</th>
                                                <th>Store Name</th>
                                                <th>Company</th>
                                                <th>Location</th>
                                                <th>Status</th>
                                                <th>Created Date</th>
                                                <th style={{ width: '120px' }}>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {currentStores.map((store, idx) => (
                                                <tr key={store.id || idx}>
                                                    <td>{startIndex + idx + 1}</td>
                                                    <td>
                                                        <div className="d-flex align-items-center gap-2">
                                                            <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                <IconifyIcon icon="solar:shop-broken" className="text-primary fs-18" />
                                                            </div>
                                                            <div>
                                                                <span className="text-dark fw-medium fs-15">
                                                                    {store.name}
                                                                </span>
                                                                <div className="small text-muted">
                                                                    Store ID: {store.id}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <Badge bg="info" className="fs-12">
                                                            {getCompanyName(store.company)}
                                                        </Badge>
                                                    </td>
                                                    <td>
                                                        <Badge bg="secondary" className="fs-12">
                                                            {getLocationName(store.location)}
                                                        </Badge>
                                                    </td>
                                                    <td>
                                                        <Badge bg={getStatusBadge(store.is_active)} className="fs-12">
                                                            {store.is_active ? 'Active' : 'Inactive'}
                                                        </Badge>
                                                    </td>
                                                    <td>{formatDate(store.created_at)}</td>
                                                    <td>
                                                        <div className="d-flex gap-1">
                                                            <Button
                                                                variant="light"
                                                                size="sm"
                                                                title="View"
                                                                onClick={() => handleViewClick(store)}
                                                            >
                                                                <IconifyIcon icon="solar:eye-broken" className="fs-16" />
                                                            </Button>
                                                            <Button
                                                                variant="soft-primary"
                                                                size="sm"
                                                                title="Edit"
                                                                onClick={() => handleEditClick(store)}
                                                                disabled={!store.is_active}
                                                            >
                                                                <IconifyIcon icon="solar:pen-2-broken" className="fs-16" />
                                                            </Button>
                                                            <Button
                                                                variant="soft-danger"
                                                                size="sm"
                                                                title="Delete"
                                                                onClick={() => handleDeleteClick(store)}
                                                                disabled={!store.is_active}
                                                            >
                                                                <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-16" />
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
                                        Showing {startIndex + 1} to {Math.min(endIndex, filteredStores.length)} of {filteredStores.length} stores
                                    </div>
                                    <nav>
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
                                                let pageNum = i + 1;
                                                if (totalPages > 5) {
                                                    if (currentPage <= 3) pageNum = i + 1;
                                                    else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                                                    else pageNum = currentPage - 2 + i;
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

            {/* Create Modal */}
            <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} size="lg" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                        Create New Store
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form>
                        <Row>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Store Name <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleInputChange}
                                        placeholder="Enter store name"
                                        isInvalid={!!formErrors.name}
                                    />
                                    <Form.Control.Feedback type="invalid">{formErrors.name}</Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>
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
                                    <Form.Control.Feedback type="invalid">{formErrors.company}</Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Location <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="location"
                                        value={formData.location}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.location}
                                        disabled={!formData.company}
                                    >
                                        <option value="">Select Location</option>
                                        {filteredLocations.map(location => (
                                            <option key={location.id} value={location.id}>
                                                {location.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">{formErrors.location}</Form.Control.Feedback>
                                    {!formData.company && (
                                        <Form.Text className="text-muted">Please select a company first</Form.Text>
                                    )}
                                </Form.Group>
                            </Col>
                        </Row>
                        <Row>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Check
                                        type="checkbox"
                                        name="is_active"
                                        checked={formData.is_active}
                                        onChange={handleInputChange}
                                        label="Active Store"
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                    </Form>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowCreateModal(false)}>Cancel</Button>
                    <Button variant="primary" onClick={handleCreate} disabled={submitLoading}>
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
                                Create Store
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Edit Modal */}
            <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                        Edit Store
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form>
                        <Row>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Store Name <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleInputChange}
                                        placeholder="Enter store name"
                                        isInvalid={!!formErrors.name}
                                    />
                                    <Form.Control.Feedback type="invalid">{formErrors.name}</Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>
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
                                    <Form.Control.Feedback type="invalid">{formErrors.company}</Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Location <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="location"
                                        value={formData.location}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.location}
                                        disabled={!formData.company}
                                    >
                                        <option value="">Select Location</option>
                                        {filteredLocations.map(location => (
                                            <option key={location.id} value={location.id}>
                                                {location.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">{formErrors.location}</Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>
                        <Row>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Check
                                        type="checkbox"
                                        name="is_active"
                                        checked={formData.is_active}
                                        onChange={handleInputChange}
                                        label="Active Store"
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                    </Form>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowEditModal(false)}>Cancel</Button>
                    <Button variant="primary" onClick={handleEdit} disabled={submitLoading}>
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
                                Update Store
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* View Modal */}
            <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:eye-broken" className="me-2" />
                        Store Details
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedStore && (
                        <div>
                            <div className="text-center mb-4">
                                <div className="avatar-xl bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3">
                                    <IconifyIcon icon="solar:shop-broken" className="text-primary fs-48" />
                                </div>
                                <h4 className="mb-1">{selectedStore.name}</h4>
                                <p className="text-muted mb-0">Store Information</p>
                            </div>

                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Store ID</label>
                                        <p className="text-muted mb-0">{selectedStore.id}</p>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Status</label>
                                        <p className="mb-0">
                                            <Badge bg={getStatusBadge(selectedStore.is_active)}>
                                                {selectedStore.is_active ? 'Active' : 'Inactive'}
                                            </Badge>
                                        </p>
                                    </div>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Company</label>
                                        <p className="text-muted mb-0">{getCompanyName(selectedStore.company)}</p>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Location</label>
                                        <p className="text-muted mb-0">{getLocationName(selectedStore.location)}</p>
                                    </div>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={12}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Created Date</label>
                                        <p className="text-muted mb-0">{formatDate(selectedStore.created_at)}</p>
                                    </div>
                                </Col>
                            </Row>
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowViewModal(false)}>Close</Button>
                    <Button
                        variant="primary"
                        onClick={() => {
                            setShowViewModal(false);
                            handleEditClick(selectedStore);
                        }}
                        disabled={!selectedStore?.is_active}
                    >
                        <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                        Edit Store
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Delete Modal */}
            <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} size="md" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:trash-bin-trash-broken" className="me-2 text-danger" />
                        Delete Store
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedStore && (
                        <div className="text-center">
                            <div className="avatar-xl bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3">
                                <IconifyIcon icon="solar:trash-bin-trash-broken" className="text-danger fs-48" />
                            </div>
                            <h5 className="mb-3">Are you sure you want to delete this store?</h5>
                            <div className="bg-light rounded p-3 mb-3">
                                <div className="row">
                                    <div className="col-12 mb-2">
                                        <strong>Store:</strong> {selectedStore.name}
                                    </div>
                                    <div className="col-6 mb-2">
                                        <strong>Company:</strong> {getCompanyName(selectedStore.company)}
                                    </div>
                                    <div className="col-6 mb-2">
                                        <strong>Location:</strong> {getLocationName(selectedStore.location)}
                                    </div>
                                    <div className="col-12">
                                        <strong>Status:</strong> 
                                        <Badge bg={getStatusBadge(selectedStore.is_active)} className="ms-1">
                                            {selectedStore.is_active ? 'Active' : 'Inactive'}
                                        </Badge>
                                    </div>
                                </div>
                            </div>
                            <p className="text-muted mb-0">
                                <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                This will deactivate the store. The store will be hidden from regular listings.
                            </p>
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button 
                        variant="secondary" 
                        onClick={() => setShowDeleteModal(false)}
                        disabled={deleteLoading}
                    >
                        Cancel
                    </Button>
                    <Button 
                        variant="danger" 
                        onClick={handleDelete} 
                        disabled={deleteLoading}
                    >
                        {deleteLoading ? (
                            <>
                                <div className="spinner-border spinner-border-sm me-2" role="status">
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                Deleting...
                            </>
                        ) : (
                            <>
                                <IconifyIcon icon="solar:trash-bin-trash-broken" className="me-1" />
                                Delete Store
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>
        </>
    );
};

export default StoreManagementPage;