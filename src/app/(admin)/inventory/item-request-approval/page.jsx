'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import SearchableDropdown from '@/components/SearchableDropdown';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';

const ItemRequestApprovalPage = () => {
    const API_BASE_URL = BaseURL;
    const [apiToken, setApiToken] = useState('');

    useEffect(() => {
        if (typeof window !== 'undefined') {
            const token = localStorage.getItem('access_token') || '';
            setApiToken(token);
        }
    }, []);

    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('item-request-approval', ['view', 'approve', 'reject', 'reverse']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canApprove: hasPermission('approve'),
        canReject: hasPermission('reject'),
        canReverse: hasPermission('reverse'),
        canManage: hasAnyPermission(['approve', 'reject', 'reverse']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['approve', 'reject', 'reverse']),
        isSuperUser: isSuperUser
    }), [permissions, isSuperUser]);

    const [companyFilter, setCompanyFilter] = useState('');
    const [companies, setCompanies] = useState([]);
    const [companyFilterSearch, setCompanyFilterSearch] = useState('');

    // States
    const [requests, setRequests] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [items, setItems] = useState([]);
    const [locations, setLocations] = useState([]);
    const [loading, setLoading] = useState(true);

    // Modal states
    const [showViewModal, setShowViewModal] = useState(false);
    const [showApproveModal, setShowApproveModal] = useState(false);
    const [showRejectModal, setShowRejectModal] = useState(false);
    const [showReverseModal, setShowReverseModal] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState(null);

    // Alert state
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Filter states
    const [searchTerm, setSearchTerm] = useState('');
    const [employeeFilter, setEmployeeFilter] = useState('');
    const [locationFilter, setLocationFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [requestsPerPage] = useState(10);

    // Search states for filters
    const [employeeFilterSearch, setEmployeeFilterSearch] = useState('');
    const [locationFilterSearch, setLocationFilterSearch] = useState('');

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
        if (!apiToken) return [];
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${apiToken}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                const employees = Array.isArray(data) ? data : (data.employees || data.results || data.data || []);
                const activeEmployees = employees.filter(emp => emp.is_active !== false);
                setEmployees(activeEmployees);
                return employees;
            } else {
                setEmployees([]);
                return [];
            }
        } catch (error) {
            // console.error('Error fetching employees:', error);
            setEmployees([]);
            return [];
        }
    }, [API_BASE_URL, apiToken]);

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

    const fetchStores = useCallback(async () => {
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
        try {
            const stores = await fetchStores();

            if (stores.length === 0) {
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
                    }
                } catch (error) {
                    // console.error(`Error fetching items for store ${store.id}:`, error);
                }
            }

            const availableItems = allItems.filter(item => item.is_active);
            setItems(availableItems);
            return availableItems;
        } catch (error) {
            // console.error('Error fetching items:', error);
            setItems([]);
            return [];
        }
    }, [API_BASE_URL, apiToken, fetchStores]);

    const fetchLocations = useCallback(async () => {
        try {
            let response = await fetch(`${API_BASE_URL}/api/business_company/comapny-location/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${apiToken}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.status === 404) {
                response = await fetch(`${API_BASE_URL}/api/human_resource/company-location/get-all-locations/`, {
                    headers: {
                        'Authorization': `Bearer ${apiToken}`,
                        'Content-Type': 'application/json',
                    },
                });
            }

            if (response.status === 404) {
                response = await fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, {
                    headers: {
                        'Authorization': `Bearer ${apiToken}`,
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
                setLocations([]);
                return [];
            }
        } catch (error) {
            // console.error('Error fetching locations:', error);
            setLocations([]);
            return [];
        }
    }, [API_BASE_URL, apiToken]);

    const fetchRequests = useCallback(async () => {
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

    const fetchInitialData = useCallback(async () => {
        if (!apiToken) return;

        try {
            setLoading(true);
            await Promise.all([fetchCompanies(), fetchEmployees(), fetchLocations()]);
            await fetchItems();
            await fetchRequests();
        } catch (error) {
            // console.error('Error fetching initial data:', error);
            showAlert('Failed to load data', 'danger');
        } finally {
            setLoading(false);
        }
    }, [fetchCompanies, fetchEmployees, fetchItems, fetchLocations, fetchRequests, showAlert, apiToken]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            // console.log('✅ User has view permission, loading initial data...');
            fetchInitialData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            // console.log('❌ User does not have view permission, skipping data load');
            setLoading(false);
        }
    }, [fetchInitialData, permissionsLoading, uiPermissions.canView]);

    const handleCompanyFilterChange = (companyId, companyItem) => {
        setCompanyFilter(companyId || '');
        setLocationFilter(''); // Reset location when company changes
        setLocationFilterSearch('');
        setCurrentPage(1);
    };

    const filteredLocationsForFilter = useMemo(() => {
        if (!companyFilter) return locations;
        return locations.filter(loc =>
            (loc.company_id || loc.company) == companyFilter
        );
    }, [locations, companyFilter]);

    const resetActionData = () => {
        setApproveData({ approved_quantity: '' });
        setRejectData({ rejection_reason: '' });
    };

    // Handle employee filter change
    const handleEmployeeFilterChange = (employeeId, employeeItem) => {
        setEmployeeFilter(employeeId);
        setCurrentPage(1);
    };

    // Handle location filter change
    const handleLocationFilterChange = (locationId, locationItem) => {
        setLocationFilter(locationId);
        setCurrentPage(1);
    };

    // Approval Operations
    const handleApproveRequest = async () => {
        if (!uiPermissions.canApprove) {
            showAlert('You do not have permission to approve item requests', 'warning');
            return;
        }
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
                    'Authorization': `Bearer ${apiToken}`,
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
            // console.error('Approve request error:', error);
            showAlert('Failed to approve request', 'danger');
        } finally {
            setActionLoading(false);
        }
    };

    const handleRejectRequest = async () => {
        if (!uiPermissions.canReject) {
            showAlert('You do not have permission to reject item requests', 'warning');
            return;
        }
        setActionLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_inventory/item-request/${selectedRequest.id}/reject-request/`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiToken}`,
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
            // console.error('Reject request error:', error);
            showAlert('Failed to reject request', 'danger');
        } finally {
            setActionLoading(false);
        }
    };

    const handleReverseApproval = async () => {
        if (!uiPermissions.canReverse) {
            showAlert('You do not have permission to reverse item requests', 'warning');
            return;
        }
        setActionLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_inventory/item-request/${selectedRequest.id}/reverse-approval/`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiToken}`,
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
            // console.error('Reverse approval error:', error);
            showAlert('Failed to reverse approval', 'danger');
        } finally {
            setActionLoading(false);
        }
    };

    // Modal Handlers
    const handleViewClick = (request) => {
        setSelectedRequest(request);
        setShowViewModal(true);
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
        return item ? item.name : itemId;
    };

    const getLocationName = (locationId) => {
        const location = locations.find(loc => loc.id === locationId);
        return location ? location.name : locationId;
    };

    const getItemDetails = (itemId) => {
        return items.find(itm => itm.id === itemId);
    };

    // Filtering - Focus on pending and approved requests for approval workflow
    const filteredRequests = useMemo(() => {
        return requests.filter(request => {
            const matchesSearch = searchTerm === '' ||
                getEmployeeName(request.employee).toLowerCase().includes(searchTerm.toLowerCase()) ||
                getItemName(request.item).toLowerCase().includes(searchTerm.toLowerCase()) ||
                (request.reason || '').toLowerCase().includes(searchTerm.toLowerCase());

            const matchesEmployee = employeeFilter === '' ||
                String(request.employee) === String(employeeFilter);

            const matchesLocation = locationFilter === '' ||
                String(request.location) === String(locationFilter);

            // Add company filter logic
            const matchesCompany = companyFilter === '' || (() => {
                const requestLocation = locations.find(loc => loc.id === request.location);
                if (!requestLocation) return false;
                const requestCompanyId = requestLocation.company_id || requestLocation.company;
                return String(requestCompanyId) === String(companyFilter);
            })();

            return matchesSearch && matchesEmployee && matchesLocation && matchesCompany;
        });
    }, [requests, searchTerm, employeeFilter, locationFilter, companyFilter, employees, items, locations]);

    // Pagination
    const totalPages = Math.ceil(filteredRequests.length / requestsPerPage);
    const startIndex = (currentPage - 1) * requestsPerPage;
    const endIndex = startIndex + requestsPerPage;
    const currentRequests = filteredRequests.slice(startIndex, endIndex);

    // Get statistics for pending and approved requests
    const pendingRequests = requests.filter(req => req.status === 'pending').length;
    const approvedRequests = requests.filter(req => req.status === 'approved').length;
    const rejectedRequests = requests.filter(req => req.status === 'rejected').length;

    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Inventory Management" title="Item Request Approval" />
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
                <PageTitle subName="Inventory Management" title="Item Request Approval" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading approval data...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="item-request-approval" requiredAction="view">
            <>
                <PageTitle subName="Inventory Management" title="Item Request Approval" />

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

                {/* Statistics Cards */}
                <Row className="mb-3">
                    <Col md={3}>
                        <Card className="bg-warning bg-opacity-10 border-warning">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:clock-circle-broken" className="fs-48 text-warning mb-2" />
                                <h4 className="text-warning">{pendingRequests}</h4>
                                <p className="text-muted mb-0">Pending Approval</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="bg-success bg-opacity-10 border-success">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:check-circle-broken" className="fs-48 text-success mb-2" />
                                <h4 className="text-success">{approvedRequests}</h4>
                                <p className="text-muted mb-0">Approved</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="bg-danger bg-opacity-10 border-danger">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:close-circle-broken" className="fs-48 text-danger mb-2" />
                                <h4 className="text-danger">{rejectedRequests}</h4>
                                <p className="text-muted mb-0">Rejected</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="bg-info bg-opacity-10 border-info">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:document-broken" className="fs-48 text-info mb-2" />
                                <h4 className="text-info">{requests.length}</h4>
                                <p className="text-muted mb-0">Total Requests</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader className="border-bottom">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <CardTitle as={'h4'} className="mb-0">Item Request Approval</CardTitle>
                                </div>

                                <Row className="g-3">
                                    <Col md={3}>
                                        <SearchableDropdown
                                            label="Filter by Employee ID"
                                            data={employees}
                                            value={employeeFilter}
                                            onChange={handleEmployeeFilterChange}
                                            searchValue={employeeFilterSearch}
                                            onSearchChange={setEmployeeFilterSearch}
                                            placeholder="All Employees"
                                            emptyMessage="No employees found"
                                            getItemValue={(item) => String(getEmployeeId(item))}
                                            getItemDisplay={(item) => getEmployeeDisplayName(item)}
                                            searchFields={['full_name', 'name', 'first_name', 'last_name', 'employee_name', 'employee_id', 'username', 'email']}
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
                                            emptyMessage="No companies found"
                                            getItemValue={(item) => String(item.id)}
                                            getItemDisplay={(item) => item.name}
                                            searchFields={['name']}
                                            allowClear={true}
                                            enableSearch={true}
                                        />
                                    </Col>
                                    <Col md={2}>
                                        <SearchableDropdown
                                            label="Filter by Location"
                                            data={filteredLocationsForFilter}
                                            value={locationFilter}
                                            onChange={handleLocationFilterChange}
                                            searchValue={locationFilterSearch}
                                            onSearchChange={setLocationFilterSearch}
                                            placeholder={companyFilter ? "All Locations" : "Select company first"}
                                            emptyMessage={companyFilter ? "No locations found" : "Please select a company first"}
                                            getItemValue={(item) => String(item.id)}
                                            getItemDisplay={(item) => item.name}
                                            searchFields={['name']}
                                            allowClear={true}
                                            disabled={!companyFilter}
                                            enableSearch={true}
                                        />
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
                                                setCompanyFilter('');
                                                setStatusFilter('');
                                                setEmployeeFilterSearch('');
                                                setLocationFilterSearch('');
                                                setCompanyFilterSearch('');
                                                setCurrentPage(1);
                                            }}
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
                                            {searchTerm || employeeFilter || locationFilter || statusFilter ?
                                                'No requests match your search criteria' :
                                                'No requests available for approval'
                                            }
                                        </p>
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
                                                    <tr key={`approval-${request.id}-${idx}`}>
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
                                                                        {uiPermissions.canApprove && (
                                                                            <Button
                                                                                variant="soft-success"
                                                                                size="sm"
                                                                                title="Approve"
                                                                                onClick={() => handleApproveClick(request)}
                                                                            >
                                                                                <IconifyIcon icon="solar:check-circle-broken" className="fs-16" />
                                                                            </Button>
                                                                        )}
                                                                        {uiPermissions.canReject && (
                                                                            <Button
                                                                                variant="soft-danger"
                                                                                size="sm"
                                                                                title="Reject"
                                                                                onClick={() => handleRejectClick(request)}
                                                                            >
                                                                                <IconifyIcon icon="solar:close-circle-broken" className="fs-16" />
                                                                            </Button>
                                                                        )}
                                                                    </>
                                                                )}
                                                                {request.status === 'approved' && uiPermissions.canReverse && (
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
                                                        <li key={`approval-page-${pageNum}`} className={`page-item ${currentPage === pageNum ? 'active' : ''}`}>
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
                                {uiPermissions.canApprove && (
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
                                )}
                                {uiPermissions.canReject && (
                                    <Button
                                        variant="danger"
                                        onClick={() => {
                                            setShowViewModal(false);
                                            handleRejectClick(selectedRequest);
                                        }}
                                    >
                                        <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                                        Reject
                                    </Button>
                                )}
                            </div>
                        )}
                        {selectedRequest?.status === 'approved' && uiPermissions.canReverse && (
                            <Button
                                variant="warning"
                                onClick={() => {
                                    setShowViewModal(false);
                                    handleReverseClick(selectedRequest);
                                }}
                            >
                                <IconifyIcon icon="solar:undo-left-broken" className="me-1" />
                                Reverse Approval
                            </Button>
                        )}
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
        </PageAccessGuard>
    );
};

export default ItemRequestApprovalPage;