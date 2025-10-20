'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import { secureTokenManager } from '@/utils/secureTokenManager';

const CompanyLocationManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    const [locations, setLocations] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [companyFilter, setCompanyFilter] = useState('');
    const [typeFilter, setTypeFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(5);

    // Modal states
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);

    const [employeeCounts, setEmployeeCounts] = useState({});


    // Form states
    const [selectedLocation, setSelectedLocation] = useState(null);
    const [formData, setFormData] = useState({
        company: '',
        name: '',
        location_type: 'HQ',
        location_id_prefix: '0',
        address_line1: '',
        address_line2: '',
        city: '',
        state_province: '',
        postal_code: '',
        country: '',
        country_code: '+880', // Default to Bangladesh
        phone: '',
        email: '',
        opening_date: '',
        is_active: true
    });
    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // PERMISSIONS: Hook for company location permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('company-location', ['view', 'create', 'update', 'delete']);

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

    const getCountryCodeByCountry = (countryCode) => {
        const countryCodeMapping = {
            'US': '+1',
            'CA': '+1',
            'GB': '+44',
            'AU': '+61',
            'DE': '+49',
            'FR': '+33',
            'JP': '+81',
            'CN': '+86',
            'IN': '+91',
            'BD': '+880',
            'AE': '+971',
            'SA': '+966',
            'SG': '+65',
            'MY': '+60',
            'HK': '+852'
        };
        return countryCodeMapping[countryCode] || '+880'; // Default to Bangladesh
    };

    // Location types
    const LOCATION_TYPES = [
        { value: 'SITE', label: 'Site' },
        { value: 'PROJECT', label: 'Project' },
        { value: 'HO', label: 'Head Office' },
        { value: 'REGIONAL', label: 'Regional Office' },
        { value: 'HQ', label: 'Headquarters' },
        { value: 'BRANCH', label: 'Branch Office' },
        { value: 'FACTORY', label: 'Factory/Manufacturing' },
        { value: 'WAREHOUSE', label: 'Warehouse' },
        { value: 'RETAIL', label: 'Retail Location' },
        { value: 'OTHER', label: 'Other' }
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

    const COUNTRY_CODES = [
        { code: '+1', country: 'US/CA', name: 'United States/Canada' },
        { code: '+44', country: 'GB', name: 'United Kingdom' },
        { code: '+61', country: 'AU', name: 'Australia' },
        { code: '+49', country: 'DE', name: 'Germany' },
        { code: '+33', country: 'FR', name: 'France' },
        { code: '+81', country: 'JP', name: 'Japan' },
        { code: '+86', country: 'CN', name: 'China' },
        { code: '+91', country: 'IN', name: 'India' },
        { code: '+880', country: 'BD', name: 'Bangladesh' },
        { code: '+971', country: 'AE', name: 'UAE' },
        { code: '+966', country: 'SA', name: 'Saudi Arabia' },
        { code: '+65', country: 'SG', name: 'Singapore' },
        { code: '+60', country: 'MY', name: 'Malaysia' },
        { code: '+852', country: 'HK', name: 'Hong Kong' },
        // Add more as needed
    ];

    const formatDateForInput = (dateString) => {
        if (!dateString) return '';

        try {
            const date = new Date(dateString);
            if (isNaN(date.getTime())) {
                return '';
            }

            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');

            return `${year}-${month}-${day}`;
        } catch (error) {
            // console.error('Error formatting date:', error);
            return '';
        }
    };

    const handleItemsPerPageChange = (newItemsPerPage) => {
        setItemsPerPage(newItemsPerPage);
        setCurrentPage(1);
    };

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 4000);
    }, []);

    const fetchEmployeeCounts = useCallback(async () => {
        setLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const employees = await response.json();

                // Count employees by location
                const counts = {};
                employees.forEach(employee => {
                    const locationId = employee.employee_working_location;
                    if (locationId) {
                        counts[locationId] = (counts[locationId] || 0) + 1;
                    }
                });

                setEmployeeCounts(counts);
            }
        } catch (error) {
            console.error('Error fetching employee counts:', error);
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN]);



    // API Functions
    const fetchLocations = useCallback(async () => {
        try {
            setLoading(true);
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
                // Refresh employee counts when locations are updated
                fetchEmployeeCounts();
            } else {
                throw new Error('Failed to fetch locations');
            }
        } catch (error) {
            console.error('Error fetching locations:', error);
            showAlert('Failed to fetch locations', 'danger');
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert, fetchEmployeeCounts]);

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
            fetchLocations().then(() => {
                fetchEmployeeCounts(); // Add this line
            });
            fetchCompanies();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchLocations, fetchCompanies, fetchEmployeeCounts]);

    const createLocation = async (locationData) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-location/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(locationData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create location');
        }

        return response.json();
    };

    const updateLocation = async (id, locationData) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-location/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(locationData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update location');
        }

        return response.json();
    };

    const deleteLocation = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-location/${id}/delete/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete location');
        }
    };

    const resetForm = () => {
        setFormData({
            company: '',
            name: '',
            location_type: 'HQ',
            location_id_prefix: '0',
            address_line1: '',
            address_line2: '',
            city: '',
            state_province: '',
            postal_code: '',
            country: '',
            country_code: '+880',
            phone: '',
            email: '',
            opening_date: '',
            is_active: true
        });
        setFormErrors({});
        setSelectedLocation(null);
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.company) {
            errors.company = 'Company is required';
        }

        if (!formData.name.trim()) {
            errors.name = 'Location name is required';
        }

        if (!formData.address_line1.trim()) {
            errors.address_line1 = 'Address line 1 is required';
        }

        if (!formData.city.trim()) {
            errors.city = 'City is required';
        }

        if (!formData.country) {
            errors.country = 'Country is required';
        }

        if (!formData.opening_date) {
            errors.opening_date = 'Opening date is required';
        }

        // Phone is now required
        if (!formData.country_code) {
            errors.country_code = 'Country code is required';
        }

        if (!formData.phone || !formData.phone.trim()) {
            errors.phone = 'Phone number is required';
        }

        if (formData.email && !isValidEmail(formData.email)) {
            errors.email = 'Please enter a valid email address';
        }

        if (formData.opening_date && new Date(formData.opening_date) > new Date()) {
            errors.opening_date = 'Opening date cannot be in the future';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const isValidEmail = (email) => {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    };

    // Modal Handlers
    const handleAddClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create company locations', 'warning');
            return;
        }
        resetForm();
        setShowAddModal(true);
    };

    const handleEditClick = (location) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update company locations', 'warning');
            return;
        }
        setSelectedLocation(location);

        // Parse phone number to extract country code and number
        let countryCode = '+880';
        let phoneNumber = '';

        if (location.phone) {
            // Try to extract country code from phone number
            const phoneStr = location.phone.toString();
            const foundCode = COUNTRY_CODES.find(cc => phoneStr.startsWith(cc.code));
            if (foundCode) {
                countryCode = foundCode.code;
                phoneNumber = phoneStr.substring(foundCode.code.length).trim();
            } else {
                phoneNumber = phoneStr;
            }
        }

        setFormData({
            company: location.company || '',
            name: location.name || '',
            location_type: location.location_type || 'HQ',
            location_id_prefix: location.location_id_prefix || '0',
            address_line1: location.address_line1 || '',
            address_line2: location.address_line2 || '',
            city: location.city || '',
            state_province: location.state_province || '',
            postal_code: location.postal_code || '',
            country: location.country || '',
            country_code: countryCode,
            phone: phoneNumber,
            email: location.email || '',
            opening_date: formatDateForInput(location.opening_date),
            is_active: location.is_active !== undefined ? location.is_active : true
        });
        setFormErrors({});
        setShowEditModal(true);
    };

    const handleViewClick = (location) => {
        setSelectedLocation(location);
        setShowViewModal(true);
    };

    const handleDeleteClick = (location) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete company locations', 'warning');
            return;
        }
        setSelectedLocation(location);
        setShowDeleteModal(true);
    };

    // Form Handlers
    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;

        // Auto-set country code when country is selected
        if (name === 'country' && value) {
            const autoCountryCode = getCountryCodeByCountry(value);
            setFormData(prev => ({
                ...prev,
                [name]: type === 'checkbox' ? checked : value,
                country_code: autoCountryCode // Auto-set country code
            }));
        } else {
            setFormData(prev => ({
                ...prev,
                [name]: type === 'checkbox' ? checked : value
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
            // Combine country code and phone number (both are required)
            const dataToSend = {
                ...formData,
                phone: `${formData.country_code}${formData.phone}`
            };

            await createLocation(dataToSend);
            setShowAddModal(false);
            resetForm();
            await fetchLocations();
            showAlert('Location created successfully!', 'success');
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
            // Combine country code and phone number (both are required)
            const dataToSend = {
                ...formData,
                phone: `${formData.country_code}${formData.phone}`
            };

            await updateLocation(selectedLocation.id, dataToSend);
            setShowEditModal(false);
            resetForm();
            await fetchLocations();
            showAlert('Location updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        setSubmitLoading(true);
        try {
            await deleteLocation(selectedLocation.id);
            setShowDeleteModal(false);
            await fetchLocations();
            showAlert('Location deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedLocation(null);
        }
    };

    // Get unique values for filters
    const filterOptions = useMemo(() => {
        const companyNames = [...new Set(locations.map(location => location.company_name).filter(Boolean))];
        const types = [...new Set(locations.map(location => location.location_type).filter(Boolean))];
        return { companyNames, types };
    }, [locations]);

    // Filter and search
    const filteredLocations = useMemo(() => {
        return locations.filter(location => {
            const matchesSearch = searchTerm === '' ||
                location.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                location.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                location.city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                location.address_line1?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCompany = companyFilter === '' || location.company_name === companyFilter;
            const matchesType = typeFilter === '' || location.location_type === typeFilter;

            return matchesSearch && matchesCompany && matchesType;
        });
    }, [locations, searchTerm, companyFilter, typeFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredLocations.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentLocations = filteredLocations.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, companyFilter, typeFilter, itemsPerPage]);

    // Clear all filters
    const clearFilters = () => {
        setSearchTerm('');
        setCompanyFilter('');
        setTypeFilter('');
        setCurrentPage(1);
    };

    // PERMISSIONS: Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Company Management" title="Company Location Management" />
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
                <PageTitle subName="Company Management" title="Company Location Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading locations...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="company-location" requiredAction="view">
            <>
                <PageTitle subName="Company Management" title="Company Location Management" />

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
                                    <CardTitle as={'h4'} className="mb-0">Company Location List</CardTitle>
                                    <div className="d-flex gap-2">
                                        {uiPermissions.canCreate && (
                                            <Button variant="primary" size="sm" onClick={handleAddClick}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Add Location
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
                                                placeholder="Search locations..."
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
                                            value={typeFilter}
                                            onChange={(e) => setTypeFilter(e.target.value)}
                                        >
                                            <option value="">All Types</option>
                                            {filterOptions.types.map(type => (
                                                <option key={type} value={type}>
                                                    {LOCATION_TYPES.find(t => t.value === type)?.label || type}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Button
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                            disabled={!searchTerm && !companyFilter && !typeFilter}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear
                                        </Button>
                                    </Col>
                                </Row>

                                {/* Filter Summary */}
                                {(searchTerm || companyFilter || typeFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredLocations.length} of {locations.length} locations
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {companyFilter && <span className="ms-1">• Company: {companyFilter}</span>}
                                            {typeFilter && <span className="ms-1">• Type: {LOCATION_TYPES.find(t => t.value === typeFilter)?.label || typeFilter}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentLocations.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:map-point-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Locations Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredLocations.length === 0 && locations.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "Get started by adding your first company location"
                                            }
                                        </p>
                                        {filteredLocations.length === 0 && locations.length > 0 ? (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        ) : (
                                            <>
                                                {uiPermissions.canCreate && (
                                                    <Button variant="primary" onClick={handleAddClick}>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Add Location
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
                                                    <th>Location Name</th>
                                                    <th>Company</th>
                                                    <th>Type</th>
                                                    <th>Address</th>
                                                    <th>Contact</th>
                                                    <th>ID Prefix</th>
                                                    <th>Status</th>
                                                    <th>Employee Count</th>
                                                    <th style={{ width: '120px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentLocations.map((location, idx) => (
                                                    <tr key={location.id}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon icon="solar:map-point-broken" className="text-primary fs-18" />
                                                                </div>
                                                                <div>
                                                                    <span className="text-dark fw-medium fs-15">
                                                                        {location.name}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <span className="text-muted">
                                                                {location.company_name || 'N/A'}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <span className="badge bg-info bg-opacity-10 text-info fs-12 px-2 py-1">
                                                                {LOCATION_TYPES.find(t => t.value === location.location_type)?.label || location.location_type}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex flex-column">
                                                                <span className="fs-13 text-dark">
                                                                    {location.city}, {location.state_province}
                                                                </span>
                                                                <span className="fs-12 text-muted">
                                                                    {location.country ?
                                                                        COUNTRIES.find(c => c.code === location.country)?.name || location.country
                                                                        : 'N/A'
                                                                    }
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex flex-column">
                                                                <span className="fs-13 text-dark">
                                                                    {location.phone ? `${location.phone}` : 'N/A'}
                                                                </span>
                                                                <span className="fs-12 text-muted">
                                                                    {location.email || 'N/A'}
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <Badge bg="secondary" className="fs-12">
                                                                {location.location_id_prefix}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <span className={`badge ${location.is_active ? 'bg-success' : 'bg-danger'} fs-12 px-2 py-1`}>
                                                                {location.is_active ? 'Active' : 'Inactive'}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex align-items-center justify-content-center">
                                                                <span className="badge bg-primary bg-opacity-10 text-primary fs-13 px-3 py-2">
                                                                    {employeeCounts[location.id] || 0}
                                                                    <small className="ms-1 text-muted">emp</small>
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-2">
                                                                <Button
                                                                    variant="light"
                                                                    size="sm"
                                                                    title="View Location"
                                                                    onClick={() => handleViewClick(location)}
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" className="align-middle fs-18" />
                                                                </Button>
                                                                {uiPermissions.canUpdate && (
                                                                    <Button
                                                                        variant="soft-primary"
                                                                        size="sm"
                                                                        title="Edit Location"
                                                                        onClick={() => handleEditClick(location)}
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" className="align-middle fs-18" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        title="Delete Location"
                                                                        onClick={() => handleDeleteClick(location)}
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredLocations.length)} of {filteredLocations.length} locations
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

                {/* Add Location Modal */}
                <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Add New Location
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
                                        <Form.Label>Location Name <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleInputChange}
                                            placeholder="Enter location name"
                                            isInvalid={!!formErrors.name}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.name}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Location Type</Form.Label>
                                        <Form.Select
                                            name="location_type"
                                            value={formData.location_type}
                                            onChange={handleInputChange}
                                        >
                                            {LOCATION_TYPES.map(type => (
                                                <option key={type.value} value={type.value}>
                                                    {type.label}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Location ID Prefix</Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="location_id_prefix"
                                            value={formData.location_id_prefix}
                                            onChange={handleInputChange}
                                            placeholder="Enter location ID prefix"
                                        />
                                        <Form.Text className="text-muted">
                                            Used for generating employee IDs
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Form.Group className="mb-3">
                                <Form.Label>Address Line 1 <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    name="address_line1"
                                    value={formData.address_line1}
                                    onChange={handleInputChange}
                                    placeholder="Enter address line 1"
                                    isInvalid={!!formErrors.address_line1}
                                />
                                <Form.Control.Feedback type="invalid">
                                    {formErrors.address_line1}
                                </Form.Control.Feedback>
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
                                        <Form.Label>City <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="city"
                                            value={formData.city}
                                            onChange={handleInputChange}
                                            placeholder="Enter city"
                                            isInvalid={!!formErrors.city}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.city}
                                        </Form.Control.Feedback>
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
                                        <Form.Label>Country <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="country"
                                            value={formData.country}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.country}
                                        >
                                            <option value="">Select Country</option>
                                            {COUNTRIES.map(country => (
                                                <option key={country.code} value={country.code}>
                                                    {country.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.country}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={3}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Country Code <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="country_code"
                                            value={formData.country_code}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.country_code}
                                        >
                                            {COUNTRY_CODES.map(cc => (
                                                <option key={cc.code} value={cc.code}>
                                                    {cc.code} ({cc.country})
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.country_code}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={3}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Phone Number <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="phone"
                                            value={formData.phone}
                                            onChange={handleInputChange}
                                            placeholder="Enter phone number"
                                            isInvalid={!!formErrors.phone}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.phone}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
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
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Opening Date <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="date"
                                            name="opening_date"
                                            value={formData.opening_date}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.opening_date}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.opening_date}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="is_active"
                                            checked={formData.is_active}
                                            onChange={handleInputChange}
                                            label="Is Active"
                                            className="mt-4"
                                        />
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
                                    Create Location
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Edit Location Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Location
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
                                        <Form.Label>Location Name <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleInputChange}
                                            placeholder="Enter location name"
                                            isInvalid={!!formErrors.name}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.name}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Location Type</Form.Label>
                                        <Form.Select
                                            name="location_type"
                                            value={formData.location_type}
                                            onChange={handleInputChange}
                                        >
                                            {LOCATION_TYPES.map(type => (
                                                <option key={type.value} value={type.value}>
                                                    {type.label}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Location ID Prefix</Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="location_id_prefix"
                                            value={formData.location_id_prefix}
                                            onChange={handleInputChange}
                                            placeholder="Enter location ID prefix"
                                        />
                                        <Form.Text className="text-muted">
                                            Used for generating employee IDs
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Form.Group className="mb-3">
                                <Form.Label>Address Line 1 <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    name="address_line1"
                                    value={formData.address_line1}
                                    onChange={handleInputChange}
                                    placeholder="Enter address line 1"
                                    isInvalid={!!formErrors.address_line1}
                                />
                                <Form.Control.Feedback type="invalid">
                                    {formErrors.address_line1}
                                </Form.Control.Feedback>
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
                                        <Form.Label>City <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="city"
                                            value={formData.city}
                                            onChange={handleInputChange}
                                            placeholder="Enter city"
                                            isInvalid={!!formErrors.city}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.city}
                                        </Form.Control.Feedback>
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
                                        <Form.Label>Country <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="country"
                                            value={formData.country}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.country}
                                        >
                                            <option value="">Select Country</option>
                                            {COUNTRIES.map(country => (
                                                <option key={country.code} value={country.code}>
                                                    {country.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.country}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={3}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Country Code <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="country_code"
                                            value={formData.country_code}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.country_code}
                                        >
                                            {COUNTRY_CODES.map(cc => (
                                                <option key={cc.code} value={cc.code}>
                                                    {cc.code} ({cc.country})
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.country_code}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={3}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Phone Number <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="phone"
                                            value={formData.phone}
                                            onChange={handleInputChange}
                                            placeholder="Enter phone number"
                                            isInvalid={!!formErrors.phone}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.phone}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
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
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Opening Date <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="date"
                                            name="opening_date"
                                            value={formData.opening_date}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.opening_date}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.opening_date}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="is_active"
                                            checked={formData.is_active}
                                            onChange={handleInputChange}
                                            label="Is Active"
                                            className="mt-4"
                                        />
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
                                    Update Location
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* View Location Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Location Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedLocation && (
                            <div>
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Location Name</label>
                                            <p className="text-muted mb-0">{selectedLocation.name}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Company</label>
                                            <p className="text-muted mb-0">{selectedLocation.company_name || 'Not provided'}</p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Location Type</label>
                                            <p className="mb-0">
                                                <span className="badge bg-info bg-opacity-10 text-info fs-12 px-2 py-1">
                                                    {LOCATION_TYPES.find(t => t.value === selectedLocation.location_type)?.label || selectedLocation.location_type}
                                                </span>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">ID Prefix</label>
                                            <p className="mb-0">
                                                <Badge bg="secondary" className="fs-12">
                                                    {selectedLocation.location_id_prefix}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Full Address</label>
                                    <p className="text-muted mb-0">
                                        {selectedLocation.address_line1}
                                        {selectedLocation.address_line2 && <><br />{selectedLocation.address_line2}</>}
                                        <br />{selectedLocation.city}, {selectedLocation.state_province} {selectedLocation.postal_code}
                                        <br />{selectedLocation.country ?
                                            COUNTRIES.find(c => c.code === selectedLocation.country)?.name || selectedLocation.country
                                            : 'Country not specified'
                                        }
                                    </p>
                                </div>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Phone</label>
                                            <p className="text-muted mb-0">{selectedLocation.phone || 'Not provided'}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Email</label>
                                            <p className="text-muted mb-0">{selectedLocation.email || 'Not provided'}</p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Opening Date</label>
                                            <p className="text-muted mb-0">
                                                {selectedLocation.opening_date ?
                                                    new Date(selectedLocation.opening_date).toLocaleDateString('en-US', {
                                                        day: '2-digit',
                                                        month: 'long',
                                                        year: 'numeric'
                                                    }) :
                                                    'Not provided'
                                                }
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={3}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Status</label>
                                            <p className="mb-0">
                                                <span className={`badge ${selectedLocation.is_active ? 'bg-success' : 'bg-danger'} fs-12 px-2 py-1`}>
                                                    {selectedLocation.is_active ? 'Active' : 'Inactive'}
                                                </span>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={3}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Employee Count</label>
                                            <p className="mb-0">
                                                <span className="badge bg-primary bg-opacity-10 text-primary fs-13 px-3 py-2">
                                                    {employeeCounts[selectedLocation?.id] || 0} Employees
                                                </span>
                                            </p>
                                        </div>
                                    </Col>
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
                                    handleEditClick(selectedLocation);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Location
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
                        {selectedLocation && (
                            <div>
                                <p className="mb-3">Are you sure you want to delete this location? This action cannot be undone.</p>
                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="avatar-md bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:map-point-broken" className="text-danger fs-24" />
                                        </div>
                                        <div>
                                            <h6 className="mb-1">{selectedLocation.name}</h6>
                                            <p className="text-muted mb-0">
                                                {LOCATION_TYPES.find(t => t.value === selectedLocation.location_type)?.label || selectedLocation.location_type} • {selectedLocation.city}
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
                                    Delete Location
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default CompanyLocationManagementPage;