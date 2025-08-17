// pages/hr-dashboard/page.jsx
'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Card, CardBody, CardHeader, CardTitle, Col, Row, Alert, Button, Badge, Form, Dropdown, DropdownItem, DropdownMenu, DropdownToggle, Modal, InputGroup } from 'react-bootstrap';
import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import { Doughnut } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    ArcElement,
    Tooltip,
    Legend,
    ChartOptions
} from 'chart.js';

// Register Chart.js components
ChartJS.register(ArcElement, Tooltip, Legend);

const HRDashboardPage = () => {
    // ✅ PERMISSIONS: Hook for HR dashboard permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('hr-dashboard', ['view']);

    // ✅ PERMISSIONS: UI permissions object
    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        isReadOnly: true, // HR dashboard is view-only
        isSuperUser: isSuperUser
    }), [hasPermission, isSuperUser]);

    // State management
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [employeesOnLeaveData, setEmployeesOnLeaveData] = useState(null);
    const [holidaysData, setHolidaysData] = useState(null);
    const [attendanceData, setAttendanceData] = useState(null);
    const [refreshKey, setRefreshKey] = useState(0);

    // NEW: Modal states
    const [showModal, setShowModal] = useState(false);
    const [selectedStatus, setSelectedStatus] = useState('');
    const [modalEmployees, setModalEmployees] = useState([]);
    const [modalLoading, setModalLoading] = useState(false);

    // NEW: State for companies and locations
    const [companies, setCompanies] = useState([]);
    const [locations, setLocations] = useState([]);
    const [allLocations, setAllLocations] = useState([]); // Store all locations for filtering
    const [companiesLoading, setCompaniesLoading] = useState(false);
    const [locationsLoading, setLocationsLoading] = useState(false);

    // Filter states
    const [filters, setFilters] = useState({
        company_id: '',
        company_location: '',
        date: new Date().toISOString().split('T')[0],
        period_type: 'daily'
    });
    const [showFilters, setShowFilters] = useState(false);

    // API Configuration
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // NEW: Fetch detailed employee data for specific status
    const fetchEmployeesByStatus = useCallback(async (status) => {
        try {
            setModalLoading(true);
            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`
            };

            const params = new URLSearchParams({
                date: filters.date,
                period_type: filters.period_type,
                status: status,
                include_details: 'true'
            });

            if (filters.company_id) params.append('company', filters.company_id);
            if (filters.company_location) params.append('company_location', filters.company_location);

            const response = await fetch(`${API_BASE_URL}/api/dashboard/hr-dashboard/employees-by-status/?${params}`, {
                method: 'GET',
                headers: headers
            });

            if (!response.ok) {
                throw new Error(`Failed to fetch employees by status: ${response.status}`);
            }

            const data = await response.json();
            setModalEmployees(data.employees || []);
        } catch (error) {
            console.error('Error fetching employees by status:', error);
            setModalEmployees([]);
        } finally {
            setModalLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, filters]);

    // NEW: Handle status item click
    const handleStatusClick = useCallback((status) => {
        setSelectedStatus(status);
        setShowModal(true);
        fetchEmployeesByStatus(status);
    }, [fetchEmployeesByStatus]);

    // NEW: Handle modal close
    const handleModalClose = useCallback(() => {
        setShowModal(false);
        setSelectedStatus('');
        setModalEmployees([]);
    }, []);

    // NEW: Get status configuration
    const getStatusConfig = (status) => {
        const configs = {
            present: { color: 'success', icon: 'solar:user-check-broken', label: 'Present' },
            absent: { color: 'danger', icon: 'solar:user-minus-broken', label: 'Absent' },
            late: { color: 'warning', icon: 'solar:clock-circle-broken', label: 'Late' },
            half_day: { color: 'info', icon: 'solar:user-broken', label: 'Half Day' },
            on_leave: { color: 'secondary', icon: 'solar:calendar-remove-broken', label: 'On Leave' }
        };
        return configs[status] || { color: 'primary', icon: 'solar:user-broken', label: status };
    };

    // NEW: Employee Modal Component - Fully stable version
    const EmployeeStatusModal = () => {
        const [localSearchTerm, setLocalSearchTerm] = useState('');
        
        // Reset search when modal opens
        useEffect(() => {
            if (showModal) {
                setLocalSearchTerm('');
            }
        }, [showModal]);

        // Filter employees locally within modal
        const filteredEmployees = useMemo(() => {
            if (!modalEmployees || modalEmployees.length === 0) {
                return [];
            }
            if (!localSearchTerm.trim()) {
                return modalEmployees;
            }
            const term = localSearchTerm.toLowerCase().trim();
            return modalEmployees.filter(employee =>
                employee.name?.toLowerCase().includes(term) ||
                employee.employee_id?.toLowerCase().includes(term) ||
                employee.department?.toLowerCase().includes(term) ||
                employee.designation?.toLowerCase().includes(term) ||
                employee.email?.toLowerCase().includes(term)
            );
        }, [modalEmployees, localSearchTerm]);

        if (!showModal) return null;
        
        const config = getStatusConfig(selectedStatus);
        
        return (
            <Modal 
                show={true}
                onHide={handleModalClose} 
                size="lg"
                backdrop="static"
                keyboard={false}
            >
                <Modal.Header closeButton className="border-bottom">
                    <Modal.Title className="d-flex align-items-center">
                        <IconifyIcon icon={config.icon} className={`text-${config.color} me-2`} />
                        {config.label} Employees
                        <Badge bg={config.color} className="ms-2">
                            {filteredEmployees.length}
                        </Badge>
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body className="p-0">
                    {/* Search Bar - Internal state only */}
                    <div className="p-3 border-bottom bg-light">
                        <InputGroup>
                            <InputGroup.Text className="bg-white">
                                <IconifyIcon icon="solar:search-broken" />
                            </InputGroup.Text>
                            <Form.Control
                                type="text"
                                placeholder="Search employees by name, ID, department, designation, or email..."
                                value={localSearchTerm}
                                onChange={(e) => setLocalSearchTerm(e.target.value)}
                                autoComplete="off"
                                className="border-start-0"
                            />
                            {localSearchTerm && (
                                <Button 
                                    variant="outline-secondary" 
                                    onClick={() => setLocalSearchTerm('')}
                                    className="border-start-0"
                                >
                                    <IconifyIcon icon="solar:close-circle-broken" />
                                </Button>
                            )}
                        </InputGroup>
                    </div>

                    {/* Content Area */}
                    <div className="p-3">
                        {modalLoading ? (
                            <div className="text-center py-4">
                                <div className="spinner-border text-primary" role="status">
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                <p className="mt-2 mb-0">Loading employees...</p>
                            </div>
                        ) : filteredEmployees.length > 0 ? (
                            <div className="employee-list" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                                {filteredEmployees.map((employee, index) => (
                                    <div key={employee.id || index} className="employee-item border rounded p-3 mb-2">
                                        <Row className="align-items-center">
                                            <Col md={8}>
                                                <div className="d-flex align-items-center">
                                                    <div className={`avatar bg-${config.color} bg-opacity-10 rounded flex-centered me-3`}>
                                                        <IconifyIcon icon="solar:user-broken" className={`text-${config.color}`} />
                                                    </div>
                                                    <div>
                                                        <h6 className="mb-1">{employee.name}</h6>
                                                        <div className="d-flex flex-wrap gap-2 mb-1">
                                                            <Badge bg="light" text="dark" className="fs-12">
                                                                ID: {employee.employee_id}
                                                            </Badge>
                                                            <Badge bg="light" text="dark" className="fs-12">
                                                                {employee.department}
                                                            </Badge>
                                                            <Badge bg="light" text="dark" className="fs-12">
                                                                {employee.designation}
                                                            </Badge>
                                                        </div>
                                                        <small className="text-muted">
                                                            {employee.email} • {employee.phone}
                                                        </small>
                                                    </div>
                                                </div>
                                            </Col>
                                            <Col md={4} className="text-end">
                                                {selectedStatus === 'present' && (
                                                    <div>
                                                        <small className="text-muted d-block">Check-in: {employee.check_in_time}</small>
                                                        <small className="text-muted d-block">Check-out: {employee.check_out_time || 'Not yet'}</small>
                                                    </div>
                                                )}
                                                {selectedStatus === 'late' && (
                                                    <Badge bg="warning">
                                                        Late by {employee.late_by_minutes} mins
                                                    </Badge>
                                                )}
                                                {selectedStatus === 'on_leave' && (
                                                    <Badge bg="secondary">
                                                        {employee.leave_type}
                                                    </Badge>
                                                )}
                                                {selectedStatus === 'half_day' && (
                                                    <div>
                                                        <Badge bg="info" className="d-block mb-1">Half Day</Badge>
                                                        <small className="text-muted">{employee.reason}</small>
                                                    </div>
                                                )}
                                                {selectedStatus === 'absent' && (
                                                    <Badge bg="danger">
                                                        {employee.reason || 'Absent'}
                                                    </Badge>
                                                )}
                                            </Col>
                                        </Row>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-4">
                                <IconifyIcon icon="solar:user-broken" className="fs-48 text-muted mb-3" />
                                <h6 className="text-muted">
                                    {localSearchTerm ? 'No employees found' : `No ${config.label.toLowerCase()} employees`}
                                </h6>
                                <p className="text-muted mb-0">
                                    {localSearchTerm ? 'Try adjusting your search criteria.' : `There are no employees with ${config.label.toLowerCase()} status.`}
                                </p>
                            </div>
                        )}
                    </div>
                </Modal.Body>
                <Modal.Footer className="border-top">
                    <div className="d-flex justify-content-between w-100 align-items-center">
                        <small className="text-muted">
                            Showing {filteredEmployees.length} of {modalEmployees.length} employees
                        </small>
                        <Button variant="secondary" onClick={handleModalClose}>
                            Close
                        </Button>
                    </div>
                </Modal.Footer>
            </Modal>
        );
    };

    // NEW: Fetch companies
    const fetchCompanies = useCallback(async () => {
        try {
            setCompaniesLoading(true);
            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`
            };

            const response = await fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, {
                method: 'GET',
                headers: headers
            });

            if (!response.ok) {
                throw new Error(`Failed to fetch companies: ${response.status}`);
            }

            const data = await response.json();
            setCompanies(data);
        } catch (error) {
            console.error('Error fetching companies:', error);
            // Set mock data for demo
            setCompanies([
                { id: 1, name: 'Tech Corp', short_name: 'TC' },
                { id: 2, name: 'Business Solutions', short_name: 'BS' }
            ]);
        } finally {
            setCompaniesLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN]);

    // NEW: Fetch all locations
    const fetchAllLocations = useCallback(async () => {
        try {
            setLocationsLoading(true);
            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`
            };

            const response = await fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, {
                method: 'GET',
                headers: headers
            });

            if (!response.ok) {
                throw new Error(`Failed to fetch locations: ${response.status}`);
            }

            const data = await response.json();
            setAllLocations(data);
            setLocations(data); // Initially show all locations
        } catch (error) {
            console.error('Error fetching locations:', error);
        } finally {
            setLocationsLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN]);

    // NEW: Filter locations based on selected company
    const filterLocationsByCompany = useCallback((companyId) => {
        if (!companyId) {
            setLocations(allLocations);
        } else {
            const filteredLocations = allLocations.filter(location =>
                location.company === parseInt(companyId) || location.company?.id === parseInt(companyId)
            );
            setLocations(filteredLocations);
        }
    }, [allLocations]);

    const fetchEmployeesOnLeave = useCallback(async () => {
        try {
            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`
            };

            const params = new URLSearchParams({
                period_type: filters.period_type,
                include_details: 'true',
                status: 'current'
            });

            if (filters.company_id) params.append('company', filters.company_id);
            if (filters.company_location) params.append('company_location', filters.company_location);

            const response = await fetch(`${API_BASE_URL}/api/dashboard/hr-dashboard/employees-on-leave/?${params}`, {
                method: 'GET',
                headers: headers
            });

            if (!response.ok) {
                throw new Error(`Failed to fetch employees on leave: ${response.status}`);
            }

            const data = await response.json();
            setEmployeesOnLeaveData(data);
        } catch (error) {
            console.error('Error fetching employees on leave:', error);

        }
    }, [API_BASE_URL, API_TOKEN, filters]);

    const fetchHolidays = useCallback(async () => {
        try {
            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`
            };

            // Get current month's start and end dates
            const currentDate = new Date();
            const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
            const lastDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);

            // Format dates as YYYY-MM-DD (using local timezone)
            const formatLocalDate = (date) => {
                const year = date.getFullYear();
                const month = String(date.getMonth() + 1).padStart(2, '0');
                const day = String(date.getDate()).padStart(2, '0');
                return `${year}-${month}-${day}`;
            };

            const startDate = formatLocalDate(firstDayOfMonth);
            const endDate = formatLocalDate(lastDayOfMonth);

            const params = new URLSearchParams({
                start_date: startDate,
                end_date: endDate,
                include_recurring: 'true',
                holiday_type: 'all'
            });

            if (filters.company_id) params.append('company', filters.company_id);
            if (filters.company_location) params.append('company_location', filters.company_location);

            const response = await fetch(`${API_BASE_URL}/api/dashboard/hr-dashboard/holidays-list/?${params}`, {
                method: 'GET',
                headers: headers
            });

            if (!response.ok) {
                throw new Error(`Failed to fetch holidays: ${response.status}`);
            }

            const data = await response.json();
            setHolidaysData(data);
        } catch (error) {
            console.error('Error fetching holidays:', error);
        }
    }, [API_BASE_URL, API_TOKEN, filters]);

    // Add helper function to get current month date range description
    const getCurrentMonthDateRange = () => {
        const currentDate = new Date();
        const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
        const lastDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);

        // Format dates as YYYY-MM-DD (using local timezone)
        const formatLocalDate = (date) => {
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
        };

        const startDate = formatLocalDate(firstDayOfMonth);
        const endDate = formatLocalDate(lastDayOfMonth);

        return `${startDate} to ${endDate}`;
    };

    const fetchAttendanceAnalytics = useCallback(async () => {
        try {
            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`
            };

            const params = new URLSearchParams({
                date: filters.date,
                period_type: filters.period_type,
                include_details: 'false'
            });

            if (filters.company_id) params.append('company', filters.company_id);
            if (filters.company_location) params.append('company_location', filters.company_location);

            const response = await fetch(`${API_BASE_URL}/api/dashboard/hr-dashboard/attendace-analytics/?${params}`, {
                method: 'GET',
                headers: headers
            });

            if (!response.ok) {
                throw new Error(`Failed to fetch attendance analytics: ${response.status}`);
            }

            const data = await response.json();
            setAttendanceData(data);
        } catch (error) {
            console.error('Error fetching attendance analytics:', error);
        }
    }, [API_BASE_URL, API_TOKEN, filters]);

    const fetchDashboardData = useCallback(async () => {
        if (!uiPermissions.canView) return;

        try {
            setLoading(true);
            setError(null);

            await Promise.all([
                fetchEmployeesOnLeave(),
                fetchHolidays(),
                fetchAttendanceAnalytics()
            ]);

        } catch (error) {
            console.error('Error fetching dashboard data:', error);
            setError(error.message);
        } finally {
            setLoading(false);
        }
    }, [fetchEmployeesOnLeave, fetchHolidays, fetchAttendanceAnalytics, uiPermissions.canView]);

    // NEW: Load companies and locations on component mount
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchCompanies();
            fetchAllLocations();
        }
    }, [permissionsLoading, uiPermissions.canView, fetchCompanies, fetchAllLocations]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView && companies.length > 0 && allLocations.length > 0) {
            fetchDashboardData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchDashboardData, refreshKey, companies, allLocations]);

    const handleFilterChange = (key, value) => {
        setFilters(prev => {
            const newFilters = {
                ...prev,
                [key]: value
            };

            // NEW: When company changes, filter locations and reset company_location
            if (key === 'company_id') {
                newFilters.company_location = '';
                filterLocationsByCompany(value);
            }

            return newFilters;
        });
    };

    const handleRefresh = () => {
        setRefreshKey(prev => prev + 1);
    };

    const resetFilters = () => {
        setFilters({
            company_id: '',
            company_location: '',
            date: new Date().toISOString().split('T')[0],
            period_type: 'daily'
        });
        // Reset locations to show all
        setLocations(allLocations);
    };

    // NEW: Get selected company name for display
    const getSelectedCompanyName = () => {
        if (!filters.company_id) return 'All Companies';
        const company = companies.find(c => c.id.toString() === filters.company_id);
        return company ? company.name : 'Selected Company';
    };

    // NEW: Get selected location name for display
    const getSelectedLocationName = () => {
        if (!filters.company_location) return 'All Locations';
        const location = locations.find(l => l.id.toString() === filters.company_location);
        return location ? location.name : 'Selected Location';
    };

    // Chart configurations for Chart.js
    const getAttendanceChartData = () => {
        const counts = attendanceData?.attendance_summary?.attendance_counts || {};

        return {
            labels: ['Present', 'Absent', 'Late', 'Half Day', 'On Leave'],
            datasets: [
                {
                    data: [
                        counts.present || 0,
                        counts.absent || 0,
                        counts.late || 0,
                        counts.half_day || 0,
                        counts.on_leave || 0,
                    ],
                    backgroundColor: [
                        '#28a745',
                        '#dc3545',
                        '#fd7e14',
                        '#ffc107',
                        '#6c757d'
                    ],
                    borderColor: [
                        '#28a745',
                        '#dc3545',
                        '#fd7e14',
                        '#ffc107',
                        '#6c757d'
                    ],
                    borderWidth: 2,
                    hoverBorderWidth: 3,
                    hoverBorderColor: '#ffffff'
                }
            ]
        };
    };

    const getAttendanceChartOptions = () => {
        return {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    align: 'center',
                    labels: {
                        padding: 20,
                        usePointStyle: true,
                        font: {
                            size: 12
                        }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function (context) {
                            const label = context.label || '';
                            const value = context.parsed || 0;
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
                            return `${label}: ${value} (${percentage}%)`;
                        }
                    }
                }
            },
            cutout: '65%',
            elements: {
                arc: {
                    borderRadius: 4
                }
            }
        };
    };

    // Stat Card Component
    const StatCard = ({ title, value, icon, iconColor, bgColor, change, changeType }) => (
        <Card className="h-100">
            <CardBody>
                <div className="d-flex align-items-center gap-3">
                    <div className={`avatar bg-${bgColor} bg-opacity-10 rounded flex-centered`}>
                        <IconifyIcon
                            icon={icon}
                            width={28}
                            height={28}
                            className={`fs-28 text-${iconColor}`}
                        />
                    </div>
                    <div>
                        <h3 className="text-dark fw-bold mb-0">{value}</h3>
                        <p className="text-muted mb-0">{title}</p>
                        {change && (
                            <span className={`badge text-${changeType === 'increase' ? 'success' : 'danger'} bg-${changeType === 'increase' ? 'success' : 'danger'}-subtle fs-12`}>
                                <IconifyIcon icon={changeType === 'increase' ? 'solar:arrow-up-broken' : 'solar:arrow-down-broken'} />
                                {Math.abs(change)}%
                            </span>
                        )}
                    </div>
                </div>
            </CardBody>
        </Card>
    );

    // ✅ PERMISSIONS: Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Dashboard" title="HR Dashboard" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Alert variant="info" className="d-flex align-items-center justify-content-center">
                                    <div className="spinner-border spinner-border-sm me-2" role="status" />
                                    Checking permissions...
                                </Alert>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    if (loading) {
        return (
            <PageAccessGuard featureName="hr-dashboard" requiredAction="view">
                <>
                    <PageTitle subName="Dashboard" title="HR Dashboard" />
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardBody className="text-center py-5">
                                    <div className="d-flex justify-content-center align-items-center">
                                        <div className="spinner-border text-primary" role="status">
                                            <span className="visually-hidden">Loading...</span>
                                        </div>
                                        <span className="ms-2">Loading HR dashboard...</span>
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                </>
            </PageAccessGuard>
        );
    }

    if (error) {
        return (
            <PageAccessGuard featureName="hr-dashboard" requiredAction="view">
                <>
                    <PageTitle subName="Dashboard" title="HR Dashboard" />
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardBody className="text-center py-5">
                                    <IconifyIcon icon="solar:danger-circle-broken" className="fs-48 text-danger mb-3" />
                                    <h5 className="text-danger">Error Loading Dashboard</h5>
                                    <p className="text-muted mb-3">{error}</p>
                                    <Button variant="primary" onClick={handleRefresh}>
                                        <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                        Try Again
                                    </Button>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                </>
            </PageAccessGuard>
        );
    }

    return (
        <PageAccessGuard featureName="hr-dashboard" requiredAction="view">
            <>
                <PageTitle subName="Dashboard" title="HR Dashboard" />

                {/* Enhanced Filters Section */}
                <Card className="mb-3">
                    <CardBody className="py-2">
                        <div className="d-flex justify-content-between align-items-center">
                            <div>
                                <h6 className="mb-0">
                                    <IconifyIcon icon="solar:filter-broken" className="me-2" />
                                    Dashboard Filters
                                </h6>
                                {/* NEW: Show applied filters */}
                                {(filters.company_id || filters.company_location) && (
                                    <div className="mt-1">
                                        {filters.company_id && (
                                            <Badge bg="primary" className="me-1">
                                                {getSelectedCompanyName()}
                                            </Badge>
                                        )}
                                        {filters.company_location && (
                                            <Badge bg="info" className="me-1">
                                                {getSelectedLocationName()}
                                            </Badge>
                                        )}
                                    </div>
                                )}
                            </div>
                            <div className="d-flex align-items-center gap-2">
                                <Button variant="outline-secondary" size="sm" onClick={resetFilters}>
                                    <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                    Reset
                                </Button>
                                <Button variant="outline-primary" size="sm" onClick={handleRefresh}>
                                    <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                    Refresh
                                </Button>
                                <Button
                                    variant="outline-primary"
                                    size="sm"
                                    onClick={() => setShowFilters(!showFilters)}
                                >
                                    <IconifyIcon icon={showFilters ? "solar:eye-closed-broken" : "solar:eye-broken"} className="me-1" />
                                    {showFilters ? 'Hide' : 'Show'} Filters
                                </Button>
                            </div>
                        </div>

                        {showFilters && (
                            <Row className="mt-3">
                                <Col md={3}>
                                    <Form.Group>
                                        <Form.Label className="fs-13 fw-medium">
                                            Company
                                            {companiesLoading && (
                                                <div className="spinner-border spinner-border-sm ms-2" role="status" />
                                            )}
                                        </Form.Label>
                                        <Form.Select
                                            size="sm"
                                            value={filters.company_id}
                                            onChange={(e) => handleFilterChange('company_id', e.target.value)}
                                            disabled={companiesLoading}
                                        >
                                            <option value="">All Companies</option>
                                            {companies.map(company => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name} {company.short_name && `(${company.short_name})`}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        {companies.length === 0 && !companiesLoading && (
                                            <Form.Text className="text-muted">
                                                No companies available
                                            </Form.Text>
                                        )}
                                    </Form.Group>
                                </Col>
                                <Col md={3}>
                                    <Form.Group>
                                        <Form.Label className="fs-13 fw-medium">
                                            Location
                                            {locationsLoading && (
                                                <div className="spinner-border spinner-border-sm ms-2" role="status" />
                                            )}
                                        </Form.Label>
                                        <Form.Select
                                            size="sm"
                                            value={filters.company_location}
                                            onChange={(e) => handleFilterChange('company_location', e.target.value)}
                                            disabled={locationsLoading || (filters.company_id && locations.length === 0)}
                                        >
                                            <option value="">
                                                {filters.company_id ? 'All Locations for Company' : 'All Locations'}
                                            </option>
                                            {locations.map(location => (
                                                <option key={location.id} value={location.id}>
                                                    {location.name} {location.location_type && `(${location.location_type})`}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        {filters.company_id && locations.length === 0 && !locationsLoading && (
                                            <Form.Text className="text-muted">
                                                No locations found for selected company
                                            </Form.Text>
                                        )}
                                        {!filters.company_id && (
                                            <Form.Text className="text-muted">
                                                Select a company to filter locations
                                            </Form.Text>
                                        )}
                                    </Form.Group>
                                </Col>
                                <Col md={3}>
                                    <Form.Group>
                                        <Form.Label className="fs-13 fw-medium">Date</Form.Label>
                                        <Form.Control
                                            type="date"
                                            size="sm"
                                            value={filters.date}
                                            onChange={(e) => handleFilterChange('date', e.target.value)}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={3}>
                                    <Form.Group>
                                        <Form.Label className="fs-13 fw-medium">Period</Form.Label>
                                        <Form.Select
                                            size="sm"
                                            value={filters.period_type}
                                            onChange={(e) => handleFilterChange('period_type', e.target.value)}
                                        >
                                            <option value="daily">Daily</option>
                                            <option value="weekly">Weekly</option>
                                            <option value="monthly">Monthly</option>
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                            </Row>
                        )}
                    </CardBody>
                </Card>

                {/* Quick Stats */}
                <Row className="mb-3">
                    <Col md={3} sm={6}>
                        <StatCard
                            title="Total Employees"
                            value={attendanceData?.attendance_summary?.total_eligible_employees || 0}
                            icon="solar:users-group-rounded-broken"
                            iconColor="primary"
                            bgColor="primary"
                        />
                    </Col>
                    <Col md={3} sm={6}>
                        <StatCard
                            title="Present Today"
                            value={attendanceData?.attendance_summary?.attendance_counts?.total_attendance || 0}
                            icon="solar:user-check-broken"
                            iconColor="success"
                            bgColor="success"
                            changeType="increase"
                        />
                    </Col>
                    <Col md={3} sm={6}>
                        <StatCard
                            title="On Leave"
                            value={employeesOnLeaveData?.summary?.current_employees_on_leave || 0}
                            icon="solar:calendar-remove-broken"
                            iconColor="warning"
                            bgColor="warning"
                        />
                    </Col>
                    <Col md={3} sm={6}>
                        <StatCard
                            title="Remaining Holidays This Month"
                            value={holidaysData?.summary?.upcoming_holidays_count || 0}
                            icon="solar:calendar-date-broken"
                            iconColor="info"
                            bgColor="info"
                        />
                    </Col>
                </Row>

                <Row>
                    {/* Left Column */}
                    <Col lg={4}>
                        {/* Employees On Leave */}
                        <Card className="mb-3">
                            <CardHeader className="d-flex justify-content-between align-items-center">
                                <div>
                                    <CardTitle as="h4" className="mb-1">
                                        <IconifyIcon icon="solar:user-minus-broken" className="me-2" />
                                        Employees On Leave
                                    </CardTitle>
                                    <p className="fs-13 mb-0 text-muted">Currently on leave</p>
                                </div>
                                <Badge bg="primary" className="fs-6">
                                    {employeesOnLeaveData?.summary?.current_employees_on_leave || 0}
                                </Badge>
                            </CardHeader>
                            <CardBody>
                                {/* Summary Stats */}
                                <Row className="mb-3">
                                    <Col xs={6}>
                                        <div className="text-center p-2 bg-light rounded">
                                            <h5 className="mb-1 text-primary">{employeesOnLeaveData?.summary?.total_employees_on_leave || 0}</h5>
                                            <small className="text-muted">Total on Leave</small>
                                        </div>
                                    </Col>
                                    <Col xs={6}>
                                        <div className="text-center p-2 bg-light rounded">
                                            <h5 className="mb-1 text-success">{employeesOnLeaveData?.summary?.total_leave_days_in_period || 0}</h5>
                                            <small className="text-muted">Total Days</small>
                                        </div>
                                    </Col>
                                </Row>

                                {/* Employee List */}
                                {employeesOnLeaveData?.employees_on_leave?.length > 0 ? (
                                    <div className="mb-3">
                                        {employeesOnLeaveData.employees_on_leave.slice(0, 5).map((employee, index) => (
                                            <div key={index} className="d-flex justify-content-between align-items-start mb-3 p-2 border rounded">
                                                <div className="flex-grow-1">
                                                    <div className="d-flex align-items-center mb-1">
                                                        <div className="avatar-sm bg-primary bg-opacity-10 rounded flex-centered me-2">
                                                            <IconifyIcon icon="solar:user-broken" className="text-primary" />
                                                        </div>
                                                        <div>
                                                            <h6 className="mb-0">{employee.employee_name}</h6>
                                                            <small className="text-muted">
                                                                {employee.department} • {employee.designation}
                                                            </small>
                                                        </div>
                                                    </div>

                                                    {employee.current_leave && (
                                                        <div className="ms-5">
                                                            <Badge bg="warning" className="me-2">
                                                                {employee.current_leave.leave_type}
                                                            </Badge>
                                                            <small className="text-muted">
                                                                {employee.current_leave.days_remaining} days remaining
                                                            </small>
                                                        </div>
                                                    )}
                                                </div>

                                                <Badge bg="info" className="ms-2">
                                                    {employee.total_leave_days_in_period} days
                                                </Badge>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center py-4">
                                        <IconifyIcon icon="solar:user-check-broken" className="fs-48 text-muted mb-3" />
                                        <h6 className="text-muted">No Employees on Leave</h6>
                                        <p className="text-muted mb-0">All employees are currently present.</p>
                                    </div>
                                )}
                            </CardBody>
                        </Card>

                        {/* Upcoming Holidays */}
                        <Card>
                            <CardHeader className="d-flex justify-content-between align-items-center">
                                <div>
                                    <CardTitle as="h4" className="mb-1">
                                        <IconifyIcon icon="solar:calendar-date-broken" className="me-2" />
                                        Holidays This Month
                                    </CardTitle>
                                    <p className="fs-13 mb-0 text-muted">{getCurrentMonthDateRange()}</p>
                                </div>
                                <Badge bg="success" className="fs-6">
                                    {holidaysData?.summary?.upcoming_holidays_count || 0}
                                </Badge>
                            </CardHeader>
                            <CardBody>
                                {holidaysData?.upcoming_holidays?.length > 0 ? (
                                    <div>
                                        {holidaysData.upcoming_holidays.slice(0, 5).map((holiday, index) => (
                                            <div key={index} className="d-flex justify-content-between align-items-start mb-3 p-2 border rounded">
                                                <div className="flex-grow-1">
                                                    <div className="d-flex align-items-center mb-1">
                                                        <div className="avatar-sm bg-success bg-opacity-10 rounded flex-centered me-2">
                                                            <IconifyIcon icon="solar:calendar-broken" className="text-success" />
                                                        </div>
                                                        <div>
                                                            <h6 className="mb-0">{holiday.name}</h6>
                                                            <small className="text-muted">
                                                                {new Date(holiday.actual_date).toLocaleDateString('en-US', {
                                                                    month: 'short',
                                                                    day: 'numeric'
                                                                })}
                                                                {holiday.day_of_week && ` • ${holiday.day_of_week}`}
                                                            </small>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="text-end">
                                                    {holiday.is_upcoming && holiday.days_until >= 0 && (
                                                        <Badge
                                                            bg={holiday.days_until === 0 ? 'danger' : holiday.days_until <= 7 ? 'warning' : 'info'}
                                                            className="mb-1"
                                                        >
                                                            {holiday.days_until === 0 ? 'Today' : holiday.days_until === 1 ? 'Tomorrow' : `${holiday.days_until} days`}
                                                        </Badge>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center py-4">
                                        <IconifyIcon icon="solar:calendar-broken" className="fs-48 text-muted mb-3" />
                                        <h6 className="text-muted">No Upcoming Holidays</h6>
                                        <p className="text-muted mb-0">No holidays scheduled for the coming period.</p>
                                    </div>
                                )}
                            </CardBody>
                        </Card>
                    </Col>

                    {/* Right Column */}
                    <Col lg={8}>
                        {/* Attendance Analytics */}
                        <Card className="mb-3">
                            <CardHeader className="d-flex justify-content-between align-items-center">
                                <div>
                                    <CardTitle as="h4" className="mb-1">
                                        <IconifyIcon icon="solar:chart-2-broken" className="me-2" />
                                        Attendance Overview
                                    </CardTitle>
                                    <p className="fs-13 mb-0 text-muted">
                                        {filters.period_type.charAt(0).toUpperCase() + filters.period_type.slice(1)} analysis
                                        {/* NEW: Show filter context */}
                                        {(filters.company_id || filters.company_location) && (
                                            <span className="ms-2">
                                                • Filtered by {filters.company_id ? getSelectedCompanyName() : ''}
                                                {filters.company_location ? ` → ${getSelectedLocationName()}` : ''}
                                            </span>
                                        )}
                                    </p>
                                </div>
                                <Dropdown>
                                    <DropdownToggle
                                        as="a"
                                        className="btn btn-sm btn-outline-light rounded content-none icons-center"
                                        data-bs-toggle="dropdown"
                                        aria-expanded="false"
                                    >
                                        {filters.period_type.charAt(0).toUpperCase() + filters.period_type.slice(1)}
                                        <IconifyIcon className="ms-1" width={16} height={16} icon="solar:alt-arrow-down-broken" />
                                    </DropdownToggle>
                                    <DropdownMenu className="dropdown-menu-end">
                                        <DropdownItem onClick={() => handleFilterChange('period_type', 'daily')}>
                                            Daily
                                        </DropdownItem>
                                        <DropdownItem onClick={() => handleFilterChange('period_type', 'weekly')}>
                                            Weekly
                                        </DropdownItem>
                                        <DropdownItem onClick={() => handleFilterChange('period_type', 'monthly')}>
                                            Monthly
                                        </DropdownItem>
                                    </DropdownMenu>
                                </Dropdown>
                            </CardHeader>
                            <CardBody>
                                <Row>
                                    <Col lg={6}>
                                        <div style={{ height: '300px' }}>
                                            <Doughnut
                                                data={getAttendanceChartData()}
                                                options={getAttendanceChartOptions()}
                                            />
                                        </div>
                                    </Col>
                                    <Col lg={6}>
                                        <div className="h-100 d-flex flex-column justify-content-center">
                                            {Object.entries(attendanceData?.attendance_summary?.attendance_counts || {}).map(([status, count]) => {
                                                const percentage = attendanceData?.attendance_summary?.attendance_percentages?.[status] || 0;
                                                const config = getStatusConfig(status);

                                                return (
                                                    <div 
                                                        key={status} 
                                                        className="d-flex align-items-center justify-content-between mb-3 p-2 border rounded cursor-pointer hover-bg-light" 
                                                        onClick={() => handleStatusClick(status)}
                                                        style={{ cursor: 'pointer' }}
                                                        title={`Click to view all ${config.label.toLowerCase()} employees`}
                                                    >
                                                        <div className="d-flex align-items-center">
                                                            <div className={`avatar-sm bg-${config.color} bg-opacity-10 rounded flex-centered me-3`}>
                                                                <IconifyIcon icon={config.icon} className={`text-${config.color}`} />
                                                            </div>
                                                            <div>
                                                                <h6 className="mb-0">{config.label}</h6>
                                                                <small className="text-muted">{count} employees</small>
                                                            </div>
                                                        </div>
                                                        <div className="d-flex align-items-center">
                                                            <Badge bg={`${config.color}-subtle`} text={config.color} className="me-2">
                                                                {percentage.toFixed(1)}%
                                                            </Badge>
                                                            <IconifyIcon icon="solar:arrow-right-broken" className="text-muted" />
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </Col>
                                </Row>
                            </CardBody>
                        </Card>

                        {/* Quick Actions */}
                        {/* <Card>
                            <CardHeader>
                                <CardTitle as="h4">
                                    <IconifyIcon icon="solar:rocket-broken" className="me-2" />
                                    Quick Actions
                                </CardTitle>
                            </CardHeader>
                            <CardBody>
                                <Row>
                                    <Col md={2} sm={4} xs={6}>
                                        <div className="text-center p-3 border rounded hover-bg-light cursor-pointer">
                                            <IconifyIcon icon="solar:user-plus-broken" className="fs-2 text-primary mb-2" />
                                            <p className="mb-0 fs-13">Add Employee</p>
                                        </div>
                                    </Col>
                                    <Col md={2} sm={4} xs={6}>
                                        <div className="text-center p-3 border rounded hover-bg-light cursor-pointer">
                                            <IconifyIcon icon="solar:calendar-date-broken" className="fs-2 text-success mb-2" />
                                            <p className="mb-0 fs-13">Manage Holidays</p>
                                        </div>
                                    </Col>
                                    <Col md={2} sm={4} xs={6}>
                                        <div className="text-center p-3 border rounded hover-bg-light cursor-pointer">
                                            <IconifyIcon icon="solar:calendar-remove-broken" className="fs-2 text-warning mb-2" />
                                            <p className="mb-0 fs-13">Leave Requests</p>
                                        </div>
                                    </Col>
                                    <Col md={2} sm={4} xs={6}>
                                        <div className="text-center p-3 border rounded hover-bg-light cursor-pointer">
                                            <IconifyIcon icon="solar:chart-broken" className="fs-2 text-info mb-2" />
                                            <p className="mb-0 fs-13">Reports</p>
                                        </div>
                                    </Col>
                                    <Col md={2} sm={4} xs={6}>
                                        <div className="text-center p-3 border rounded hover-bg-light cursor-pointer">
                                            <IconifyIcon icon="solar:settings-broken" className="fs-2 text-secondary mb-2" />
                                            <p className="mb-0 fs-13">Settings</p>
                                        </div>
                                    </Col>
                                    <Col md={2} sm={4} xs={6}>
                                        <div className="text-center p-3 border rounded hover-bg-light cursor-pointer">
                                            <IconifyIcon icon="solar:download-broken" className="fs-2 text-dark mb-2" />
                                            <p className="mb-0 fs-13">Export Data</p>
                                        </div>
                                    </Col>
                                </Row>
                            </CardBody>
                        </Card> */}
                    </Col>
                </Row>

                {/* Employee Status Modal */}
                <EmployeeStatusModal />
            </>
        </PageAccessGuard>
    );
};

export default HRDashboardPage;