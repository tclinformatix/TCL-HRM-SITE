'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Tab, Tabs } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';

const LeaveApprovalManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // Cache refs for API data
    const employeesCache = useRef(null);
    const initialDataFetched = useRef(false);

    // Enhanced loading states
    const [loadingStates, setLoadingStates] = useState({
        initial: true,
        employees: false,
        approvals: false,
        pendingApprovals: false
    });

    const [approvals, setApprovals] = useState([]);
    const [pendingApprovals, setPendingApprovals] = useState([]);
    const [employees, setEmployees] = useState([]);

    const [activeTab, setActiveTab] = useState('all');
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [employeeFilter, setEmployeeFilter] = useState('');
    const [leaveTypeFilter, setLeaveTypeFilter] = useState('');
    const [layerFilter, setLayerFilter] = useState('');

    // Search states for filters
    const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');
    const [leaveTypeSearchTerm, setLeaveTypeSearchTerm] = useState('');
    const [showEmployeeDropdown, setShowEmployeeDropdown] = useState(false);
    const [showLeaveTypeDropdown, setShowLeaveTypeDropdown] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);
    // Modal states
    const [showApproveModal, setShowApproveModal] = useState(false);
    const [showRejectModal, setShowRejectModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);

    // Form states
    const [selectedApproval, setSelectedApproval] = useState(null);
    const [comments, setComments] = useState('');
    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('leave-approval', ['view', 'approve', 'reject']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canApprove: hasPermission('approve'),
        canReject: hasPermission('reject'),
        canManage: hasAnyPermission(['approve', 'reject']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['approve', 'reject']),
        isSuperUser: isSuperUser
    }), [permissions, isSuperUser]);

    // Optimized loading state setter
    const updateLoadingState = useCallback((key, value) => {
        setLoadingStates(prev => ({ ...prev, [key]: value }));
    }, []);

    // Optimized alert function
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    // Helper function to safely get nested values
    const safeGet = useCallback((obj, path, defaultValue = 'N/A') => {
        try {
            const value = path.split('.').reduce((current, key) => current?.[key], obj);
            return value !== null && value !== undefined ? value : defaultValue;
        } catch {
            return defaultValue;
        }
    }, []);

    // Optimized employees fetching with caching
    const fetchEmployees = useCallback(async () => {
        if (employeesCache.current) {
            setEmployees(employeesCache.current);
            return employeesCache.current;
        }

        try {
            updateLoadingState('employees', true);
            console.log('Fetching employees...');

            const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                let employees = [];
                if (Array.isArray(data)) {
                    employees = data;
                } else if (data.results && Array.isArray(data.results)) {
                    employees = data.results;
                } else if (data.data && Array.isArray(data.data)) {
                    employees = data.data;
                }
                employeesCache.current = employees;
                setEmployees(employees);
                console.log('Employees fetched:', employees.length, 'employees');
                return employees;
            }
            throw new Error('Failed to fetch employees');
        } catch (error) {
            console.error('Error fetching employees:', error);
            showAlert('Failed to load employees', 'danger');
            const fallbackData = [];
            setEmployees(fallbackData);
            return fallbackData;
        } finally {
            updateLoadingState('employees', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    // Optimized approvals fetching
    const fetchApprovals = useCallback(async () => {
        try {
            updateLoadingState('approvals', true);
            console.log('Fetching all approvals...');

            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/approvals/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                const approvalList = Array.isArray(data) ? data : (data.results || data.data || []);
                setApprovals(approvalList);
                console.log('All approvals fetched:', approvalList.length, 'approvals');
            } else {
                throw new Error('Failed to fetch leave approvals');
            }
        } catch (error) {
            console.error('Error fetching approvals:', error);
            showAlert('Failed to fetch leave approvals', 'danger');
        } finally {
            updateLoadingState('approvals', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    // Optimized pending approvals fetching
    const fetchPendingApprovals = useCallback(async () => {
        try {
            updateLoadingState('pendingApprovals', true);
            console.log('Fetching pending approvals...');

            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/approvals/pending-approvals/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                const pendingList = Array.isArray(data) ? data : (data.results || data.data || []);
                setPendingApprovals(pendingList);
                console.log('Pending approvals fetched:', pendingList.length, 'pending approvals');
            } else {
                throw new Error('Failed to fetch pending approvals');
            }
        } catch (error) {
            console.error('Error fetching pending approvals:', error);
            showAlert('Failed to fetch pending approvals', 'danger');
        } finally {
            updateLoadingState('pendingApprovals', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    // Unified initial data fetching
    const fetchInitialData = useCallback(async () => {
        if (initialDataFetched.current) {
            console.log('Initial data already fetched, skipping...');
            return;
        }

        try {
            console.log('Starting initial data fetch...');
            updateLoadingState('initial', true);
            initialDataFetched.current = true;

            // Fetch all data in parallel
            await Promise.all([
                fetchEmployees(),
                fetchApprovals(),
                fetchPendingApprovals()
            ]);

            console.log('Initial data fetch completed successfully');
        } catch (error) {
            console.error('Error fetching initial data:', error);
            showAlert('Failed to load initial data', 'danger');
            initialDataFetched.current = false;
        } finally {
            updateLoadingState('initial', false);
        }
    }, [fetchEmployees, fetchApprovals, fetchPendingApprovals, updateLoadingState, showAlert]);

    // Initial data loading
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            console.log('✅ User has view permission, loading initial data...');
            fetchInitialData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            console.log('❌ User does not have view permission, skipping data load');
            updateLoadingState('initial', false);
        }
    }, [permissionsLoading, uiPermissions.canView]);

    // API Functions
    const approveRequest = async (approvalId, comments) => {
        const response = await fetch(`${API_BASE_URL}/api/service_leave_management/approvals/${approvalId}/approve/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify({ comments: comments || 'Approved' }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Failed to approve request');
        }

        return response.json();
    };

    const rejectRequest = async (approvalId, comments) => {
        const response = await fetch(`${API_BASE_URL}/api/service_leave_management/approvals/${approvalId}/reject/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify({ comments }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Failed to reject request');
        }

        return response.json();
    };

    const resetForm = () => {
        setComments('');
        setFormErrors({});
        setSelectedApproval(null);
    };

    const validateRejectForm = () => {
        const errors = {};
        if (!comments.trim()) {
            errors.comments = 'Rejection reason is required';
        }
        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // Modal Handlers
    const handleApproveClick = (approval) => {
        if (!uiPermissions.canApprove) {
            showAlert('You do not have permission to approve leave requests', 'warning');
            return;
        }
        setSelectedApproval(approval);
        setComments('');
        setFormErrors({});
        setShowApproveModal(true);
    };

    const handleRejectClick = (approval) => {
        if (!uiPermissions.canReject) {
            showAlert('You do not have permission to reject leave requests', 'warning');
            return;
        }
        setSelectedApproval(approval);
        setComments('');
        setFormErrors({});
        setShowRejectModal(true);
    };

    const handleViewClick = (approval) => {
        setSelectedApproval(approval);
        setShowViewModal(true);
    };

    // Form Handlers
    const handleApproveSubmit = async () => {
        if (!uiPermissions.canApprove) {
            showAlert('You do not have permission to approve leave requests', 'warning');
            return;
        }
        setSubmitLoading(true);
        try {
            await approveRequest(selectedApproval.id, comments);
            setShowApproveModal(false);
            resetForm();
            await fetchApprovals();
            await fetchPendingApprovals();
            showAlert('Leave request approved successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleRejectSubmit = async () => {
        if (!uiPermissions.canReject) {
            showAlert('You do not have permission to reject leave requests', 'warning');
            return;
        }
        if (!validateRejectForm()) return;

        setSubmitLoading(true);
        try {
            await rejectRequest(selectedApproval.id, comments);
            setShowRejectModal(false);
            resetForm();
            await fetchApprovals();
            await fetchPendingApprovals();
            showAlert('Leave request rejected successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    // Get current data based on active tab
    const getCurrentData = () => {
        return activeTab === 'pending' ? pendingApprovals : approvals;
    };

    // Get status badge variant
    const getStatusBadge = (status) => {
        switch (status) {
            case 'Approved':
                return 'success';
            case 'Rejected':
                return 'danger';
            case 'Pending':
                return 'warning';
            default:
                return 'secondary';
        }
    };

    // Format date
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

    // Enhanced filtered approvals
    const filteredApprovals = useMemo(() => {
        const currentData = getCurrentData();
        return currentData.filter(approval => {
            // Updated data access based on actual API structure
            const employeeName = safeGet(approval, 'leave_request_details.employee_name', '').toLowerCase();
            const employeeId = safeGet(approval, 'leave_request_details.employee_id', '').toLowerCase();
            const leaveType = safeGet(approval, 'leave_request_details.leave_type', '').toLowerCase();
            const comments = safeGet(approval, 'comments', '').toLowerCase();
            const signatoryLayer = safeGet(approval, 'signatory_layer', '');

            const matchesSearch = searchTerm === '' ||
                employeeName.includes(searchTerm.toLowerCase()) ||
                employeeId.includes(searchTerm.toLowerCase()) ||
                leaveType.includes(searchTerm.toLowerCase()) ||
                comments.includes(searchTerm.toLowerCase());

            const matchesStatus = statusFilter === '' || approval.status === statusFilter;
            const matchesEmployee = employeeFilter === '' || employeeId === employeeFilter;
            const matchesLeaveType = leaveTypeFilter === '' || safeGet(approval, 'leave_request_details.leave_type', '') === leaveTypeFilter;
            const matchesLayer = layerFilter === '' || signatoryLayer.toString() === layerFilter;

            return matchesSearch && matchesStatus && matchesEmployee && matchesLeaveType && matchesLayer;
        });
    }, [approvals, pendingApprovals, activeTab, searchTerm, statusFilter, employeeFilter, leaveTypeFilter, layerFilter, safeGet]);

    // Pagination
    const totalPages = Math.ceil(filteredApprovals.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentApprovals = filteredApprovals.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, statusFilter, activeTab, employeeFilter, leaveTypeFilter, layerFilter, employeeSearchTerm, leaveTypeSearchTerm]);

    // Clear all filters
    const clearFilters = () => {
        setSearchTerm('');
        setStatusFilter('');
        setEmployeeFilter('');
        setLeaveTypeFilter('');
        setLayerFilter('');
        setEmployeeSearchTerm('');
        setLeaveTypeSearchTerm('');
        setShowEmployeeDropdown(false);
        setShowLeaveTypeDropdown(false);
        setCurrentPage(1);
    };

    // Get unique values for filters
    const filterOptions = useMemo(() => {
        const currentData = getCurrentData();
        const leaveTypes = [...new Set(currentData.map(approval =>
            safeGet(approval, 'leave_request_details.leave_type', '')
        ).filter(Boolean))];

        const layers = [...new Set(currentData.map(approval =>
            safeGet(approval, 'signatory_layer', '')
        ).filter(Boolean))];

        return { leaveTypes, layers };
    }, [approvals, pendingApprovals, activeTab, safeGet]);

    // Filtered employees for dropdown
    const filteredEmployees = useMemo(() => {
        return employees.filter(employee => {
            const fullName = `${employee.employee_first_name || ''} ${employee.employee_last_name || ''}`.toLowerCase();
            const employeeId = (employee.employee_id || employee.id || '').toString().toLowerCase();
            const searchLower = employeeSearchTerm.toLowerCase();
            return fullName.includes(searchLower) || employeeId.includes(searchLower);
        });
    }, [employees, employeeSearchTerm]);

    // Filtered leave types for dropdown
    const filteredLeaveTypes = useMemo(() => {
        return filterOptions.leaveTypes.filter(type =>
            type.toLowerCase().includes(leaveTypeSearchTerm.toLowerCase())
        );
    }, [filterOptions.leaveTypes, leaveTypeSearchTerm]);

    // Handle employee selection
    const handleEmployeeSelect = (employee) => {
        setEmployeeFilter(employee.employee_id || employee.id);
        setEmployeeSearchTerm(`${employee.employee_first_name || ''} ${employee.employee_last_name || ''}`.trim());
        setShowEmployeeDropdown(false);
    };

    // Handle leave type selection
    const handleLeaveTypeSelect = (leaveType) => {
        setLeaveTypeFilter(leaveType);
        setLeaveTypeSearchTerm(leaveType);
        setShowLeaveTypeDropdown(false);
    };

    // Clear employee filter
    const clearEmployeeFilter = () => {
        setEmployeeFilter('');
        setEmployeeSearchTerm('');
        setShowEmployeeDropdown(false);
    };

    // Clear leave type filter
    const clearLeaveTypeFilter = () => {
        setLeaveTypeFilter('');
        setLeaveTypeSearchTerm('');
        setShowLeaveTypeDropdown(false);
    };

    // Refresh all data
    const handleRefresh = async () => {
        initialDataFetched.current = false;
        await fetchInitialData();
    };

    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Leave Management" title="Leave Approval Management" />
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

    // Show loading screen for initial load
    if (loadingStates.initial) {
        return (
            <>
                <PageTitle subName="Leave Management" title="Leave Approval Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading system data...</span>
                                </div>
                                <div className="d-flex justify-content-center gap-3 mt-3">
                                    <Badge bg={loadingStates.employees ? 'primary' : 'success'}>
                                        Employees {loadingStates.employees ? '...' : '✓'}
                                    </Badge>
                                    <Badge bg={loadingStates.approvals ? 'primary' : 'success'}>
                                        All Approvals {loadingStates.approvals ? '...' : '✓'}
                                    </Badge>
                                    <Badge bg={loadingStates.pendingApprovals ? 'primary' : 'success'}>
                                        Pending Approvals {loadingStates.pendingApprovals ? '...' : '✓'}
                                    </Badge>
                                </div>
                                <small className="text-muted d-block mt-2">
                                    Please wait while we load your data...
                                </small>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="leave-approval" requiredAction="view">
            <>
                <PageTitle subName="Leave Management" title="Leave Approval Management" />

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

                {/* Info Alert */}
                <Row>
                    <Col xl={12}>
                        <Alert variant="info" className="d-flex align-items-start">
                            <IconifyIcon icon="solar:check-circle-broken" className="me-2 mt-1" />
                            <div>
                                <strong>Leave Approval System:</strong> Review and manage leave requests from employees.
                                {uiPermissions.canManage ? (
                                    <span> You can approve or reject leave applications based on your approval authority level.</span>
                                ) : (
                                    <span></span>
                                )}
                                Use the filters to find specific requests and track approval status efficiently.
                            </div>
                        </Alert>
                    </Col>
                </Row>

                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader className="border-bottom">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <CardTitle as={'h4'} className="mb-0">Leave Approvals</CardTitle>
                                    <div className="d-flex gap-2 align-items-center">
                                        <Button
                                            variant="outline-primary"
                                            size="sm"
                                            onClick={handleRefresh}
                                            disabled={loadingStates.initial}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Refresh
                                        </Button>
                                        <Badge bg="info" className="fs-12">
                                            Total: {approvals.length}
                                        </Badge>
                                        <Badge bg="warning" className="fs-12">
                                            Pending: {pendingApprovals.length}
                                        </Badge>
                                    </div>
                                </div>

                                {/* Tabs */}
                                <Tabs
                                    activeKey={activeTab}
                                    onSelect={(k) => setActiveTab(k)}
                                    className="mb-3"
                                >
                                    <Tab
                                        eventKey="all"
                                        title={
                                            <div className="d-flex align-items-center gap-2">
                                                <IconifyIcon icon="solar:list-check-broken" />
                                                All Approvals ({approvals.length})
                                            </div>
                                        }
                                    />
                                    <Tab
                                        eventKey="pending"
                                        title={
                                            <div className="d-flex align-items-center gap-2">
                                                <IconifyIcon icon="solar:clock-circle-broken" />
                                                My Pending ({pendingApprovals.length})
                                            </div>
                                        }
                                    />
                                </Tabs>

                                {/* Enhanced Search and Filters */}
                                <Row className="g-3">
                                    <Col md={2}>
                                        <InputGroup>
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-broken" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search approvals..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={statusFilter}
                                            onChange={(e) => setStatusFilter(e.target.value)}
                                        >
                                            <option value="">All Status</option>
                                            <option value="Pending">Pending</option>
                                            <option value="Approved">Approved</option>
                                            <option value="Rejected">Rejected</option>
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        {/* Searchable Employee Filter */}
                                        <div className="position-relative">
                                            <InputGroup>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search employees..."
                                                    value={employeeSearchTerm}
                                                    onChange={(e) => {
                                                        setEmployeeSearchTerm(e.target.value);
                                                        setShowEmployeeDropdown(true);
                                                        if (!e.target.value) {
                                                            clearEmployeeFilter();
                                                        }
                                                    }}
                                                    onFocus={() => setShowEmployeeDropdown(true)}
                                                    className="pe-4"
                                                />
                                                {employeeFilter && (
                                                    <Button
                                                        variant="link"
                                                        size="sm"
                                                        className="position-absolute top-50 end-0 translate-middle-y border-0 p-1 z-3"
                                                        style={{ right: '8px' }}
                                                        onClick={clearEmployeeFilter}
                                                    >
                                                        <IconifyIcon icon="solar:close-circle-broken" className="fs-14 text-muted" />
                                                    </Button>
                                                )}
                                            </InputGroup>

                                            {/* Employee Dropdown */}
                                            {showEmployeeDropdown && (
                                                <>
                                                    <div
                                                        className="position-fixed top-0 start-0 w-100 h-100"
                                                        style={{ zIndex: 1040 }}
                                                        onClick={() => setShowEmployeeDropdown(false)}
                                                    />
                                                    <div
                                                        className="position-absolute w-100 bg-white border rounded shadow-lg mt-1"
                                                        style={{ maxHeight: '200px', overflowY: 'auto', zIndex: 1041 }}
                                                    >
                                                        {filteredEmployees.length === 0 ? (
                                                            <div className="p-3 text-muted text-center">
                                                                <small>No employees found</small>
                                                            </div>
                                                        ) : (
                                                            filteredEmployees.map((employee) => (
                                                                <div
                                                                    key={employee.employee_id || employee.id}
                                                                    className="d-flex align-items-center p-2 border-bottom cursor-pointer hover-bg-light"
                                                                    style={{ cursor: 'pointer' }}
                                                                    onClick={() => handleEmployeeSelect(employee)}
                                                                    onMouseEnter={(e) => e.target.style.backgroundColor = '#f8f9fa'}
                                                                    onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                                                                >
                                                                    <div className="avatar-xs bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-2">
                                                                        <IconifyIcon icon="solar:user-broken" className="text-primary fs-12" />
                                                                    </div>
                                                                    <div className="flex-grow-1">
                                                                        <div className="fw-medium fs-13">
                                                                            {employee.employee_first_name} {employee.employee_last_name}
                                                                        </div>
                                                                        {(employee.employee_id || employee.id) && (
                                                                            <div className="text-muted fs-11">
                                                                                ID: {employee.employee_id || employee.id}
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            ))
                                                        )}
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    </Col>
                                    <Col md={2}>
                                        {/* Searchable Leave Type Filter */}
                                        <div className="position-relative">
                                            <InputGroup>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search leave types..."
                                                    value={leaveTypeSearchTerm}
                                                    onChange={(e) => {
                                                        setLeaveTypeSearchTerm(e.target.value);
                                                        setShowLeaveTypeDropdown(true);
                                                        if (!e.target.value) {
                                                            clearLeaveTypeFilter();
                                                        }
                                                    }}
                                                    onFocus={() => setShowLeaveTypeDropdown(true)}
                                                    className="pe-4"
                                                />
                                                {leaveTypeFilter && (
                                                    <Button
                                                        variant="link"
                                                        size="sm"
                                                        className="position-absolute top-50 end-0 translate-middle-y border-0 p-1 z-3"
                                                        style={{ right: '8px' }}
                                                        onClick={clearLeaveTypeFilter}
                                                    >
                                                        <IconifyIcon icon="solar:close-circle-broken" className="fs-14 text-muted" />
                                                    </Button>
                                                )}
                                            </InputGroup>

                                            {/* Leave Type Dropdown */}
                                            {showLeaveTypeDropdown && (
                                                <>
                                                    <div
                                                        className="position-fixed top-0 start-0 w-100 h-100"
                                                        style={{ zIndex: 1040 }}
                                                        onClick={() => setShowLeaveTypeDropdown(false)}
                                                    />
                                                    <div
                                                        className="position-absolute w-100 bg-white border rounded shadow-lg mt-1"
                                                        style={{ maxHeight: '200px', overflowY: 'auto', zIndex: 1041 }}
                                                    >
                                                        {filteredLeaveTypes.length === 0 ? (
                                                            <div className="p-3 text-muted text-center">
                                                                <small>No leave types found</small>
                                                            </div>
                                                        ) : (
                                                            filteredLeaveTypes.map((leaveType) => (
                                                                <div
                                                                    key={leaveType}
                                                                    className="d-flex align-items-center p-2 border-bottom cursor-pointer hover-bg-light"
                                                                    style={{ cursor: 'pointer' }}
                                                                    onClick={() => handleLeaveTypeSelect(leaveType)}
                                                                    onMouseEnter={(e) => e.target.style.backgroundColor = '#f8f9fa'}
                                                                    onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                                                                >
                                                                    <div className="avatar-xs bg-info bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-2">
                                                                        <IconifyIcon icon="solar:document-text-broken" className="text-info fs-12" />
                                                                    </div>
                                                                    <div className="fw-medium fs-13">
                                                                        {leaveType}
                                                                    </div>
                                                                </div>
                                                            ))
                                                        )}
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={layerFilter}
                                            onChange={(e) => setLayerFilter(e.target.value)}
                                        >
                                            <option value="">All Layers</option>
                                            {filterOptions.layers.map(layer => (
                                                <option key={layer} value={layer}>Layer {layer}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Button
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                            disabled={!searchTerm && !statusFilter && !employeeFilter && !leaveTypeFilter && !layerFilter}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear
                                        </Button>
                                    </Col>
                                </Row>

                                {/* Enhanced Filter Summary */}
                                {(searchTerm || statusFilter || employeeFilter || leaveTypeFilter || layerFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredApprovals.length} of {getCurrentData().length} approvals
                                            {searchTerm && <span className="ms-1">• Search: "{searchTerm}"</span>}
                                            {statusFilter && <span className="ms-1">• Status: {statusFilter}</span>}
                                            {employeeFilter && <span className="ms-1">• Employee: {employeeSearchTerm || 'Selected'}</span>}
                                            {leaveTypeFilter && <span className="ms-1">• Type: {leaveTypeFilter}</span>}
                                            {layerFilter && <span className="ms-1">• Layer: {layerFilter}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentApprovals.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:clipboard-list-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Leave Approvals Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredApprovals.length === 0 && getCurrentData().length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : activeTab === 'pending'
                                                    ? "No pending approvals require your attention"
                                                    : "No leave approvals found in the system"
                                            }
                                        </p>
                                        {filteredApprovals.length === 0 && getCurrentData().length > 0 ? (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        ) : (
                                            <Button variant="primary" onClick={handleRefresh}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Refresh Data
                                            </Button>
                                        )}
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th style={{ width: '50px' }}>#</th>
                                                    <th>Employee</th>
                                                    <th>Leave Type</th>
                                                    <th>Leave Period</th>
                                                    <th>Days</th>
                                                    <th>Layer</th>
                                                    <th>Status</th>
                                                    <th>Date</th>
                                                    <th style={{ width: '150px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentApprovals.map((approval, idx) => {
                                                    // Updated data access based on actual API structure
                                                    const employeeName = safeGet(approval, 'leave_request_details.employee_name', 'N/A');
                                                    const employeeId = safeGet(approval, 'leave_request_details.employee_id', 'N/A');
                                                    const leaveType = safeGet(approval, 'leave_request_details.leave_type', 'N/A');
                                                    const leaveDays = safeGet(approval, 'leave_request_details.days', 0);
                                                    const startDate = safeGet(approval, 'leave_request_details.start_date', null);
                                                    const endDate = safeGet(approval, 'leave_request_details.end_date', null);
                                                    const signatoryLayer = safeGet(approval, 'signatory_layer', 'N/A');
                                                    const status = approval?.status || 'Unknown';
                                                    const updatedAt = approval?.updated_at || null;

                                                    return (
                                                        <tr key={approval.id || idx}>
                                                            <td>{startIndex + idx + 1}</td>
                                                            <td>
                                                                <div className="d-flex align-items-center gap-2">
                                                                    <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                        <IconifyIcon
                                                                            icon="solar:user-broken"
                                                                            className="text-primary fs-18"
                                                                        />
                                                                    </div>
                                                                    <div>
                                                                        <span className="text-dark fw-medium fs-15">
                                                                            {employeeName}
                                                                        </span>
                                                                        {employeeId && employeeId !== 'N/A' && (
                                                                            <div className="small text-muted">
                                                                                ID: {employeeId}
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <Badge bg="info" className="fs-12">
                                                                    {leaveType}
                                                                </Badge>
                                                            </td>
                                                            <td>
                                                                <div className="small">
                                                                    <div className="text-dark">{formatDate(startDate)}</div>
                                                                    <div className="text-muted">to {formatDate(endDate)}</div>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <Badge bg="secondary" className="fs-12">
                                                                    {leaveDays} days
                                                                </Badge>
                                                            </td>
                                                            <td>
                                                                <Badge bg="primary" className="fs-12">
                                                                    Layer {signatoryLayer}
                                                                </Badge>
                                                            </td>
                                                            <td>
                                                                <Badge bg={getStatusBadge(status)} className="fs-12">
                                                                    {status}
                                                                </Badge>
                                                            </td>
                                                            <td>
                                                                <small className="text-muted">
                                                                    {formatDate(updatedAt)}
                                                                </small>
                                                            </td>
                                                            <td>
                                                                <div className="d-flex gap-1">
                                                                    <Button
                                                                        variant="light"
                                                                        size="sm"
                                                                        title="View Details"
                                                                        onClick={() => handleViewClick(approval)}
                                                                    >
                                                                        <IconifyIcon icon="solar:eye-broken" className="align-middle fs-16" />
                                                                    </Button>
                                                                    {status === 'Pending' && (
                                                                        <>
                                                                            {uiPermissions.canApprove && (
                                                                                <Button
                                                                                    variant="soft-success"
                                                                                    size="sm"
                                                                                    title="Approve"
                                                                                    onClick={() => handleApproveClick(approval)}
                                                                                >
                                                                                    <IconifyIcon icon="solar:check-circle-broken" className="align-middle fs-16" />
                                                                                </Button>
                                                                            )}
                                                                            {uiPermissions.canReject && (
                                                                                <Button
                                                                                    variant="soft-danger"
                                                                                    size="sm"
                                                                                    title="Reject"
                                                                                    onClick={() => handleRejectClick(approval)}
                                                                                >
                                                                                    <IconifyIcon icon="solar:close-circle-broken" className="align-middle fs-16" />
                                                                                </Button>
                                                                            )}
                                                                        </>
                                                                    )}
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredApprovals.length)} of {filteredApprovals.length} approvals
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

                {/* Approve Modal */}
                <Modal show={showApproveModal} onHide={() => setShowApproveModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-success">
                            <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                            Approve Leave Request
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedApproval && (
                            <div>
                                <div className="text-center mb-4">
                                    <div className="avatar-xl bg-success bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3">
                                        <IconifyIcon
                                            icon="solar:check-circle-broken"
                                            className="text-success fs-48"
                                        />
                                    </div>
                                    <h5 className="mb-1">Approve Leave Request</h5>
                                    <p className="text-muted mb-0">
                                        Confirm approval for this leave request
                                    </p>
                                </div>

                                <div className="bg-light p-3 rounded mb-3">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="avatar-md bg-primary bg-opacity-10 rounded d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:user-broken" className="text-primary fs-24" />
                                        </div>
                                        <div>
                                            <h6 className="mb-1">
                                                {safeGet(selectedApproval, 'leave_request_details.employee_name', 'N/A')}
                                            </h6>
                                            <p className="text-muted mb-0">
                                                {safeGet(selectedApproval, 'leave_request_details.leave_type', 'N/A')} • {safeGet(selectedApproval, 'leave_request_details.days', 0)} days
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <Form.Group className="mb-3">
                                    <Form.Label>Comments (Optional)</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={3}
                                        value={comments}
                                        onChange={(e) => setComments(e.target.value)}
                                        placeholder="Add any comments for approval..."
                                    />
                                </Form.Group>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowApproveModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="success"
                            onClick={handleApproveSubmit}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Approving...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Approve Request
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Reject Modal */}
                <Modal show={showRejectModal} onHide={() => setShowRejectModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="solar:close-circle-broken" className="me-2" />
                            Reject Leave Request
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedApproval && (
                            <div>
                                <div className="text-center mb-4">
                                    <div className="avatar-xl bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3">
                                        <IconifyIcon
                                            icon="solar:close-circle-broken"
                                            className="text-danger fs-48"
                                        />
                                    </div>
                                    <h5 className="mb-1">Reject Leave Request</h5>
                                    <p className="text-muted mb-0">
                                        Please provide a reason for rejection
                                    </p>
                                </div>

                                <div className="bg-light p-3 rounded mb-3">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="avatar-md bg-primary bg-opacity-10 rounded d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:user-broken" className="text-primary fs-24" />
                                        </div>
                                        <div>
                                            <h6 className="mb-1">
                                                {safeGet(selectedApproval, 'leave_request_details.employee_name', 'N/A')}
                                            </h6>
                                            <p className="text-muted mb-0">
                                                {safeGet(selectedApproval, 'leave_request_details.leave_type', 'N/A')} • {safeGet(selectedApproval, 'leave_request_details.days', 0)} days
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <Form.Group className="mb-3">
                                    <Form.Label>Rejection Reason <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={3}
                                        value={comments}
                                        onChange={(e) => setComments(e.target.value)}
                                        placeholder="Please provide a reason for rejection..."
                                        isInvalid={!!formErrors.comments}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.comments}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowRejectModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="danger"
                            onClick={handleRejectSubmit}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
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

                {/* View Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Leave Request Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        {selectedApproval && (
                            <div>
                                <div className="text-center mb-4">
                                    <div className="avatar-xl bg-info bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3">
                                        <IconifyIcon
                                            icon="solar:clipboard-list-broken"
                                            className="text-info fs-48"
                                        />
                                    </div>
                                    <h4 className="mb-1">{safeGet(selectedApproval, 'leave_request_details.leave_type', 'N/A')}</h4>
                                    <p className="text-muted mb-0">
                                        {safeGet(selectedApproval, 'leave_request_details.employee_name', 'N/A')}
                                    </p>
                                </div>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Employee ID</label>
                                            <p className="text-muted mb-0">{safeGet(selectedApproval, 'leave_request_details.employee_id', 'N/A')}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Leave Days</label>
                                            <p className="text-muted mb-0">{safeGet(selectedApproval, 'leave_request_details.days', 0)} days</p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Start Date</label>
                                            <p className="text-muted mb-0">{formatDate(safeGet(selectedApproval, 'leave_request_details.start_date', null))}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">End Date</label>
                                            <p className="text-muted mb-0">{formatDate(safeGet(selectedApproval, 'leave_request_details.end_date', null))}</p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Approval Layer</label>
                                            <p className="mb-0">
                                                <Badge bg="primary" className="fs-12">Layer {safeGet(selectedApproval, 'signatory_layer', 'N/A')}</Badge>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Status</label>
                                            <p className="mb-0">
                                                <Badge bg={getStatusBadge(selectedApproval.status)} className="fs-12">
                                                    {selectedApproval.status}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                {selectedApproval.comments && (
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Approval Comments</label>
                                        <div className="bg-light p-3 rounded">
                                            <p className="text-muted mb-0">{selectedApproval.comments}</p>
                                        </div>
                                    </div>
                                )}

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Request Submitted</label>
                                            <p className="text-muted mb-0">{formatDate(selectedApproval.created_at)}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Last Action</label>
                                            <p className="text-muted mb-0">{formatDate(selectedApproval.updated_at)}</p>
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
                        {selectedApproval?.status === 'Pending' && (
                            <div className="d-flex gap-2">
                                {uiPermissions.canApprove && (
                                    <Button
                                        variant="success"
                                        onClick={() => {
                                            setShowViewModal(false);
                                            handleApproveClick(selectedApproval);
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
                                            handleRejectClick(selectedApproval);
                                        }}
                                    >
                                        <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                                        Reject
                                    </Button>
                                )}
                            </div>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Custom Styles */}
                <style jsx>{`
                .hover-bg-light:hover {
                    background-color: #f8f9fa !important;
                }
                
                .cursor-pointer {
                    cursor: pointer;
                }
                
                .position-relative .dropdown-backdrop {
                    position: fixed;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    z-index: 1040;
                }
            `}</style>
            </>
        </PageAccessGuard>
    );
};

export default LeaveApprovalManagementPage;