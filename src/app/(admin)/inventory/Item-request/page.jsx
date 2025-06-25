'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Dropdown } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';

const ItemRequestManagementPage = () => {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000';
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // States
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
    const [showApproveModal, setShowApproveModal] = useState(false);
    const [showRejectModal, setShowRejectModal] = useState(false);
    const [showReverseModal, setShowReverseModal] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState(null);

    // Form states
    const [formData, setFormData] = useState({
        employee: '',
        item: '',
        location: '',
        quantity: '',
        reason: '',
        priority: 'normal'
    });
    const [formErrors, setFormErrors] = useState({});
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Filter states
    const [searchTerm, setSearchTerm] = useState('');
    const [employeeFilter, setEmployeeFilter] = useState('');
    const [locationFilter, setLocationFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [requestsPerPage] = useState(10);

    // Action states
    const [approveData, setApproveData] = useState({ approved_quantity: '' });
    const [rejectData, setRejectData] = useState({ rejection_reason: '' });
    const [actionLoading, setActionLoading] = useState(false);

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
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            console.log(`Employee API response status: ${response.status}`);

            if (response.ok) {
                const data = await response.json();
                console.log('Employee API response data:', data);
                const employees = Array.isArray(data) ? data : (data.employees || data.results || data.data || []);
                const activeEmployees = employees.filter(emp => emp.is_active !== false);
                setEmployees(activeEmployees);
                console.log(`Loaded ${activeEmployees.length} active employees`);
                return employees;
            } else {
                console.error(`Employee API failed with status: ${response.status}`);
                setEmployees([]);
                showAlert('Failed to load employees', 'warning');
                return [];
            }
        } catch (error) {
            console.error('Error fetching employees:', error);
            setEmployees([]);
            showAlert('Failed to load employees', 'warning');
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
                return stores.filter(store => store.is_active);
            }
            throw new Error('Failed to fetch stores');
        } catch (error) {
            console.error('Error fetching stores:', error);
            return [];
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchItems = useCallback(async () => {
        try {
            const stores = await fetchStores();
            
            if (stores.length === 0) {
                console.log('No stores found, cannot fetch items');
                setItems([]);
                return [];
            }
            
            let allItems = [];
            
            for (const store of stores) {
                try {
                    const response = await fetch(`${API_BASE_URL}/api/service_inventory/item/get-by-store/?store_id=${store.id}`, {
                        headers: {
                            'Authorization': `Bearer ${API_TOKEN}`,
                            'Content-Type': 'application/json',
                        },
                    });

                    if (response.ok) {
                        const data = await response.json();
                        const storeItems = Array.isArray(data) ? data : (data.items || data.results || data.data || []);
                        allItems = [...allItems, ...storeItems];
                    } else {
                        console.error(`Failed to fetch items for store ${store.id}: ${response.status}`);
                    }
                } catch (error) {
                    console.error(`Error fetching items for store ${store.id}:`, error);
                }
            }
            
            const availableItems = allItems.filter(item => item.is_active && item.quantity_available > 0);
            setItems(availableItems);
            console.log(`Loaded ${availableItems.length} available items from ${stores.length} stores`);
            return availableItems;
        } catch (error) {
            console.error('Error fetching items:', error);
            setItems([]);
            showAlert('Failed to load items', 'warning');
            return [];
        }
    }, [API_BASE_URL, API_TOKEN, showAlert, fetchStores]);

    const fetchLocations = useCallback(async () => {
        try {
            let response = await fetch(`${API_BASE_URL}/api/business_company/comapny-location/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.status === 404) {
                console.log('Trying alternative location endpoint...');
                response = await fetch(`${API_BASE_URL}/api/human_resource/company-location/get-all-locations/`, {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                });
            }

            if (response.status === 404) {
                console.log('Trying another alternative location endpoint...');
                response = await fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                });
            }

            if (response.ok) {
                const data = await response.json();
                const locations = Array.isArray(data) ? data : (data.locations || data.results || data.data || []);
                setLocations(locations.filter(loc => loc.is_active !== false));
                return locations;
            } else {
                console.error(`Location API responded with status: ${response.status}`);
                setLocations([]);
                showAlert('Failed to load locations - please check the location API endpoint', 'warning');
                return [];
            }
        } catch (error) {
            console.error('Error fetching locations:', error);
            setLocations([]);
            showAlert('Failed to load locations', 'warning');
            return [];
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchRequests = useCallback(async () => {
        try {
            let url = `${API_BASE_URL}/api/service_inventory/item-request/get-all-requests/`;
            
            const params = new URLSearchParams();
            if (employeeFilter) params.append('employee_id', employeeFilter);
            if (locationFilter) params.append('location_id', locationFilter);
            if (statusFilter) params.append('status', statusFilter);
            
            if (params.toString()) {
                url += '?' + params.toString();
            }

            const response = await fetch(url, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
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
            console.error('Error fetching requests:', error);
            showAlert('Failed to fetch requests', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, employeeFilter, locationFilter, statusFilter, showAlert]);

    const fetchInitialData = useCallback(async () => {
        try {
            setLoading(true);
            await Promise.all([fetchEmployees(), fetchLocations()]);
            await fetchItems();
            await fetchRequests();
        } catch (error) {
            console.error('Error fetching initial data:', error);
            showAlert('Failed to load data', 'danger');
        } finally {
            setLoading(false);
        }
    }, [fetchEmployees, fetchItems, fetchLocations, fetchRequests, showAlert]);

    // Effects
    useEffect(() => {
        fetchInitialData();
    }, [fetchInitialData]);

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (!loading) {
                fetchRequests();
            }
        }, 500);
        return () => clearTimeout(timeoutId);
    }, [employeeFilter, locationFilter, statusFilter, fetchRequests, loading]);

    // Form Functions
    const resetForm = () => {
        setFormData({
            employee: '',
            item: '',
            location: '',
            quantity: '',
            reason: '',
            priority: 'normal'
        });
        setFormErrors({});
        setSelectedRequest(null);
    };

    const resetActionData = () => {
        setApproveData({ approved_quantity: '' });
        setRejectData({ rejection_reason: '' });
    };

    const validateForm = () => {
        const errors = {};
        
        if (!formData.employee) {
            errors.employee = 'Employee is required';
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

    // CRUD Operations
    const handleCreateRequest = async () => {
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

            console.log('Create request submit data:', submitData);

            const response = await fetch(`${API_BASE_URL}/api/service_inventory/item-request/create-request/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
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
            console.error('Create request error:', error);
            showAlert('Failed to create request', 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleUpdateRequest = async () => {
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

            console.log('Update request submit data:', submitData);

            const response = await fetch(`${API_BASE_URL}/api/service_inventory/item-request/${selectedRequest.id}/update-request/`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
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
            console.error('Update request error:', error);
            showAlert('Failed to update request', 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleApproveRequest = async () => {
        if (!approveData.approved_quantity) {
            showAlert('Approved quantity is required', 'danger');
            return;
        }

        setActionLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_inventory/item-request/${selectedRequest.id}/approve-and-assign/`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(approveData),
            });

            const data = await response.json();

            if (response.ok && data.success) {
                setShowApproveModal(false);
                resetActionData();
                await fetchRequests();
                showAlert(data.message || 'Request approved successfully!', 'success');
            } else {
                showAlert(data.error || 'Failed to approve request', 'danger');
            }
        } catch (error) {
            console.error('Approve request error:', error);
            showAlert('Failed to approve request', 'danger');
        } finally {
            setActionLoading(false);
        }
    };

    const handleRejectRequest = async () => {
        setActionLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_inventory/item-request/${selectedRequest.id}/reject-request/`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(rejectData),
            });

            const data = await response.json();

            if (response.ok && data.success) {
                setShowRejectModal(false);
                resetActionData();
                await fetchRequests();
                showAlert('Request rejected successfully!', 'success');
            } else {
                showAlert(data.error || 'Failed to reject request', 'danger');
            }
        } catch (error) {
            console.error('Reject request error:', error);
            showAlert('Failed to reject request', 'danger');
        } finally {
            setActionLoading(false);
        }
    };

    const handleReverseApproval = async () => {
        setActionLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_inventory/item-request/${selectedRequest.id}/reverse-approval/`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            const data = await response.json();

            if (response.ok && data.success) {
                setShowReverseModal(false);
                await fetchRequests();
                showAlert(data.message || 'Approval reversed successfully!', 'success');
            } else {
                showAlert(data.error || 'Failed to reverse approval', 'danger');
            }
        } catch (error) {
            console.error('Reverse approval error:', error);
            showAlert('Failed to reverse approval', 'danger');
        } finally {
            setActionLoading(false);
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
        setFormData({
            employee: request.employee || '',
            item: request.item || '',
            location: request.location || '',
            quantity: request.quantity?.toString() || '',
            reason: request.reason || '',
            priority: request.priority || 'normal'
        });
        setShowEditModal(true);
    };

    const handleApproveClick = (request) => {
        setSelectedRequest(request);
        setApproveData({ approved_quantity: request.quantity?.toString() || '' });
        setShowApproveModal(true);
    };

    const handleRejectClick = (request) => {
        setSelectedRequest(request);
        setRejectData({ rejection_reason: '' });
        setShowRejectModal(true);
    };

    const handleReverseClick = (request) => {
        setSelectedRequest(request);
        setShowReverseModal(true);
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
        if (!employee) return `Employee #${employeeId}`;
        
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
        return `Employee #${empId}`;
    };

    const getItemName = (itemId) => {
        const item = items.find(itm => itm.id === itemId);
        return item ? item.name : itemId;
    };

    const getLocationName = (locationId) => {
        const location = locations.find(loc => loc.id === locationId);
        return location ? location.name : locationId;
    };

    const getItemDetails = (itemId) => {
        return items.find(itm => itm.id === itemId);
    };

    // Filtering
    const filteredRequests = useMemo(() => {
        return requests.filter(request => {
            const matchesSearch = searchTerm === '' ||
                getEmployeeName(request.employee).toLowerCase().includes(searchTerm.toLowerCase()) ||
                getItemName(request.item).toLowerCase().includes(searchTerm.toLowerCase()) ||
                (request.reason || '').toLowerCase().includes(searchTerm.toLowerCase());

            return matchesSearch;
        });
    }, [requests, searchTerm, employees, items]);

    // Pagination
    const totalPages = Math.ceil(filteredRequests.length / requestsPerPage);
    const startIndex = (currentPage - 1) * requestsPerPage;
    const endIndex = startIndex + requestsPerPage;
    const currentRequests = filteredRequests.slice(startIndex, endIndex);

    if (loading) {
        return (
            <>
                <PageTitle subName="Inventory Management" title="Item Request Management" />

            {/* Debug Information (Development Only) */}
            {process.env.NODE_ENV === 'development' && (
                <Row>
                    <Col xl={12}>
                        <Card className="mb-3">
                            <CardHeader>
                                <h6 className="mb-0">Debug Information</h6>
                            </CardHeader>
                            <CardBody>
                                <div className="row">
                                    <div className="col-md-3">
                                        <small className="text-muted">Employees:</small>
                                        <div className="fw-bold">{employees.length} loaded</div>
                                        {employees.length > 0 && (
                                            <div className="small text-muted mt-1">
                                                Sample: {getEmployeeDisplayName(employees[0])}
                                                <br />
                                                Properties: {employees[0] ? Object.keys(employees[0]).join(', ') : 'None'}
                                            </div>
                                        )}
                                    </div>
                                    <div className="col-md-3">
                                        <small className="text-muted">Items:</small>
                                        <div className="fw-bold">{items.length} available</div>
                                        {items.length > 0 && (
                                            <div className="small text-muted mt-1">
                                                Sample: {items[0]?.name}
                                            </div>
                                        )}
                                    </div>
                                    <div className="col-md-3">
                                        <small className="text-muted">Locations:</small>
                                        <div className="fw-bold">{locations.length} loaded</div>
                                        {locations.length > 0 && (
                                            <div className="small text-muted mt-1">
                                                Sample: {locations[0]?.name}
                                            </div>
                                        )}
                                    </div>
                                    <div className="col-md-3">
                                        <small className="text-muted">Requests:</small>
                                        <div className="fw-bold">{requests.length} total</div>
                                    </div>
                                </div>
                                <div className="mt-2">
                                    <small className="text-muted">API Base URL: {API_BASE_URL}</small>
                                </div>
                                <div className="mt-1">
                                    <small className="text-muted">Token: {API_TOKEN ? 'Present' : 'Missing'}</small>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            )}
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
                                <div className="d-flex gap-2 align-items-center">
                                    <Button 
                                        variant="primary" 
                                        size="sm" 
                                        onClick={handleCreateClick}
                                    >
                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                        New Request
                                    </Button>
                                    <Badge bg="info" className="fs-12">
                                        Total: {requests.length}
                                    </Badge>
                                    <Button
                                        variant="outline-info"
                                        size="sm"
                                        onClick={() => fetchRequests()}
                                        title="Refresh Requests"
                                    >
                                        <IconifyIcon icon="solar:refresh-broken" />
                                    </Button>
                                </div>
                            </div>

                            {/* Filters */}
                            <Row className="g-3">
                                <Col md={3}>
                                    <Form.Label className="form-label">Search</Form.Label>
                                    <InputGroup>
                                        <InputGroup.Text>
                                            <IconifyIcon icon="solar:magnifer-broken" />
                                        </InputGroup.Text>
                                        <Form.Control
                                            type="text"
                                            placeholder="Search requests..."
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                        />
                                    </InputGroup>
                                </Col>
                                <Col md={3}>
                                    <Form.Label className="form-label">Employee</Form.Label>
                                    <Form.Select 
                                        value={employeeFilter} 
                                        onChange={(e) => setEmployeeFilter(e.target.value)}
                                    >
                                        <option value="">All Employees</option>
                                        {employees.map((employee, index) => {
                                            const empId = getEmployeeId(employee);
                                            return (
                                                <option key={`emp-filter-${empId}-${index}`} value={empId}>
                                                    {getEmployeeDisplayName(employee)}
                                                </option>
                                            );
                                        })}
                                    </Form.Select>
                                </Col>
                                <Col md={2}>
                                    <Form.Label className="form-label">Location</Form.Label>
                                    <Form.Select 
                                        value={locationFilter} 
                                        onChange={(e) => setLocationFilter(e.target.value)}
                                    >
                                        <option value="">All Locations</option>
                                        {locations.map(location => (
                                            <option key={`loc-filter-${location.id}`} value={location.id}>
                                                {location.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Col>
                                <Col md={2}>
                                    <Form.Label className="form-label">Status</Form.Label>
                                    <Form.Select 
                                        value={statusFilter} 
                                        onChange={(e) => setStatusFilter(e.target.value)}
                                    >
                                        <option value="">All Status</option>
                                        <option value="pending">Pending</option>
                                        <option value="approved">Approved</option>
                                        <option value="rejected">Rejected</option>
                                    </Form.Select>
                                </Col>
                                <Col md={2}>
                                    <Form.Label className="form-label">&nbsp;</Form.Label>
                                    <Button
                                        variant="outline-secondary"
                                        className="w-100"
                                        onClick={() => {
                                            setSearchTerm('');
                                            setEmployeeFilter('');
                                            setLocationFilter('');
                                            setStatusFilter('');
                                            setCurrentPage(1);
                                        }}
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
                                        {searchTerm || employeeFilter || locationFilter || statusFilter ? 
                                            'No requests match your search criteria' : 
                                            'Get started by creating your first item request'
                                        }
                                    </p>
                                    {!searchTerm && !employeeFilter && !locationFilter && !statusFilter && (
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
                                                <th style={{ width: '150px' }}>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {currentRequests.map((request, idx) => (
                                                <tr key={request.id || idx}>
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
                                                            <Button
                                                                variant="soft-primary"
                                                                size="sm"
                                                                title="Edit"
                                                                onClick={() => handleEditClick(request)}
                                                            >
                                                                <IconifyIcon icon="solar:pen-2-broken" className="fs-16" />
                                                            </Button>
                                                            {request.status === 'pending' && (
                                                                <>
                                                                    <Button
                                                                        variant="soft-success"
                                                                        size="sm"
                                                                        title="Approve"
                                                                        onClick={() => handleApproveClick(request)}
                                                                    >
                                                                        <IconifyIcon icon="solar:check-circle-broken" className="fs-16" />
                                                                    </Button>
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        title="Reject"
                                                                        onClick={() => handleRejectClick(request)}
                                                                    >
                                                                        <IconifyIcon icon="solar:close-circle-broken" className="fs-16" />
                                                                    </Button>
                                                                </>
                                                            )}
                                                            {request.status === 'approved' && (
                                                                <Button
                                                                    variant="soft-warning"
                                                                    size="sm"
                                                                    title="Reverse Approval"
                                                                    onClick={() => handleReverseClick(request)}
                                                                >
                                                                    <IconifyIcon icon="solar:undo-left-broken" className="fs-16" />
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
                                                    <li key={`page-${pageNum}`} className={`page-item ${currentPage === pageNum ? 'active' : ''}`}>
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
                                <Form.Group className="mb-3">
                                    <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="employee"
                                        value={formData.employee}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.employee}
                                    >
                                        <option value="">Select Employee</option>
                                        {employees.map((employee, index) => {
                                            const empId = getEmployeeId(employee);
                                            return (
                                                <option key={`emp-create-${empId}-${index}`} value={empId}>
                                                    {getEmployeeDisplayName(employee)}
                                                </option>
                                            );
                                        })}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">{formErrors.employee}</Form.Control.Feedback>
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
                                    >
                                        <option value="">Select Location</option>
                                        {locations.map(location => (
                                            <option key={`loc-create-${location.id}`} value={location.id}>
                                                {location.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">{formErrors.location}</Form.Control.Feedback>
                                </Form.Group>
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
                    {selectedRequest?.status === 'pending' && (
                        <div className="d-flex gap-2">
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
                            <Button
                                variant="success"
                                onClick={() => {
                                    setShowViewModal(false);
                                    handleApproveClick(selectedRequest);
                                }}
                            >
                                <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                Approve
                            </Button>
                        </div>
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
                                <Form.Group className="mb-3">
                                    <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="employee"
                                        value={formData.employee}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.employee}
                                    >
                                        <option value="">Select Employee</option>
                                        {employees.map((employee, index) => {
                                            const empId = getEmployeeId(employee);
                                            return (
                                                <option key={`emp-edit-${empId}-${index}`} value={empId}>
                                                    {getEmployeeDisplayName(employee)}
                                                </option>
                                            );
                                        })}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">{formErrors.employee}</Form.Control.Feedback>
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
                                    >
                                        <option value="">Select Location</option>
                                        {locations.map(location => (
                                            <option key={`loc-edit-${location.id}`} value={location.id}>
                                                {location.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">{formErrors.location}</Form.Control.Feedback>
                                </Form.Group>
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

            {/* Approve Request Modal */}
            <Modal show={showApproveModal} onHide={() => setShowApproveModal(false)} size="md" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:check-circle-broken" className="me-2 text-success" />
                        Approve Request
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedRequest && (
                        <div className="text-center">
                            <div className="avatar-xl bg-success bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3">
                                <IconifyIcon icon="solar:check-circle-broken" className="text-success fs-48" />
                            </div>
                            <h5 className="mb-3">Approve Item Request</h5>
                            <div className="bg-light rounded p-3 mb-3">
                                <div className="row">
                                    <div className="col-12 mb-2">
                                        <strong>Employee:</strong> {getEmployeeName(selectedRequest.employee)}
                                    </div>
                                    <div className="col-12 mb-2">
                                        <strong>Item:</strong> {getItemName(selectedRequest.item)}
                                    </div>
                                    <div className="col-12">
                                        <strong>Requested Quantity:</strong> {selectedRequest.quantity}
                                    </div>
                                </div>
                            </div>
                            <Form.Group className="mb-3">
                                <Form.Label>Approved Quantity <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="number"
                                    value={approveData.approved_quantity}
                                    onChange={(e) => setApproveData({ ...approveData, approved_quantity: e.target.value })}
                                    min="1"
                                    max={selectedRequest.quantity}
                                    placeholder="Enter approved quantity"
                                />
                                <Form.Text className="text-muted">
                                    Maximum: {Math.min(selectedRequest.quantity, getItemDetails(selectedRequest.item)?.quantity_available || 0)}
                                </Form.Text>
                            </Form.Group>
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button 
                        variant="secondary" 
                        onClick={() => setShowApproveModal(false)}
                        disabled={actionLoading}
                    >
                        Cancel
                    </Button>
                    <Button 
                        variant="success" 
                        onClick={handleApproveRequest} 
                        disabled={actionLoading}
                    >
                        {actionLoading ? (
                            <>
                                <div className="spinner-border spinner-border-sm me-2" role="status">
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                Approving...
                            </>
                        ) : (
                            <>
                                <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                Approve & Assign
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Reject Request Modal */}
            <Modal show={showRejectModal} onHide={() => setShowRejectModal(false)} size="md" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:close-circle-broken" className="me-2 text-danger" />
                        Reject Request
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedRequest && (
                        <div className="text-center">
                            <div className="avatar-xl bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3">
                                <IconifyIcon icon="solar:close-circle-broken" className="text-danger fs-48" />
                            </div>
                            <h5 className="mb-3">Reject Item Request</h5>
                            <div className="bg-light rounded p-3 mb-3">
                                <div className="row">
                                    <div className="col-12 mb-2">
                                        <strong>Employee:</strong> {getEmployeeName(selectedRequest.employee)}
                                    </div>
                                    <div className="col-12 mb-2">
                                        <strong>Item:</strong> {getItemName(selectedRequest.item)}
                                    </div>
                                    <div className="col-12">
                                        <strong>Quantity:</strong> {selectedRequest.quantity}
                                    </div>
                                </div>
                            </div>
                            <Form.Group className="mb-3">
                                <Form.Label>Rejection Reason</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    value={rejectData.rejection_reason}
                                    onChange={(e) => setRejectData({ ...rejectData, rejection_reason: e.target.value })}
                                    placeholder="Enter reason for rejection (optional)"
                                />
                            </Form.Group>
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button 
                        variant="secondary" 
                        onClick={() => setShowRejectModal(false)}
                        disabled={actionLoading}
                    >
                        Cancel
                    </Button>
                    <Button 
                        variant="danger" 
                        onClick={handleRejectRequest} 
                        disabled={actionLoading}
                    >
                        {actionLoading ? (
                            <>
                                <div className="spinner-border spinner-border-sm me-2" role="status">
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                Rejecting...
                            </>
                        ) : (
                            <>
                                <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                                Reject Request
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Reverse Approval Modal */}
            <Modal show={showReverseModal} onHide={() => setShowReverseModal(false)} size="md" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:undo-left-broken" className="me-2 text-warning" />
                        Reverse Approval
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedRequest && (
                        <div className="text-center">
                            <div className="avatar-xl bg-warning bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3">
                                <IconifyIcon icon="solar:undo-left-broken" className="text-warning fs-48" />
                            </div>
                            <h5 className="mb-3">Reverse Approval</h5>
                            <div className="bg-light rounded p-3 mb-3">
                                <div className="row">
                                    <div className="col-12 mb-2">
                                        <strong>Employee:</strong> {getEmployeeName(selectedRequest.employee)}
                                    </div>
                                    <div className="col-12 mb-2">
                                        <strong>Item:</strong> {getItemName(selectedRequest.item)}
                                    </div>
                                    <div className="col-12">
                                        <strong>Approved Quantity:</strong> {selectedRequest.quantity}
                                    </div>
                                </div>
                            </div>
                            <p className="text-muted mb-0">
                                <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                This will reverse the approval and return the items to inventory. Any assignments will be deleted.
                            </p>
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button 
                        variant="secondary" 
                        onClick={() => setShowReverseModal(false)}
                        disabled={actionLoading}
                    >
                        Cancel
                    </Button>
                    <Button 
                        variant="warning" 
                        onClick={handleReverseApproval} 
                        disabled={actionLoading}
                    >
                        {actionLoading ? (
                            <>
                                <div className="spinner-border spinner-border-sm me-2" role="status">
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                Reversing...
                            </>
                        ) : (
                            <>
                                <IconifyIcon icon="solar:undo-left-broken" className="me-1" />
                                Reverse Approval
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>
        </>
    );
};

export default ItemRequestManagementPage;