'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import SearchableDropdown from '@/components/SearchableDropdown';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Dropdown } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';

const ItemRequestManagementPage = () => {
    // Safe API token access
    const API_BASE_URL = BaseURL;
    const [apiToken, setApiToken] = useState('');

    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('item-request', ['view', 'create', 'update', 'delete']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [permissions, isSuperUser]);

    // Basic data states
    const [companies, setCompanies] = useState([]);
    const [requests, setRequests] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [items, setItems] = useState([]);
    const [locations, setLocations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitLoading, setSubmitLoading] = useState(false);

    // Modal states
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

    // Form states (for modals only)
    const [formData, setFormData] = useState({
        employee: '',
        item: '',
        location: '',
        company: '',
        quantity: '',
        reason: '',
        priority: 'normal'
    });
    const [formErrors, setFormErrors] = useState({});
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // SEPARATE filter states (for main page filtering)
    const [searchTerm, setSearchTerm] = useState('');
    const [employeeFilter, setEmployeeFilter] = useState('');
    const [locationFilter, setLocationFilter] = useState('');
    const [companyFilter, setCompanyFilter] = useState(''); // Added separate company filter
    const [statusFilter, setStatusFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [requestsPerPage] = useState(10);

    // Search states for filters (separate from form search states)
    const [employeeFilterSearch, setEmployeeFilterSearch] = useState('');
    const [locationFilterSearch, setLocationFilterSearch] = useState('');
    const [companyFilterSearch, setCompanyFilterSearch] = useState('');

    // Search states for form modals (separate from filter search states)
    const [formEmployeeSearch, setFormEmployeeSearch] = useState('');
    const [formLocationSearch, setFormLocationSearch] = useState('');
    const [formCompanySearch, setFormCompanySearch] = useState('');

    // Initialize API token safely
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const token = localStorage.getItem('access_token') || '';
            setApiToken(token);
        }
    }, []);

    // Helper functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    const getStatusBadge = (status) => {
        switch (status) {
            case 'pending': return 'warning';
            case 'approved': return 'success';
            case 'rejected': return 'danger';
            default: return 'secondary';
        }
    };

    const getPriorityBadge = (priority) => {
        switch (priority) {
            case 'high': return 'danger';
            case 'normal': return 'primary';
            case 'low': return 'info';
            default: return 'secondary';
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        try {
            return new Date(dateString).toLocaleDateString('en-US', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        } catch {
            return 'Invalid Date';
        }
    };

    // API Functions
    const fetchEmployees = useCallback(async () => {
        if (!apiToken) return [];

        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${apiToken}`,
                    'Content-Type': 'application/json',
                },
            });

            // console.log(`Employee API response status: ${response.status}`);

            if (response.ok) {
                const data = await response.json();
                // console.log('Employee API response data:', data);
                const employees = Array.isArray(data) ? data : (data.employees || data.results || data.data || []);
                const activeEmployees = employees.filter(emp => emp.is_active !== false);
                setEmployees(activeEmployees);
                // console.log(`Loaded ${activeEmployees.length} active employees`);
                return employees;
            } else {
                // console.error(`Employee API failed with status: ${response.status}`);
                setEmployees([]);
                showAlert('Failed to load employees', 'warning');
                return [];
            }
        } catch (error) {
            // console.error('Error fetching employees:', error);
            setEmployees([]);
            showAlert('Failed to load employees', 'warning');
            return [];
        }
    }, [API_BASE_URL, apiToken, showAlert]);

    const fetchStores = useCallback(async () => {
        if (!apiToken) return [];

        try {
            const response = await fetch(`${API_BASE_URL}/api/service_inventory/store/get-all-stores/`, {
                headers: {
                    'Authorization': `Bearer ${apiToken}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                const stores = Array.isArray(data) ? data : (data.stores || data.results || data.data || []);
                return stores.filter(store => store.is_active);
            }
            throw new Error('Failed to fetch stores');
        } catch (error) {
            // console.error('Error fetching stores:', error);
            return [];
        }
    }, [API_BASE_URL, apiToken]);

    const fetchItems = useCallback(async () => {
        if (!apiToken) return [];

        try {
            const stores = await fetchStores();

            if (stores.length === 0) {
                // console.log('No stores found, cannot fetch items');
                setItems([]);
                return [];
            }

            let allItems = [];

            for (const store of stores) {
                try {
                    const response = await fetch(`${API_BASE_URL}/api/service_inventory/item/get-by-store/?store_id=${store.id}`, {
                        headers: {
                            'Authorization': `Bearer ${apiToken}`,
                            'Content-Type': 'application/json',
                        },
                    });

                    if (response.ok) {
                        const data = await response.json();
                        const storeItems = Array.isArray(data) ? data : (data.items || data.results || data.data || []);
                        allItems = [...allItems, ...storeItems];
                    } else {
                        // console.error(`Failed to fetch items for store ${store.id}: ${response.status}`);
                    }
                } catch (error) {
                    // console.error(`Error fetching items for store ${store.id}:`, error);
                }
            }

            const availableItems = allItems.filter(item => item.is_active && item.quantity_available > 0);
            setItems(availableItems);
            // console.log(`Loaded ${availableItems.length} available items from ${stores.length} stores`);
            return availableItems;
        } catch (error) {
            // console.error('Error fetching items:', error);
            setItems([]);
            showAlert('Failed to load items', 'warning');
            return [];
        }
    }, [API_BASE_URL, apiToken, showAlert, fetchStores]);

    const fetchLocations = useCallback(async () => {
        if (!apiToken) return [];

        try {
            let response = await fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${apiToken}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                const locations = Array.isArray(data) ? data : (data.locations || data.results || data.data || []);
                setLocations(locations.filter(loc => loc.is_active !== false));
                return locations;
            } else {
                // console.error(`Location API responded with status: ${response.status}`);
                setLocations([]);
                showAlert('Failed to load locations - please check the location API endpoint', 'warning');
                return [];
            }
        } catch (error) {
            // console.error('Error fetching locations:', error);
            setLocations([]);
            showAlert('Failed to load locations', 'warning');
            return [];
        }
    }, [API_BASE_URL, apiToken, showAlert]);

    const fetchRequests = useCallback(async () => {
        if (!apiToken) return;

        try {
            let url = `${API_BASE_URL}/api/service_inventory/item-request/get-all-requests/`;

            const response = await fetch(url, {
                headers: {
                    'Authorization': `Bearer ${apiToken}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                const requests = data.requests || data.results || data.data || [];
                setRequests(requests);
            } else {
                throw new Error('Failed to fetch requests');
            }
        } catch (error) {
            // console.error('Error fetching requests:', error);
            showAlert('Failed to fetch requests', 'danger');
        }
    }, [API_BASE_URL, apiToken, showAlert]);

    const fetchCompanies = useCallback(async () => {
        if (!apiToken) return [];

        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${apiToken}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                const companies = Array.isArray(data) ? data : (data.results || data.data || []);
                setCompanies(companies);
                return companies;
            }
            return [];
        } catch (error) {
            // console.error('Error fetching companies:', error);
            return [];
        }
    }, [API_BASE_URL, apiToken]);

    const getCompanyName = (companyId) => {
        const company = companies.find(comp => comp.id === companyId);
        return company ? company.name : '';
    };

    const fetchInitialData = useCallback(async () => {
        if (!apiToken) return;

        try {
            setLoading(true);
            await Promise.all([fetchCompanies(), fetchLocations(), fetchEmployees()]);
            await fetchItems();
            await fetchRequests();
        } catch (error) {
            // console.error('Error fetching initial data:', error);
            showAlert('Failed to load data', 'danger');
        } finally {
            setLoading(false);
        }
    }, [fetchEmployees, fetchItems, fetchLocations, fetchCompanies, fetchRequests, showAlert, apiToken]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView && apiToken) {
            // console.log('✅ User has view permission, loading initial data...');
            fetchInitialData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            // console.log('❌ User does not have view permission, skipping data load');
            setLoading(false);
        }
    }, [fetchInitialData, permissionsLoading, uiPermissions.canView, apiToken]);

    // Form Functions
    const resetForm = () => {
        setFormData({
            employee: '',
            item: '',
            location: '',
            company: '',
            quantity: '',
            reason: '',
            priority: 'normal'
        });
        setFormErrors({});
        setSelectedRequest(null);
        setFormEmployeeSearch('');
        setFormLocationSearch('');
        setFormCompanySearch('');
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.employee) {
            errors.employee = 'Employee is required';
        }

        if (!formData.company) {
            errors.company = 'Company is required';
        }

        if (!formData.item) {
            errors.item = 'Item is required';
        }

        if (!formData.location) {
            errors.location = 'Location is required';
        }

        const quantity = Number(formData.quantity);
        if (!formData.quantity || isNaN(quantity) || quantity <= 0) {
            errors.quantity = 'Valid quantity is required';
        }

        if (formData.item && formData.quantity) {
            const selectedItem = items.find(item => item.id === parseInt(formData.item));
            if (selectedItem && quantity > selectedItem.quantity_available) {
                errors.quantity = `Only ${selectedItem.quantity_available} items available`;
            }
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData({
            ...formData,
            [name]: value
        });

        if (formErrors[name]) {
            setFormErrors(prev => ({ ...prev, [name]: '' }));
        }
    };

    // FIXED: Handle employee filter change (separate from form)
    const handleEmployeeFilterChange = (employeeId, employeeItem) => {
        // console.log('Employee filter changed:', employeeId);
        setEmployeeFilter(employeeId || '');
        setCurrentPage(1);
    };

    // FIXED: Handle location filter change (separate from form)
    const handleLocationFilterChange = (locationId, locationItem) => {
        // console.log('Location filter changed:', locationId);
        setLocationFilter(locationId || '');
        setCurrentPage(1);
    };

    // FIXED: Handle company filter change (separate from form)
    const handleCompanyFilterChange = (companyId, companyItem) => {
        // console.log('Company filter changed:', companyId);
        setCompanyFilter(companyId || '');
        setLocationFilter(''); // Reset location when company changes
        setLocationFilterSearch(''); // Reset location search
        setCurrentPage(1);
    };

    // Handle employee selection in form
    const handleFormEmployeeChange = (employeeId, employeeItem) => {
        setFormData(prev => ({
            ...prev,
            employee: employeeId
        }));
        if (formErrors.employee) {
            setFormErrors(prev => ({ ...prev, employee: '' }));
        }
    };

    // Handle location selection in form
    const handleFormLocationChange = (locationId, locationItem) => {
        setFormData(prev => ({
            ...prev,
            location: locationId
        }));
        if (formErrors.location) {
            setFormErrors(prev => ({ ...prev, location: '' }));
        }
    };

    // Filter locations based on selected company (for forms)
    const filteredLocations = useMemo(() => {
        if (!formData.company) return locations;
        return locations.filter(loc =>
            (loc.company_id || loc.company) == formData.company
        );
    }, [locations, formData.company]);

    // FIXED: Filter locations for filter dropdown
    const filteredLocationsForFilter = useMemo(() => {
        if (!companyFilter) return locations;
        return locations.filter(loc =>
            (loc.company_id || loc.company) == companyFilter
        );
    }, [locations, companyFilter]);

    // Handle company selection in form
    const handleFormCompanyChange = (companyId, companyItem) => {
        // console.log('Form company changed:', companyId);
        setFormData(prev => ({
            ...prev,
            company: companyId,
            location: '' // Reset location when company changes
        }));

        // Reset location search when company changes
        setFormLocationSearch('');

        if (formErrors.company) {
            setFormErrors(prev => ({ ...prev, company: '' }));
        }
        if (formErrors.location) {
            setFormErrors(prev => ({ ...prev, location: '' }));
        }
    };

    // CRUD Operations
    const handleCreateRequest = async () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create item request', 'warning');
            return;
        }
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            const submitData = {
                employee: formData.employee,
                item: parseInt(formData.item),
                location: parseInt(formData.location),
                company: parseInt(formData.company),
                quantity: parseInt(formData.quantity),
                reason: formData.reason.trim() || null,
                priority: formData.priority
            };

            // console.log('Create request submit data:', submitData);

            const response = await fetch(`${API_BASE_URL}/api/service_inventory/item-request/create-request/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiToken}`,
                },
                body: JSON.stringify(submitData),
            });

            const data = await response.json();

            if (response.ok && data.success) {
                setShowCreateModal(false);
                resetForm();
                await fetchRequests();
                showAlert('Item request created successfully!', 'success');
            } else {
                showAlert(data.error || 'Failed to create request', 'danger');
                if (data.errors) {
                    setFormErrors(data.errors);
                }
            }
        } catch (error) {
            // console.error('Create request error:', error);
            showAlert('Failed to create request', 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleUpdateRequest = async () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update item request', 'warning');
            return;
        }

        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            const submitData = {
                employee: formData.employee,
                item: parseInt(formData.item),
                location: parseInt(formData.location),
                quantity: parseInt(formData.quantity),
                reason: formData.reason.trim() || null,
                priority: formData.priority
            };

            // console.log('Update request submit data:', submitData);

            const response = await fetch(`${API_BASE_URL}/api/service_inventory/item-request/${selectedRequest.id}/update-request/`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiToken}`,
                },
                body: JSON.stringify(submitData),
            });

            const data = await response.json();

            if (response.ok && data.success) {
                setShowEditModal(false);
                resetForm();
                await fetchRequests();
                showAlert('Request updated successfully!', 'success');
            } else {
                showAlert(data.error || 'Failed to update request', 'danger');
                if (data.errors) {
                    setFormErrors(data.errors);
                }
            }
        } catch (error) {
            // console.error('Update request error:', error);
            showAlert('Failed to update request', 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteRequest = async () => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete item request', 'warning');
            return;
        }

        setDeleteLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_inventory/item-request/${selectedRequest.id}/delete-request/`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiToken}`,
                },
            });

            const data = await response.json();

            if (response.ok && data.success) {
                setShowDeleteModal(false);
                await fetchRequests();
                showAlert('Request deleted successfully!', 'success');
            } else {
                showAlert(data.error || 'Failed to delete request', 'danger');
            }
        } catch (error) {
            // console.error('Delete request error:', error);
            showAlert('Failed to delete request', 'danger');
        } finally {
            setDeleteLoading(false);
        }
    };

    // Modal Handlers
    const handleCreateClick = () => {
        resetForm();
        setShowCreateModal(true);
    };

    const handleViewClick = (request) => {
        setSelectedRequest(request);
        setShowViewModal(true);
    };

    const handleEditClick = (request) => {
        setSelectedRequest(request);

        // Find the location to get company info
        const selectedLocation = locations.find(loc => loc.id === request.location);
        const companyId = selectedLocation ? (selectedLocation.company_id || selectedLocation.company) : '';

        setFormData({
            employee: request.employee || '',
            item: request.item || '',
            location: request.location || '',
            company: companyId || '',
            quantity: request.quantity?.toString() || '',
            reason: request.reason || '',
            priority: request.priority || 'normal'
        });

        // Set search values for display
        const selectedEmployee = employees.find(emp => getEmployeeId(emp) == request.employee);
        const selectedCompany = companies.find(comp => comp.id == companyId);

        setFormEmployeeSearch(selectedEmployee ? getEmployeeDisplayName(selectedEmployee) : '');
        setFormLocationSearch(selectedLocation ? selectedLocation.name : '');
        setFormCompanySearch(selectedCompany ? selectedCompany.name : '');

        setShowEditModal(true);
    };

    const handleDeleteClick = (request) => {
        setSelectedRequest(request);
        setShowDeleteModal(true);
    };

    // Helper functions for display
    const getEmployeeId = (employee) => {
        if (employee.id !== undefined) return employee.id;
        if (employee.employee_id !== undefined) return employee.employee_id;
        if (employee.pk !== undefined) return employee.pk;
        if (employee.user_id !== undefined) return employee.user_id;
        if (employee._id !== undefined) return employee._id;

        return `emp_${Math.random().toString(36).substr(2, 9)}`;
    };

    const getEmployeeName = (employeeId) => {
        const employee = employees.find(emp => getEmployeeId(emp) == employeeId);
        if (!employee) return `${employeeId}`;

        return getEmployeeDisplayName(employee);
    };

    const getEmployeeDisplayName = (employee) => {
        if (!employee) return 'Unknown Employee';

        if (employee.full_name) return employee.full_name;
        if (employee.name) return employee.name;
        if (employee.first_name && employee.last_name) {
            return `${employee.first_name} ${employee.last_name}`;
        }
        if (employee.firstName && employee.lastName) {
            return `${employee.firstName} ${employee.lastName}`;
        }
        if (employee.first_name) return employee.first_name;
        if (employee.employee_name) return employee.employee_name;
        if (employee.username) return employee.username;
        if (employee.email) return employee.email;

        const empId = getEmployeeId(employee);
        return `${empId}`;
    };

    const getItemName = (itemId) => {
        const item = items.find(itm => itm.id === itemId);
        if (item) {
            return item.name || item.item_name || item.title || `Item #${itemId}`;
        }
        return `Item #${itemId}`;
    };

    const getLocationName = (locationId) => {
        const location = locations.find(loc => loc.id === locationId);
        return location ? location.name : locationId;
    };

    // FIXED: Filtering with proper filter states
    const filteredRequests = useMemo(() => {
        return requests.filter(request => {
            // Search term filter
            const matchesSearch = searchTerm === '' ||
                getEmployeeName(request.employee).toLowerCase().includes(searchTerm.toLowerCase()) ||
                getItemName(request.item).toLowerCase().includes(searchTerm.toLowerCase()) ||
                (request.reason || '').toLowerCase().includes(searchTerm.toLowerCase());

            // Employee filter - compare with string conversion to handle type mismatches
            const matchesEmployee = employeeFilter === '' ||
                String(request.employee) === String(employeeFilter);

            // Location filter - compare with string conversion to handle type mismatches  
            const matchesLocation = locationFilter === '' ||
                String(request.location) === String(locationFilter);

            // Company filter - check location's company
            const matchesCompany = companyFilter === '' || (() => {
                const requestLocation = locations.find(loc => loc.id === request.location);
                if (!requestLocation) return false;
                const requestCompanyId = requestLocation.company_id || requestLocation.company;
                return String(requestCompanyId) === String(companyFilter);
            })();

            // Status filter
            const matchesStatus = statusFilter === '' ||
                request.status === statusFilter;

            return matchesSearch && matchesEmployee && matchesLocation && matchesCompany && matchesStatus;
        });
    }, [requests, searchTerm, employeeFilter, locationFilter, companyFilter, statusFilter, employees, items, locations]);

    // Pagination
    const totalPages = Math.ceil(filteredRequests.length / requestsPerPage);
    const startIndex = (currentPage - 1) * requestsPerPage;
    const endIndex = startIndex + requestsPerPage;
    const currentRequests = filteredRequests.slice(startIndex, endIndex);

    // FIXED: Clear filters function
    const handleClearFilters = () => {
        setSearchTerm('');
        setEmployeeFilter('');
        setLocationFilter('');
        setCompanyFilter('');
        setStatusFilter('');
        setEmployeeFilterSearch('');
        setLocationFilterSearch('');
        setCompanyFilterSearch('');
        setCurrentPage(1);
    };

    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Inventory Management" title="Item Request Management" />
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
                <PageTitle subName="Inventory Management" title="Item Request Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading request data...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="item-request" requiredAction="view">
            <>
                <PageTitle subName="Inventory Management" title="Item Request Management" />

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
                                    <CardTitle as={'h4'} className="mb-0">Item Request Management</CardTitle>
                                    {uiPermissions.canCreate && (
                                        <div className="d-flex gap-2 align-items-center">
                                            <Button
                                                variant="primary"
                                                size="sm"
                                                onClick={handleCreateClick}
                                            >
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                New Request
                                            </Button>
                                        </div>
                                    )}
                                </div>

                                {/* FIXED: Filters with proper state management */}
                                <Row className="g-3">
                                    <Col md={3}>
                                        <SearchableDropdown
                                            label="Filter by Employee"
                                            data={employees}
                                            value={employeeFilter}
                                            onChange={handleEmployeeFilterChange}
                                            searchValue={employeeFilterSearch}
                                            onSearchChange={setEmployeeFilterSearch}
                                            placeholder="All Employees"
                                            getItemValue={(item) => String(getEmployeeId(item))}
                                            getItemDisplay={(item) => getEmployeeDisplayName(item)}
                                            searchFields={['full_name', 'name', 'first_name', 'last_name', 'employee_name', 'employee_id', 'username', 'email']}
                                            emptyMessage="No employees found"
                                            allowClear={true}
                                            enableSearch={true}
                                        />
                                    </Col>
                                    <Col md={3}>
                                        <SearchableDropdown
                                            label="Filter by Company"
                                            data={companies}
                                            value={companyFilter}
                                            onChange={handleCompanyFilterChange}
                                            searchValue={companyFilterSearch}
                                            onSearchChange={setCompanyFilterSearch}
                                            placeholder="All Companies"
                                            getItemValue={(item) => String(item.id)}
                                            getItemDisplay={(item) => item.name}
                                            searchFields={['name']}
                                            emptyMessage="No companies found"
                                            allowClear={true}
                                            enableSearch={true}
                                        />
                                    </Col>
                                    <Col md={3}>
                                        <SearchableDropdown
                                            label="Filter by Location"
                                            data={filteredLocationsForFilter}
                                            value={locationFilter}
                                            onChange={handleLocationFilterChange}
                                            searchValue={locationFilterSearch}
                                            onSearchChange={setLocationFilterSearch}
                                            placeholder={companyFilter ? "All Locations" : "Select company first"}
                                            getItemValue={(item) => String(item.id)}
                                            getItemDisplay={(item) => {
                                                const companyName = getCompanyName(item.company_id || item.company);
                                                return companyName ? `${item.name} (${companyName})` : item.name;
                                            }}
                                            searchFields={['name']}
                                            emptyMessage={companyFilter ? "No locations found" : "Please select a company first"}
                                            allowClear={true}
                                            disabled={!companyFilter}
                                            enableSearch={true}
                                        />
                                    </Col>
                                    <Col md={2}>
                                        <Form.Label className="form-label">Status</Form.Label>
                                        <Form.Select
                                            value={statusFilter}
                                            onChange={(e) => {
                                                // console.log('Status filter changed:', e.target.value);
                                                setStatusFilter(e.target.value);
                                                setCurrentPage(1);
                                            }}
                                        >
                                            <option value="">All Status</option>
                                            <option value="pending">Pending</option>
                                            <option value="approved">Approved</option>
                                            <option value="rejected">Rejected</option>
                                        </Form.Select>
                                    </Col>
                                    <Col md={1}>
                                        <Form.Label className="form-label">&nbsp;</Form.Label>
                                        <Button
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={handleClearFilters}
                                            title="Clear all filters"
                                        >
                                            Clear
                                        </Button>
                                    </Col>
                                </Row>
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentRequests.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:document-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Requests Found</h5>
                                        <p className="text-muted mb-3">
                                            {searchTerm || employeeFilter || locationFilter || companyFilter || statusFilter ?
                                                'No requests match your search criteria' :
                                                'Get started by creating your first item request'
                                            }
                                        </p>
                                        {!searchTerm && !employeeFilter && !locationFilter && !companyFilter && !statusFilter && uiPermissions.canCreate && (
                                            <Button variant="primary" onClick={handleCreateClick}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                New Request
                                            </Button>
                                        )}
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th style={{ width: '50px' }}>#</th>
                                                    <th>Employee & Item</th>
                                                    <th>Location</th>
                                                    <th>Quantity</th>
                                                    <th>Priority</th>
                                                    <th>Status</th>
                                                    <th>Date</th>
                                                    <th style={{ width: '120px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentRequests.map((request, idx) => (
                                                    <tr key={`request-${request.id}-${idx}`}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon icon="solar:user-broken" className="text-primary fs-18" />
                                                                </div>
                                                                <div>
                                                                    <span className="text-dark fw-medium fs-15">
                                                                        {getEmployeeName(request.employee)}
                                                                    </span>
                                                                    <div className="small text-muted">
                                                                        Item: {getItemName(request.item)}
                                                                    </div>
                                                                    {request.reason && (
                                                                        <div className="small text-muted">
                                                                            Reason: {request.reason}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <Badge bg="info" className="fs-12">
                                                                {getLocationName(request.location)}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <span className="fw-medium">{request.quantity}</span>
                                                        </td>
                                                        <td>
                                                            <Badge bg={getPriorityBadge(request.priority)} className="fs-12">
                                                                {request.priority?.charAt(0).toUpperCase() + request.priority?.slice(1)}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <Badge bg={getStatusBadge(request.status)} className="fs-12">
                                                                {request.status?.charAt(0).toUpperCase() + request.status?.slice(1)}
                                                            </Badge>
                                                        </td>
                                                        <td>{formatDate(request.created_at)}</td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <Button
                                                                    variant="light"
                                                                    size="sm"
                                                                    title="View"
                                                                    onClick={() => handleViewClick(request)}
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" className="fs-16" />
                                                                </Button>
                                                                {request.status === 'pending' && (
                                                                    <>
                                                                        {uiPermissions.canUpdate && (
                                                                            <Button
                                                                                variant="soft-primary"
                                                                                size="sm"
                                                                                title="Edit"
                                                                                onClick={() => handleEditClick(request)}
                                                                            >
                                                                                <IconifyIcon icon="solar:pen-2-broken" className="fs-16" />
                                                                            </Button>
                                                                        )}
                                                                        {uiPermissions.canDelete && (
                                                                            <Button
                                                                                variant="soft-danger"
                                                                                size="sm"
                                                                                title="Delete"
                                                                                onClick={() => handleDeleteClick(request)}
                                                                            >
                                                                                <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-16" />
                                                                            </Button>
                                                                        )}
                                                                    </>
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredRequests.length)} of {filteredRequests.length} requests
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
                                                        <li key={`pagination-${pageNum}`} className={`page-item ${currentPage === pageNum ? 'active' : ''}`}>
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

                {/* Create Request Modal */}
                <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Create New Request
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Row>
                                <Col md={6}>
                                    <SearchableDropdown
                                        label="Employee"
                                        required={true}
                                        data={employees}
                                        value={formData.employee}
                                        onChange={handleFormEmployeeChange}
                                        searchValue={formEmployeeSearch}
                                        onSearchChange={setFormEmployeeSearch}
                                        placeholder="Search and select employee..."
                                        isInvalid={!!formErrors.employee}
                                        errorMessage={formErrors.employee}
                                        getItemValue={(item) => String(getEmployeeId(item))}
                                        getItemDisplay={(item) => getEmployeeDisplayName(item)}
                                        searchFields={['full_name', 'name', 'first_name', 'last_name', 'employee_name', 'employee_id', 'username', 'email']}
                                        emptyMessage="No employees found"
                                        showSelectedConfirmation={true}
                                        enableSearch={true}
                                    />
                                </Col>
                                <Col md={6}>
                                    <SearchableDropdown
                                        label="Company"
                                        required={true}
                                        data={companies}
                                        value={formData.company}
                                        onChange={handleFormCompanyChange}
                                        searchValue={formCompanySearch}
                                        onSearchChange={setFormCompanySearch}
                                        placeholder="Search and select company..."
                                        isInvalid={!!formErrors.company}
                                        errorMessage={formErrors.company}
                                        getItemValue={(item) => String(item.id)}
                                        getItemDisplay={(item) => item.name}
                                        searchFields={['name']}
                                        emptyMessage="No companies found"
                                        showSelectedConfirmation={true}
                                        enableSearch={true}
                                    />
                                </Col>
                            </Row>
                            <Row>
                                <Col md={12}>
                                    <SearchableDropdown
                                        label="Location"
                                        required={true}
                                        data={filteredLocations}
                                        value={formData.location}
                                        onChange={handleFormLocationChange}
                                        searchValue={formLocationSearch}
                                        onSearchChange={setFormLocationSearch}
                                        placeholder={formData.company ? "Search and select location..." : "Please select a company first"}
                                        isInvalid={!!formErrors.location}
                                        errorMessage={formErrors.location}
                                        getItemValue={(item) => String(item.id)}
                                        getItemDisplay={(item) => item.name}
                                        searchFields={['name']}
                                        emptyMessage={formData.company ? "No locations found for selected company" : "Please select a company first"}
                                        showSelectedConfirmation={true}
                                        disabled={!formData.company}
                                        enableSearch={true}
                                    />
                                </Col>
                            </Row>
                            <Row>
                                <Col md={8}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Item <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="item"
                                            value={formData.item}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.item}
                                        >
                                            <option value="">Select Item</option>
                                            {items.map(item => (
                                                <option key={`item-create-${item.id}`} value={item.id}>
                                                    {item.name} (Available: {item.quantity_available})
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">{formErrors.item}</Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Quantity <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="quantity"
                                            value={formData.quantity}
                                            onChange={handleInputChange}
                                            min="1"
                                            isInvalid={!!formErrors.quantity}
                                            placeholder="Enter quantity"
                                        />
                                        <Form.Control.Feedback type="invalid">{formErrors.quantity}</Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Priority</Form.Label>
                                        <Form.Select
                                            name="priority"
                                            value={formData.priority}
                                            onChange={handleInputChange}
                                        >
                                            <option value="low">Low</option>
                                            <option value="normal">Normal</option>
                                            <option value="high">High</option>
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Form.Group className="mb-3">
                                <Form.Label>Reason/Notes</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    name="reason"
                                    value={formData.reason}
                                    onChange={handleInputChange}
                                    placeholder="Enter reason for request (optional)"
                                />
                            </Form.Group>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowCreateModal(false)}>Cancel</Button>
                        <Button variant="primary" onClick={handleCreateRequest} disabled={submitLoading}>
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
                                    Create Request
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* View Request Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Request Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedRequest && (
                            <div>
                                <div className="text-center mb-4">
                                    <div className="avatar-xl bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3">
                                        <IconifyIcon icon="solar:document-broken" className="text-primary fs-48" />
                                    </div>
                                    <h4 className="mb-1">Request #{selectedRequest.id}</h4>
                                    <Badge bg={getStatusBadge(selectedRequest.status)} className="fs-14">
                                        {selectedRequest.status?.charAt(0).toUpperCase() + selectedRequest.status?.slice(1)}
                                    </Badge>
                                </div>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Employee</label>
                                            <p className="text-muted mb-0">{getEmployeeName(selectedRequest.employee)}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Location</label>
                                            <p className="text-muted mb-0">{getLocationName(selectedRequest.location)}</p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Item</label>
                                            <p className="text-muted mb-0">{getItemName(selectedRequest.item)}</p>
                                        </div>
                                    </Col>
                                    <Col md={3}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Quantity</label>
                                            <p className="text-muted mb-0">{selectedRequest.quantity}</p>
                                        </div>
                                    </Col>
                                    <Col md={3}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Priority</label>
                                            <p className="mb-0">
                                                <Badge bg={getPriorityBadge(selectedRequest.priority)}>
                                                    {selectedRequest.priority?.charAt(0).toUpperCase() + selectedRequest.priority?.slice(1)}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={12}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Reason/Notes</label>
                                            <p className="text-muted mb-0">{selectedRequest.reason || 'No reason provided'}</p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={12}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Request Date</label>
                                            <p className="text-muted mb-0">{formatDate(selectedRequest.created_at)}</p>
                                        </div>
                                    </Col>
                                </Row>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowViewModal(false)}>Close</Button>
                        {selectedRequest?.status === 'pending' && uiPermissions.canUpdate && (
                            <Button
                                variant="primary"
                                onClick={() => {
                                    setShowViewModal(false);
                                    handleEditClick(selectedRequest);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit
                            </Button>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Edit Request Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Request
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Row>
                                <Col md={6}>
                                    <SearchableDropdown
                                        label="Employee"
                                        required={true}
                                        data={employees}
                                        value={formData.employee}
                                        onChange={handleFormEmployeeChange}
                                        searchValue={formEmployeeSearch}
                                        onSearchChange={setFormEmployeeSearch}
                                        placeholder="Search and select employee..."
                                        isInvalid={!!formErrors.employee}
                                        errorMessage={formErrors.employee}
                                        getItemValue={(item) => String(getEmployeeId(item))}
                                        getItemDisplay={(item) => getEmployeeDisplayName(item)}
                                        searchFields={['full_name', 'name', 'first_name', 'last_name', 'employee_name', 'employee_id', 'username', 'email']}
                                        emptyMessage="No employees found"
                                        showSelectedConfirmation={true}
                                        enableSearch={true}
                                    />
                                </Col>
                                <Col md={6}>
                                    <SearchableDropdown
                                        label="Company"
                                        required={true}
                                        data={companies}
                                        value={formData.company}
                                        onChange={handleFormCompanyChange}
                                        searchValue={formCompanySearch}
                                        onSearchChange={setFormCompanySearch}
                                        placeholder="Search and select company..."
                                        isInvalid={!!formErrors.company}
                                        errorMessage={formErrors.company}
                                        getItemValue={(item) => String(item.id)}
                                        getItemDisplay={(item) => item.name}
                                        searchFields={['name']}
                                        emptyMessage="No companies found"
                                        showSelectedConfirmation={true}
                                        enableSearch={true}
                                    />
                                </Col>
                            </Row>
                            <Row>
                                <Col md={12}>
                                    <SearchableDropdown
                                        label="Location"
                                        required={true}
                                        data={filteredLocations}
                                        value={formData.location}
                                        onChange={handleFormLocationChange}
                                        searchValue={formLocationSearch}
                                        onSearchChange={setFormLocationSearch}
                                        placeholder={formData.company ? "Search and select location..." : "Please select a company first"}
                                        isInvalid={!!formErrors.location}
                                        errorMessage={formErrors.location}
                                        getItemValue={(item) => String(item.id)}
                                        getItemDisplay={(item) => item.name}
                                        searchFields={['name']}
                                        emptyMessage={formData.company ? "No locations found for selected company" : "Please select a company first"}
                                        showSelectedConfirmation={true}
                                        disabled={!formData.company}
                                        enableSearch={true}
                                    />
                                </Col>
                            </Row>
                            <Row>
                                <Col md={8}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Item <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="item"
                                            value={formData.item}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.item}
                                        >
                                            <option value="">Select Item</option>
                                            {items.map(item => (
                                                <option key={`item-edit-${item.id}`} value={item.id}>
                                                    {item.name} (Available: {item.quantity_available})
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">{formErrors.item}</Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Quantity <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="quantity"
                                            value={formData.quantity}
                                            onChange={handleInputChange}
                                            min="1"
                                            isInvalid={!!formErrors.quantity}
                                            placeholder="Enter quantity"
                                        />
                                        <Form.Control.Feedback type="invalid">{formErrors.quantity}</Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Priority</Form.Label>
                                        <Form.Select
                                            name="priority"
                                            value={formData.priority}
                                            onChange={handleInputChange}
                                        >
                                            <option value="low">Low</option>
                                            <option value="normal">Normal</option>
                                            <option value="high">High</option>
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Form.Group className="mb-3">
                                <Form.Label>Reason/Notes</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    name="reason"
                                    value={formData.reason}
                                    onChange={handleInputChange}
                                    placeholder="Enter reason for request (optional)"
                                />
                            </Form.Group>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowEditModal(false)}>Cancel</Button>
                        <Button variant="primary" onClick={handleUpdateRequest} disabled={submitLoading}>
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
                                    Update Request
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Delete Confirmation Modal */}
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} size="md" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:trash-bin-trash-broken" className="me-2 text-danger" />
                            Delete Request
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedRequest && (
                            <div className="text-center">
                                <div className="avatar-xl bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3">
                                    <IconifyIcon icon="solar:trash-bin-trash-broken" className="text-danger fs-48" />
                                </div>
                                <h5 className="mb-3">Delete Item Request</h5>
                                <div className="bg-light rounded p-3 mb-3">
                                    <div className="row">
                                        <div className="col-12 mb-2">
                                            <strong>Employee:</strong> {getEmployeeName(selectedRequest.employee)}
                                        </div>
                                        <div className="col-12 mb-2">
                                            <strong>Item:</strong> {getItemName(selectedRequest.item)}
                                        </div>
                                        <div className="col-12 mb-2">
                                            <strong>Quantity:</strong> {selectedRequest.quantity}
                                        </div>
                                        <div className="col-12">
                                            <strong>Status:</strong>
                                            <Badge bg={getStatusBadge(selectedRequest.status)} className="ms-2">
                                                {selectedRequest.status?.charAt(0).toUpperCase() + selectedRequest.status?.slice(1)}
                                            </Badge>
                                        </div>
                                    </div>
                                </div>
                                <div className="alert alert-warning d-flex align-items-center" role="alert">
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                    <div>
                                        <strong>Warning!</strong> This action cannot be undone. Only pending requests can be deleted.
                                    </div>
                                </div>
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
                            onClick={handleDeleteRequest}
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
                                    Delete Request
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default ItemRequestManagementPage;