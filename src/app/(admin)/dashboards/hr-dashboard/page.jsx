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

    // Modal states
    const [showModal, setShowModal] = useState(false);
    const [selectedStatus, setSelectedStatus] = useState('');
    const [modalEmployees, setModalEmployees] = useState([]);
    const [modalLoading, setModalLoading] = useState(false);

    // State for companies and locations
    const [companies, setCompanies] = useState([]);
    const [locations, setLocations] = useState([]);
    const [allLocations, setAllLocations] = useState([]);
    const [companiesLoading, setCompaniesLoading] = useState(false);
    const [locationsLoading, setLocationsLoading] = useState(false);

    // Filter loading state
    const [filterLoading, setFilterLoading] = useState(false);
    const [showHolidaysModal, setShowHolidaysModal] = useState(false);

    // Filter states
    const [filters, setFilters] = useState({
        company_id: '',
        company_location: '',
        date: new Date().toISOString().split('T')[0],
        period_type: 'daily'
    });

    // API Configuration
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // Handle status item click with API call
    const handleStatusClick = useCallback((status) => {
        setSelectedStatus(status);
        setShowModal(true);
        setModalEmployees([]); // Clear previous data
        setModalLoading(true);

        // Get employees from attendanceData.employee_details instead of API call
        setTimeout(() => {
            try {
                const employeesWithStatus = attendanceData?.employee_details?.[status] || [];

                console.log(`Employees with status "${status}":`, employeesWithStatus.length);

                // Transform the data for modal display
                const transformedEmployees = employeesWithStatus.map(emp => ({
                    id: emp.employee_id,
                    name: emp.employee_name || 'Unknown Employee',
                    employee_id: emp.employee_id || 'N/A',
                    department: emp.department || 'N/A',
                    designation: emp.designation || 'N/A',
                    employment_status: 'Active', // This field is not in the response, so setting default
                    location: emp.location || 'N/A',
                    check_in_time: emp.check_in_time || '',
                    check_out_time: emp.check_out_time || '',
                    reason: emp.reason || '',
                    leave_type: emp.leave_type || '',
                    status: status,
                    joining_date: 'N/A', // This field is not in the response
                    work_hours: emp.work_hours || 0,
                    overtime_hours: emp.overtime_hours || 0,
                    attendance_date: emp.attendance_date || ''
                }));

                console.log('Transformed employees:', transformedEmployees.slice(0, 2));
                setModalEmployees(transformedEmployees);
            } catch (error) {
                console.error('Error processing employee status data:', error);
                setModalEmployees([]);
            } finally {
                setModalLoading(false);
            }
        }, 300); // Small delay to show loading state
    }, [attendanceData]);

    // Handle modal close
    const handleModalClose = useCallback(() => {
        setShowModal(false);
        setSelectedStatus('');
        setModalEmployees([]);
    }, []);

    // Get status configuration
    const getStatusConfig = (status) => {
        const configs = {
            present: { color: 'success', icon: 'solar:user-check-broken', label: 'Present' },
            absent: { color: 'danger', icon: 'solar:user-minus-broken', label: 'Absent' },
            late: { color: 'warning', icon: 'solar:clock-circle-broken', label: 'Late' },
            half_day: { color: 'info', icon: 'solar:user-broken', label: 'Half Day' },
            on_leave: { color: 'secondary', icon: 'solar:user-minus-broken', label: 'On Leave' }
        };
        return configs[status] || { color: 'primary', icon: 'solar:user-broken', label: status };
    };

    // ENHANCED: Employee Modal Component with better data display
    const EmployeeStatusModal = () => {
        const [localSearchTerm, setLocalSearchTerm] = useState('');

        // Reset search when modal opens
        useEffect(() => {
            setLocalSearchTerm('');
        }, []);

        // Filter employees locally within modal
        const filteredEmployees = useMemo(() => {
            const employees = modalEmployees || [];
            if (employees.length === 0) {
                return [];
            }
            if (!localSearchTerm.trim()) {
                return employees;
            }
            const term = localSearchTerm.toLowerCase().trim();
            return employees.filter(employee =>
                employee.name?.toLowerCase().includes(term) ||
                employee.employee_id?.toLowerCase().includes(term) ||
                employee.department?.toLowerCase().includes(term) ||
                employee.designation?.toLowerCase().includes(term)
            );
        }, [localSearchTerm]);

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
                    {/* Search Bar */}
                    <div className="p-3 border-bottom bg-light">
                        <InputGroup>
                            <InputGroup.Text className="bg-white">
                                <IconifyIcon icon="solar:search-broken" />
                            </InputGroup.Text>
                            <Form.Control
                                type="text"
                                placeholder="Search employees by name, ID, department, designation.."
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

                    {/* Filter Info */}
                    {(filters.company_id || filters.company_location) && (
                        <div className="px-3 py-2 bg-info bg-opacity-10 border-bottom">
                            <small className="text-info">
                                <IconifyIcon icon="solar:filter-broken" className="me-1" />
                                Filtered by: {filters.company_id ? getSelectedCompanyName() : 'All Companies'}
                                {filters.company_location ? ` → ${getSelectedLocationName()}` : ''}
                                {' '}• Date: {filters.date}
                            </small>
                        </div>
                    )}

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
                                                        <h6 className="mb-1">
                                                            {employee.name && employee.name !== 'Unknown Employee'
                                                                ? employee.name
                                                                : `Employee ${employee.employee_id}`}
                                                        </h6>
                                                        <div className="d-flex flex-wrap gap-2 mb-1">
                                                            <Badge bg="light" text="dark" className="fs-12">
                                                                ID: {employee.employee_id || 'N/A'}
                                                            </Badge>
                                                            <Badge bg="light" text="dark" className="fs-12">
                                                                {employee.department || 'N/A'}
                                                            </Badge>
                                                            <Badge bg="light" text="dark" className="fs-12">
                                                                {employee.designation || 'N/A'}
                                                            </Badge>
                                                        </div>

                                                        {employee.employment_status !== 'N/A' && (
                                                            <small className="text-info d-block">
                                                                Status: {employee.employment_status}
                                                                {employee.joining_date !== 'N/A' && ` • Joined: ${employee.joining_date}`}
                                                            </small>
                                                        )}
                                                    </div>
                                                </div>
                                            </Col>
                                            <Col md={4} className="text-end">
                                                {selectedStatus === 'present' && (
                                                    <div>
                                                        <small className="text-muted d-block">
                                                            Check-in: {employee.check_in_time || 'N/A'}
                                                        </small>
                                                        <small className="text-muted d-block">
                                                            Check-out: {employee.check_out_time || 'Not yet'}
                                                        </small>
                                                        {employee.work_hours > 0 && (
                                                            <small className="text-success d-block">
                                                                Work Hours: {employee.work_hours}h
                                                                {employee.overtime_hours > 0 && ` • Overtime: ${employee.overtime_hours}h`}
                                                            </small>
                                                        )}
                                                    </div>
                                                )}
                                                {selectedStatus === 'late' && (
                                                    <div>
                                                        {employee.check_in_time && (
                                                            <small className="text-warning d-block">
                                                                Late Check-in: {employee.check_in_time}
                                                            </small>
                                                        )}
                                                        {employee.check_out_time && (
                                                            <small className="text-muted d-block">
                                                                Check-out: {employee.check_out_time}
                                                            </small>
                                                        )}
                                                        {employee.work_hours > 0 && (
                                                            <small className="text-info d-block mt-1">
                                                                Work: {employee.work_hours}h
                                                            </small>
                                                        )}
                                                    </div>
                                                )}
                                                {selectedStatus === 'on_leave' && (
                                                    <Badge bg="secondary">
                                                        {employee.leave_type || 'On Leave'}
                                                    </Badge>
                                                )}
                                                {selectedStatus === 'half_day' && (
                                                    <div>
                                                        <Badge bg="info" className="d-block mb-1">Half Day</Badge>
                                                        {employee.check_in_time && (
                                                            <small className="text-muted d-block">In: {employee.check_in_time}</small>
                                                        )}
                                                        {employee.check_out_time && (
                                                            <small className="text-muted d-block">Out: {employee.check_out_time}</small>
                                                        )}
                                                        {employee.work_hours > 0 && (
                                                            <small className="text-info d-block">Work: {employee.work_hours}h</small>
                                                        )}
                                                    </div>
                                                )}
                                                {selectedStatus === 'absent' && (
                                                    <div>
                                                        <Badge bg="danger" className="d-block mb-1">
                                                            Absent
                                                        </Badge>
                                                        <small className="text-muted">
                                                            Date: {employee.attendance_date || filters.date}
                                                        </small>
                                                    </div>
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
                                    {localSearchTerm ? 'Try adjusting your search criteria.' : `There are no employees with ${config.label.toLowerCase()} status for the selected filters.`}
                                </p>
                            </div>
                        )}
                    </div>
                </Modal.Body>
                <Modal.Footer className="border-top">
                    <div className="d-flex justify-content-between w-100 align-items-center">
                        <small className="text-muted">
                            Showing {filteredEmployees.length} of {modalEmployees.length} employees
                            {(filters.company_id || filters.company_location) && (
                                <span className="ms-2">
                                    • Filtered by {filters.company_id ? getSelectedCompanyName() : ''}
                                    {filters.company_location ? ` → ${getSelectedLocationName()}` : ''}
                                </span>
                            )}
                        </small>
                        <Button variant="secondary" onClick={handleModalClose}>
                            Close
                        </Button>
                    </div>
                </Modal.Footer>
            </Modal>
        );
    };

    // Fetch companies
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
            setCompanies([]);
        } finally {
            setCompaniesLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN]);

    // Fetch all locations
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
            setLocations(data);
        } catch (error) {
            console.error('Error fetching locations:', error);
        } finally {
            setLocationsLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN]);

    // Filter locations based on selected company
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



    // const fetchEmployeesOnLeave = useCallback(async () => {
    //     try {
    //         const headers = {
    //             'Content-Type': 'application/json',
    //             'Authorization': `Bearer ${API_TOKEN}`
    //         };

    //         const params = new URLSearchParams({
    //             date: filters.date,
    //             period_type: filters.period_type,
    //             include_details: 'true',
    //             status: 'current'
    //         });

    //         if (filters.company_id) params.append('company', filters.company_id);
    //         if (filters.company_location) params.append('company_location', filters.company_location);

    //         const response = await fetch(`${API_BASE_URL}/api/dashboard/hr-dashboard/employees-on-leave/?${params}`, {
    //             method: 'GET',
    //             headers: headers
    //         });

    //         if (!response.ok) {
    //             throw new Error(`Failed to fetch employees on leave: ${response.status}`);
    //         }

    //         const data = await response.json();
    //         setEmployeesOnLeaveData(data);
    //     } catch (error) {
    //         console.error('Error fetching employees on leave:', error);
    //     }
    // }, [API_BASE_URL, API_TOKEN, filters]);

    // const fetchHolidays = useCallback(async () => {
    //     try {
    //         const headers = {
    //             'Content-Type': 'application/json',
    //             'Authorization': `Bearer ${API_TOKEN}`
    //         };

    //         const selectedDate = new Date(filters.date);
    //         let startDate, endDate;

    //         const formatLocalDate = (date) => {
    //             const year = date.getFullYear();
    //             const month = String(date.getMonth() + 1).padStart(2, '0');
    //             const day = String(date.getDate()).padStart(2, '0');
    //             return `${year}-${month}-${day}`;
    //         };

    //         if (filters.period_type === 'daily') {
    //             startDate = formatLocalDate(selectedDate);
    //             endDate = formatLocalDate(selectedDate);
    //         } else if (filters.period_type === 'weekly') {
    //             const dayOfWeek = selectedDate.getDay();
    //             const startOfWeek = new Date(selectedDate);
    //             startOfWeek.setDate(selectedDate.getDate() - dayOfWeek);

    //             const endOfWeek = new Date(startOfWeek);
    //             endOfWeek.setDate(startOfWeek.getDate() + 6);

    //             startDate = formatLocalDate(startOfWeek);
    //             endDate = formatLocalDate(endOfWeek);
    //         } else if (filters.period_type === 'monthly') {
    //             const firstDayOfMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
    //             const lastDayOfMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 0);

    //             startDate = formatLocalDate(firstDayOfMonth);
    //             endDate = formatLocalDate(lastDayOfMonth);
    //         }

    //         const params = new URLSearchParams({
    //             start_date: startDate,
    //             end_date: endDate,
    //             include_recurring: 'true',
    //             holiday_type: 'all'
    //         });

    //         if (filters.company_id) params.append('company', filters.company_id);
    //         if (filters.company_location) params.append('company_location', filters.company_location);

    //         const response = await fetch(`${API_BASE_URL}/api/dashboard/hr-dashboard/holidays-list/?${params}`, {
    //             method: 'GET',
    //             headers: headers
    //         });

    //         if (!response.ok) {
    //             throw new Error(`Failed to fetch holidays: ${response.status}`);
    //         }

    //         const data = await response.json();
    //         setHolidaysData(data);
    //     } catch (error) {
    //         console.error('Error fetching holidays:', error);
    //     }
    // }, [API_BASE_URL, API_TOKEN, filters]);

    const getCurrentPeriodDateRange = () => {
        if (filters.period_type === 'daily') {
            return new Date(filters.date).toLocaleDateString('en-US', {
                month: 'long',
                day: 'numeric',
                year: 'numeric'
            });
        } else if (filters.period_type === 'monthly') {
            const date = new Date(filters.date);
            const firstDayOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
            const lastDayOfMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0);

            const formatLocalDate = (date) => {
                const year = date.getFullYear();
                const month = String(date.getMonth() + 1).padStart(2, '0');
                const day = String(date.getDate()).padStart(2, '0');
                return `${year}-${month}-${day}`;
            };

            const startDate = formatLocalDate(firstDayOfMonth);
            const endDate = formatLocalDate(lastDayOfMonth);
            return `${startDate} to ${endDate}`;
        } else {
            const date = new Date(filters.date);
            const dayOfWeek = date.getDay();
            const startOfWeek = new Date(date);
            startOfWeek.setDate(date.getDate() - dayOfWeek);
            const endOfWeek = new Date(startOfWeek);
            endOfWeek.setDate(startOfWeek.getDate() + 6);

            return `${startOfWeek.toLocaleDateString()} to ${endOfWeek.toLocaleDateString()}`;
        }
    };

    // const fetchAttendanceAnalytics = useCallback(async () => {
    //     try {
    //         const headers = {
    //             'Content-Type': 'application/json',
    //             'Authorization': `Bearer ${API_TOKEN}`
    //         };

    //         const params = new URLSearchParams({
    //             date: filters.date,
    //             period_type: filters.period_type,
    //             include_details: 'true'
    //         });

    //         if (filters.company_id) params.append('company', filters.company_id);
    //         if (filters.company_location) params.append('company_location', filters.company_location);

    //         const response = await fetch(`${API_BASE_URL}/api/dashboard/hr-dashboard/attendace-analytics/?${params}`, {
    //             method: 'GET',
    //             headers: headers
    //         });

    //         if (!response.ok) {
    //             throw new Error(`Failed to fetch attendance analytics: ${response.status}`);
    //         }

    //         const data = await response.json();
    //         setAttendanceData(data);
    //     } catch (error) {
    //         console.error('Error fetching attendance analytics:', error);
    //     }
    // }, [API_BASE_URL, API_TOKEN, filters]);

    const fetchEmployeesOnLeaveWithParams = useCallback(async (filtersToUse = filters) => {
        try {
            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`
            };

            const params = new URLSearchParams({
                date: filtersToUse.date,
                period_type: filtersToUse.period_type,
                include_details: 'true',
                status: 'current'
            });

            if (filtersToUse.company_id) params.append('company', filtersToUse.company_id);
            if (filtersToUse.company_location) params.append('company_location', filtersToUse.company_location);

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

    const fetchHolidaysWithParams = useCallback(async (filtersToUse = filters) => {
        try {
            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`
            };

            const selectedDate = new Date(filtersToUse.date);
            let startDate, endDate;

            const formatLocalDate = (date) => {
                const year = date.getFullYear();
                const month = String(date.getMonth() + 1).padStart(2, '0');
                const day = String(date.getDate()).padStart(2, '0');
                return `${year}-${month}-${day}`;
            };

            if (filtersToUse.period_type === 'daily') {
                startDate = formatLocalDate(selectedDate);
                endDate = formatLocalDate(selectedDate);
            } else if (filtersToUse.period_type === 'weekly') {
                const dayOfWeek = selectedDate.getDay();
                const startOfWeek = new Date(selectedDate);
                startOfWeek.setDate(selectedDate.getDate() - dayOfWeek);

                const endOfWeek = new Date(startOfWeek);
                endOfWeek.setDate(startOfWeek.getDate() + 6);

                startDate = formatLocalDate(startOfWeek);
                endDate = formatLocalDate(endOfWeek);
            } else if (filtersToUse.period_type === 'monthly') {
                const firstDayOfMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
                const lastDayOfMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 0);

                startDate = formatLocalDate(firstDayOfMonth);
                endDate = formatLocalDate(lastDayOfMonth);
            }

            const params = new URLSearchParams({
                start_date: startDate,
                end_date: endDate,
                include_recurring: 'true',
                holiday_type: 'all'
            });

            if (filtersToUse.company_id) params.append('company', filtersToUse.company_id);
            if (filtersToUse.company_location) params.append('company_location', filtersToUse.company_location);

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

    const fetchAttendanceAnalyticsWithParams = useCallback(async (filtersToUse = filters) => {
        try {
            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`
            };

            const params = new URLSearchParams({
                date: filtersToUse.date,
                period_type: filtersToUse.period_type,
                include_details: 'true'
            });

            if (filtersToUse.company_id) params.append('company', filtersToUse.company_id);
            if (filtersToUse.company_location) params.append('company_location', filtersToUse.company_location);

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

    const fetchEmployeesOnLeave = useCallback(() => fetchEmployeesOnLeaveWithParams(filters), [fetchEmployeesOnLeaveWithParams, filters]);
    const fetchHolidays = useCallback(() => fetchHolidaysWithParams(filters), [fetchHolidaysWithParams, filters]);
    const fetchAttendanceAnalytics = useCallback(() => fetchAttendanceAnalyticsWithParams(filters), [fetchAttendanceAnalyticsWithParams, filters]);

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

    const handleApplyFilters = async () => {
        if (!uiPermissions.canView) return;

        try {
            setFilterLoading(true);
            setError(null);

            await Promise.all([
                fetchEmployeesOnLeave(),
                fetchHolidays(),
                fetchAttendanceAnalytics()
            ]);

        } catch (error) {
            console.error('Error applying filters:', error);
            setError(error.message);
        } finally {
            setFilterLoading(false);
        }
    };

    const handleApplyFiltersWithParams = async (filtersToUse = filters) => {
        if (!uiPermissions.canView) return;

        try {
            setFilterLoading(true);
            setError(null);

            await Promise.all([
                fetchEmployeesOnLeaveWithParams(filtersToUse),
                fetchHolidaysWithParams(filtersToUse),
                fetchAttendanceAnalyticsWithParams(filtersToUse)
            ]);

        } catch (error) {
            console.error('Error applying filters:', error);
            setError(error.message);
        } finally {
            setFilterLoading(false);
        }
    };

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchCompanies();
            fetchAllLocations();
        }
    }, [permissionsLoading, uiPermissions.canView, fetchCompanies, fetchAllLocations]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView && companies.length > 0 && allLocations.length > 0) {
            if (refreshKey === 0 && !employeesOnLeaveData && !holidaysData && !attendanceData) {
                fetchDashboardData();
            }
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, companies, allLocations, attendanceData, employeesOnLeaveData, holidaysData, fetchDashboardData, refreshKey]);

    const handleFilterChange = (key, value) => {
        setFilters(prev => {
            const newFilters = {
                ...prev,
                [key]: value
            };

            if (key === 'company_id') {
                newFilters.company_location = '';
                filterLocationsByCompany(value);
            }

            // Call API with new filters immediately
            handleApplyFiltersWithParams(newFilters);

            return newFilters;
        });
    };

    const handleRefresh = () => {
        handleApplyFilters();
    };

    const resetFilters = async () => {
        const defaultFilters = {
            company_id: '',
            company_location: '',
            date: new Date().toISOString().split('T')[0],
            period_type: 'daily'
        };

        setFilters(defaultFilters);
        setLocations(allLocations);

        handleApplyFiltersWithParams(defaultFilters);
    };

    const getSelectedCompanyName = () => {
        if (!filters.company_id) return 'All Companies';
        const company = companies.find(c => c.id.toString() === filters.company_id);
        return company ? company.name : 'Selected Company';
    };

    const getSelectedLocationName = () => {
        if (!filters.company_location) return 'All Locations';
        const location = locations.find(l => l.id.toString() === filters.company_location);
        return location ? location.name : 'Selected Location';
    };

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

    if (filterLoading) {
        return (
            <PageAccessGuard featureName="hr-dashboard" requiredAction="view">
                <>
                    <PageTitle subName="Dashboard" title="HR Dashboard" />
                    <Card className="mb-3">
                        <CardBody className="py-3">
                            <div className="d-flex justify-content-between align-items-center mb-3">
                                <div>
                                    <h6 className="mb-0">
                                        <IconifyIcon icon="solar:filter-broken" className="me-2" />
                                        Dashboard Filters
                                    </h6>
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
                                    <Button variant="outline-primary" size="sm" disabled>
                                        <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                        Refresh
                                    </Button>
                                </div>
                            </div>
                            <Row>
                                <Col md={12}>
                                    <div className="text-center py-3">
                                        <div className="d-flex justify-content-center align-items-center">
                                            <div className="spinner-border text-primary me-2" role="status">
                                                <span className="visually-hidden">Loading...</span>
                                            </div>
                                            <span>Applying filters and loading data...</span>
                                        </div>
                                    </div>
                                </Col>
                            </Row>
                        </CardBody>
                    </Card>
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardBody className="text-center py-5">
                                    <div className="d-flex justify-content-center align-items-center">
                                        <div className="spinner-border text-primary" role="status">
                                            <span className="visually-hidden">Loading...</span>
                                        </div>
                                        <span className="ms-2">Loading filtered data...</span>
                                    </div>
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
                <Card className="mb-4 shadow-sm">
                    <CardBody className="p-4">
                        {/* Filter Header */}
                        <div className="d-flex justify-content-between align-items-center mb-4">
                            <div>
                                <h5 className="mb-1 d-flex align-items-center">
                                    <IconifyIcon icon="solar:filter-broken" className="me-2 text-primary" />
                                    Dashboard Filters
                                </h5>
                                <p className="text-muted mb-0 small">
                                    Filter data by company, location, and time period
                                </p>
                            </div>

                            {/* Active Filters Summary */}
                            <div className="d-flex align-items-center gap-2">
                                {(filters.company_id || filters.company_location || filters.period_type !== 'daily') && (
                                    <div className="d-flex align-items-center gap-2">
                                        <span className="small text-muted">Active filters:</span>
                                        {filters.company_id && (
                                            <Badge
                                                bg="primary-subtle"
                                                text="primary"
                                                className="d-flex align-items-center gap-1"
                                            >
                                                <IconifyIcon icon="solar:buildings-2-broken" width={12} />
                                                {getSelectedCompanyName()}
                                                <button
                                                    className="btn-close btn-close-sm ms-1"
                                                    onClick={() => handleFilterChange('company_id', '')}
                                                    style={{ fontSize: '0.6em' }}
                                                />
                                            </Badge>
                                        )}
                                        {filters.company_location && (
                                            <Badge
                                                bg="info-subtle"
                                                text="info"
                                                className="d-flex align-items-center gap-1"
                                            >
                                                <IconifyIcon icon="solar:map-point-broken" width={12} />
                                                {getSelectedLocationName()}
                                                <button
                                                    className="btn-close btn-close-sm ms-1"
                                                    onClick={() => handleFilterChange('company_location', '')}
                                                    style={{ fontSize: '0.6em' }}
                                                />
                                            </Badge>
                                        )}
                                        {filters.period_type !== 'daily' && (
                                            <Badge
                                                bg="warning-subtle"
                                                text="warning"
                                                className="d-flex align-items-center gap-1"
                                            >
                                                <IconifyIcon icon="solar:calendar-broken" width={12} />
                                                {filters.period_type}
                                                <button
                                                    className="btn-close btn-close-sm ms-1"
                                                    onClick={() => handleFilterChange('period_type', 'daily')}
                                                    style={{ fontSize: '0.6em' }}
                                                />
                                            </Badge>
                                        )}
                                    </div>
                                )}

                                {/* <div className="vr mx-2" /> */}

                                <div className="d-flex gap-2">
                                    <Button
                                        variant="primary"
                                        size="sm"
                                        onClick={handleRefresh}
                                        disabled={filterLoading}
                                        className="d-flex align-items-center"
                                    >
                                        {filterLoading ? (
                                            <>
                                                <div className="spinner-border spinner-border-sm me-1" role="status" />
                                                Refreshing...
                                            </>
                                        ) : (
                                            <>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" width={14} />
                                                Refresh
                                            </>
                                        )}
                                    </Button>
                                </div>
                            </div>
                        </div>

                        {/* Filter Controls */}
                        <Row className="g-3">
                            {/* Company Filter */}
                            <Col lg={3} md={6}>
                                <div className="filter-group">
                                    <label className="form-label fw-medium text-dark mb-2 d-flex align-items-center">
                                        <IconifyIcon icon="solar:buildings-2-broken" className="me-2 text-primary" width={16} />
                                        Company
                                        {companiesLoading && (
                                            <div className="spinner-border spinner-border-sm ms-2 text-primary" role="status" />
                                        )}
                                    </label>
                                    <div className="position-relative">
                                        <Form.Select
                                            value={filters.company_id}
                                            onChange={(e) => handleFilterChange('company_id', e.target.value)}
                                            disabled={companiesLoading || filterLoading}
                                            className={`form-select ${filters.company_id ? 'border-primary' : ''}`}
                                        >
                                            <option value="">All Companies</option>
                                            {companies.map(company => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name} {company.short_name && `(${company.short_name})`}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        {filters.company_id && (
                                            <button
                                                className="btn btn-link position-absolute end-0 top-50 translate-middle-y me-4 p-0"
                                                onClick={() => handleFilterChange('company_id', '')}
                                                style={{ zIndex: 5 }}
                                            >
                                                <IconifyIcon icon="solar:close-circle-broken" className="text-muted" width={16} />
                                            </button>
                                        )}
                                    </div>
                                    {companies.length === 0 && !companiesLoading && (
                                        <small className="text-danger mt-1 d-block">No companies available</small>
                                    )}
                                </div>
                            </Col>

                            {/* Location Filter */}
                            <Col lg={3} md={6}>
                                <div className="filter-group">
                                    <label className="form-label fw-medium text-dark mb-2 d-flex align-items-center">
                                        <IconifyIcon icon="solar:map-point-broken" className="me-2 text-info" width={16} />
                                        Location
                                        {locationsLoading && (
                                            <div className="spinner-border spinner-border-sm ms-2 text-info" role="status" />
                                        )}
                                    </label>
                                    <div className="position-relative">
                                        <Form.Select
                                            value={filters.company_location}
                                            onChange={(e) => handleFilterChange('company_location', e.target.value)}
                                            disabled={locationsLoading || (filters.company_id && locations.length === 0) || filterLoading}
                                            className={`form-select ${filters.company_location ? 'border-info' : ''}`}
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
                                        {filters.company_location && (
                                            <button
                                                className="btn btn-link position-absolute end-0 top-50 translate-middle-y me-4 p-0"
                                                onClick={() => handleFilterChange('company_location', '')}
                                                style={{ zIndex: 5 }}
                                            >
                                                <IconifyIcon icon="solar:close-circle-broken" className="text-muted" width={16} />
                                            </button>
                                        )}
                                    </div>
                                    {filters.company_id && locations.length === 0 && !locationsLoading && (
                                        <small className="text-warning mt-1 d-block">
                                            <IconifyIcon icon="solar:info-circle-broken" className="me-1" width={12} />
                                            No locations found for selected company
                                        </small>
                                    )}
                                </div>
                            </Col>

                            {/* Date Filter */}
                            <Col lg={3} md={6}>
                                <div className="filter-group">
                                    <label className="form-label fw-medium text-dark mb-2 d-flex align-items-center">
                                        <IconifyIcon icon="solar:calendar-date-broken" className="me-2 text-success" width={16} />
                                        Date
                                    </label>
                                    <Form.Control
                                        type="date"
                                        value={filters.date}
                                        onChange={(e) => handleFilterChange('date', e.target.value)}
                                        disabled={filterLoading}
                                        className="form-control"
                                    />
                                </div>
                            </Col>

                            {/* Period Filter */}
                            <Col lg={3} md={6}>
                                <div className="filter-group">
                                    <label className="form-label fw-medium text-dark mb-2 d-flex align-items-center">
                                        <IconifyIcon icon="solar:chart-2-broken" className="me-2 text-warning" width={16} />
                                        Period
                                    </label>
                                    <Form.Select
                                        value={filters.period_type}
                                        onChange={(e) => handleFilterChange('period_type', e.target.value)}
                                        disabled={filterLoading}
                                        className={`form-select ${filters.period_type !== 'daily' ? 'border-warning' : ''}`}
                                    >
                                        <option value="daily">Daily View</option>
                                        <option value="weekly">Weekly View</option>
                                        <option value="monthly">Monthly View</option>
                                    </Form.Select>
                                </div>
                            </Col>

                        </Row>

                        {/* Current Selection Summary */}
                        {(filters.company_id || filters.company_location || filters.period_type !== 'daily') && (
                            <div className="mt-4 pt-3 border-top">
                                <div className="d-flex align-items-center justify-content-between">
                                    <div className="d-flex align-items-center text-muted small">
                                        <IconifyIcon icon="solar:eye-broken" className="me-2" />
                                        <span>
                                            Viewing {filters.period_type} data for{' '}
                                            {filters.date && (
                                                <strong>{getCurrentPeriodDateRange()}</strong>
                                            )}
                                            {filters.company_id && (
                                                <span> • Company: <strong>{getSelectedCompanyName()}</strong></span>
                                            )}
                                            {filters.company_location && (
                                                <span> • Location: <strong>{getSelectedLocationName()}</strong></span>
                                            )}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}
                    </CardBody>
                </Card>

                {/* Quick Stats */}
                <Row className="mb-3">
                    <Col md={2} sm={6}>
                        <StatCard
                            title="Total Employees"
                            value={attendanceData?.attendance_summary?.total_eligible_employees || 0}
                            icon="solar:users-group-rounded-broken"
                            iconColor="primary"
                            bgColor="primary"
                        />
                    </Col>
                    <Col md={2} sm={6}>
                        <StatCard
                            title="Total Attendance"
                            value={attendanceData?.attendance_summary?.attendance_counts?.total_attendance || 0}
                            icon="solar:user-broken"
                            iconColor="warning"
                            bgColor="warning"
                        />
                    </Col>
                    <Col md={2} sm={6}>
                        <StatCard
                            title="On Time"
                            value={attendanceData?.attendance_summary?.attendance_counts?.present || 0}
                            icon="solar:user-check-broken"
                            iconColor="success"
                            bgColor="success"
                        />
                    </Col>
                    <Col md={2} sm={6}>
                        <StatCard
                            title="Absent"
                            value={attendanceData?.attendance_summary?.attendance_counts?.absent || 0}
                            icon="solar:user-minus-broken"
                            iconColor="danger"
                            bgColor="danger"
                        />
                    </Col>
                    <Col md={2} sm={6}>
                        <StatCard
                            title="Leave"
                            value={attendanceData?.attendance_summary?.attendance_counts?.on_leave || 0}
                            icon="solar:user-minus-broken"
                            iconColor="primary"
                            bgColor="primary"
                        />
                    </Col>
                    <Col md={2} sm={6}>
                        <StatCard
                            title={`Remaining Holidays for ${getCurrentPeriodDateRange()}`}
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
                                        Holidays for {filters.period_type.charAt(0).toUpperCase() + filters.period_type.slice(1)} Period
                                    </CardTitle>
                                    <p className="fs-13 mb-0 text-muted">{getCurrentPeriodDateRange()}</p>
                                </div>
                                <Badge bg="success" className="fs-6">
                                    {holidaysData?.summary?.total_holidays || 0}
                                </Badge>
                            </CardHeader>
                            <CardBody>
                                {holidaysData?.holidays?.length > 0 ? (
                                    <div>
                                        {holidaysData.holidays.slice(0, 5).map((holiday, index) => (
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
                                                            {holiday.days_until === 0 ? 'Today' : holiday.days_until === 1 ? 'Tomorrow' : `${holiday.days_until} days left`}
                                                        </Badge>
                                                    )}
                                                </div>
                                            </div>
                                        ))}

                                        {holidaysData.holidays.length > 5 && (
                                            <div className="text-center mt-3">
                                                <Button
                                                    variant="outline-primary"
                                                    size="sm"
                                                    onClick={() => setShowHolidaysModal(true)}
                                                >
                                                    <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                                    View All ({holidaysData.holidays.length})
                                                </Button>
                                            </div>
                                        )}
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
                                            {Object.entries(attendanceData?.attendance_summary?.attendance_counts || {})
                                                .filter(([status]) => status !== 'total_attendance')
                                                .map(([status, count]) => {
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
                    </Col>
                </Row>

                {/* Holidays Modal */}
                <Modal
                    show={showHolidaysModal}
                    onHide={() => setShowHolidaysModal(false)}
                    size="lg"
                    scrollable
                >
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:calendar-date-broken" className="me-2" />
                            All Holidays for {filters.period_type.charAt(0).toUpperCase() + filters.period_type.slice(1)} Period
                        </Modal.Title>
                    </Modal.Header>

                    <div className="modal-header bg-light border-bottom">
                        <div className="w-100">
                            <p className="mb-0 text-muted">{getCurrentPeriodDateRange()}</p>
                            <div className="d-flex justify-content-between align-items-center mt-2">
                                <Badge bg="success">
                                    Total: {holidaysData?.holidays?.length || 0} holidays
                                </Badge>
                                {(filters.company_id || filters.company_location) && (
                                    <div>
                                        {filters.company_id && (
                                            <Badge bg="primary" className="me-1">
                                                {getSelectedCompanyName()}
                                            </Badge>
                                        )}
                                        {filters.company_location && (
                                            <Badge bg="info">
                                                {getSelectedLocationName()}
                                            </Badge>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <Modal.Body>
                        {holidaysData?.holidays?.length > 0 ? (
                            <div className="row">
                                {holidaysData.holidays.map((holiday, index) => (
                                    <div key={index} className="col-md-6 mb-3">
                                        <div className="card h-100">
                                            <div className="card-body">
                                                <div className="d-flex align-items-start">
                                                    <div className="avatar bg-success bg-opacity-10 rounded flex-centered me-3">
                                                        <IconifyIcon icon="solar:calendar-broken" className="text-success" />
                                                    </div>
                                                    <div className="flex-grow-1">
                                                        <h6 className="mb-1">{holiday.name}</h6>
                                                        <p className="text-muted mb-2">
                                                            {new Date(holiday.actual_date).toLocaleDateString('en-US', {
                                                                weekday: 'long',
                                                                year: 'numeric',
                                                                month: 'long',
                                                                day: 'numeric'
                                                            })}
                                                        </p>
                                                        {holiday.description && (
                                                            <p className="text-muted small mb-2">{holiday.description}</p>
                                                        )}
                                                        <div className="d-flex flex-wrap gap-1">
                                                            {holiday.holiday_type && (
                                                                <Badge bg="outline-secondary" className="small">
                                                                    {holiday.holiday_type}
                                                                </Badge>
                                                            )}
                                                            {holiday.is_recurring && (
                                                                <Badge bg="outline-info" className="small">
                                                                    Recurring
                                                                </Badge>
                                                            )}
                                                            {holiday.is_upcoming && holiday.days_until >= 0 && (
                                                                <Badge
                                                                    bg={holiday.days_until === 0 ? 'danger' : holiday.days_until <= 7 ? 'warning' : 'info'}
                                                                    className="small"
                                                                >
                                                                    {holiday.days_until === 0 ? 'Today' :
                                                                        holiday.days_until === 1 ? 'Tomorrow' :
                                                                            `${holiday.days_until} days left`}
                                                                </Badge>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-5">
                                <IconifyIcon icon="solar:calendar-broken" className="fs-48 text-muted mb-3" />
                                <h6 className="text-muted">No Holidays Found</h6>
                                <p className="text-muted mb-0">No holidays scheduled for the selected period.</p>
                            </div>
                        )}
                    </Modal.Body>

                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowHolidaysModal(false)}>
                            Close
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Employee Status Modal */}
                <EmployeeStatusModal />
                <style jsx>{`
                    .filter-group {
  position: relative;
}

.filter-group .form-label {
  font-size: 0.875rem;
  font-weight: 600;
  margin-bottom: 0.5rem;
  color: #495057;
}

.filter-group .form-select,
.filter-group .form-control {
  transition: all 0.2s ease-in-out;
  border: 1.5px solid #dee2e6;
}

.filter-group .form-select:focus,
.filter-group .form-control:focus {
  border-color: #0d6efd;
  box-shadow: 0 0 0 0.2rem rgba(13, 110, 253, 0.15);
}

.filter-group .form-select.border-primary {
  border-color: #0d6efd !important;
  background-color: rgba(13, 110, 253, 0.05);
}

.filter-group .form-select.border-info {
  border-color: #0dcaf0 !important;
  background-color: rgba(13, 202, 240, 0.05);
}

.filter-group .form-select.border-warning {
  border-color: #ffc107 !important;
  background-color: rgba(255, 193, 7, 0.05);
}

/* Badge improvements */
.badge.bg-primary-subtle {
  background-color: rgba(13, 110, 253, 0.1) !important;
  border: 1px solid rgba(13, 110, 253, 0.2);
}

.badge.bg-info-subtle {
  background-color: rgba(13, 202, 240, 0.1) !important;
  border: 1px solid rgba(13, 202, 240, 0.2);
}

.badge.bg-warning-subtle {
  background-color: rgba(255, 193, 7, 0.1) !important;
  border: 1px solid rgba(255, 193, 7, 0.2);
}

/* Enhanced button styles */
.btn-outline-secondary:hover {
  transform: translateY(-1px);
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.btn-primary:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(13, 110, 253, 0.3);
}

/* Loading state improvements */
.filter-loading-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10;
  border-radius: 0.375rem;
}

/* Mobile responsive improvements */
@media (max-width: 768px) {
  .filter-group .form-label {
    font-size: 0.8rem;
    margin-bottom: 0.25rem;
  }
  
  .badge {
    font-size: 0.7rem;
  }
  
  .filter-group {
    margin-bottom: 1rem;
  }
}

/* Animation for filter changes */
@keyframes filterApplied {
  0% { background-color: rgba(40, 167, 69, 0.1); }
  100% { background-color: transparent; }
}

.filter-applied {
  animation: filterApplied 1s ease-out;
}
                `}</style>
            </>
        </PageAccessGuard>
    );
};

export default HRDashboardPage;