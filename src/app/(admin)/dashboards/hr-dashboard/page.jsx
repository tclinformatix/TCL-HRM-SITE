'use client';

import UniversalDatePicker from '@/components/form/UniversalDatePicker'
// pages/hr-dashboard/page.jsx


import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Card, CardBody, CardHeader, CardTitle, Col, Row, Alert, Badge, Form, Dropdown, DropdownItem, DropdownMenu, DropdownToggle, Modal, InputGroup, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import PageTitle from '@/components/ui/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { getAllEmployees } from '@/helpers/employeeData'; // Add this import if not already present
import BaseURL from '@/components/utils/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import { Doughnut } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip as ChartTooltip,
    Legend,
    ArcElement,
    RadialLinearScale,
    PointElement,
} from 'chart.js';
import { Bar, PolarArea } from 'react-chartjs-2';
import { secureTokenManager } from '@/utils/secureTokenManager';
import formatDateText from '@/utils/formatDateText';
import formatTime from '@/utils/formatTime';
import formatTimeHours from '@/utils/formatTimeHours';

// Register Chart.js components
ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    ChartTooltip,
    Legend,
    ArcElement,
    RadialLinearScale,
    PointElement,
);

const HRDashboardPage = () => {
    // ✅ PERMISSIONS: Hook for HR dashboard permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('hr-dashboard', ['view', 'excel_export']);

    // ✅ PERMISSIONS: UI permissions object
    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        isReadOnly: true, // HR dashboard is view-only
        isSuperUser: isSuperUser,
        canViewAttendance: hasPermission('view'),
        canExportAttendance: hasPermission('view'),
        canExcelExport: hasPermission('excel_export'), // ADD THIS NEW PERMISSION
        canAnalyzeAttendance: hasPermission('view')
    }), [hasPermission, isSuperUser]);


    // State management
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [employeesOnLeaveData, setEmployeesOnLeaveData] = useState(null);
    const [holidaysData, setHolidaysData] = useState(null);
    const [attendanceData, setAttendanceData] = useState(null);
    const [refreshKey, setRefreshKey] = useState(0);

    // 3. ADD THESE NEW STATE VARIABLES (after existing state variables around line 50)
    const [employeeData, setEmployeeData] = useState([]);
    const [employeeDataLoading, setEmployeeDataLoading] = useState(false);
    const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
    const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');


    // Attendance export states
    const [showAttendanceReportModal, setShowAttendanceReportModal] = useState(false);
    const [showAttendanceReportSelectionModal, setShowAttendanceReportSelectionModal] = useState(false);
    const [showCustomRangeModal, setShowCustomRangeModal] = useState(false);
    const [showCompanyAttendanceExportModal, setShowCompanyAttendanceExportModal] = useState(false);
    const [attendanceReportData, setAttendanceReportData] = useState(null);
    const [attendanceReportLoading, setAttendanceReportLoading] = useState(false);
    const [attendanceExportLoading, setAttendanceExportLoading] = useState(false);
    const [customRangeStartDate, setCustomRangeStartDate] = useState('');
    const [customRangeEndDate, setCustomRangeEndDate] = useState('');
    const [selectedAttendanceExportFormat, setSelectedAttendanceExportFormat] = useState('pdf');
    const [attendanceExportType, setAttendanceExportType] = useState('daily'); // 'daily' or 'monthly'
    const [customRangeType, setCustomRangeType] = useState('employee'); // 'employee' or 'company'
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    const [showEmployeeExcelModal, setShowEmployeeExcelModal] = useState(false);
    const [showCompanyExcelModal, setShowCompanyExcelModal] = useState(false);
    const [excelExportType, setExcelExportType] = useState('daily'); // 'daily', 'weekly', 'monthly'

    // Pending requests states
    const [pendingRequests, setPendingRequests] = useState({
        leave_request: [],
        regularization_requests: [],
        payroll_requests: [],
        investment_requests: [],
        encashment_requests: [],      // ADD THIS
        change_working_requests: [],   // ADD THIS
        salary_appraisal_requests: []  // ADD THIS
    });
    const [pendingRequestsLoading, setPendingRequestsLoading] = useState(false);
    const [showPendingRequestsModal, setShowPendingRequestsModal] = useState(false);
    const [selectedRequestType, setSelectedRequestType] = useState('');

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
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // Optimized alert function
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 4000);
    }, []);

    // Add SafeChart component
    const SafeChart = ({ chartConfig, type, height = 350 }) => {
        const chartRef = useRef(null);
        const [chartReady, setChartReady] = useState(false);
        const [hasError, setHasError] = useState(false);

        useEffect(() => {
            const timer = setTimeout(() => {
                try {
                    if (!chartConfig || !chartConfig.data || !chartConfig.options) {
                        throw new Error('Invalid chart configuration');
                    }
                    setChartReady(true);
                    setHasError(false);
                } catch (error) {
                    setHasError(true);
                    setChartReady(false);
                }
            }, 200);

            return () => clearTimeout(timer);
        }, [chartConfig]);

        if (hasError) {
            return (
                <div className="d-flex align-items-center justify-content-center flex-column" style={{ height: `${height}px` }}>
                    <IconifyIcon icon="solar:chart-broken" className="fs-48 text-muted mb-2" />
                    <p className="text-muted mb-1">Chart Data Error</p>
                    <small className="text-muted">Unable to display chart with current data</small>
                </div>
            );
        }

        if (!chartReady) {
            return (
                <div className="d-flex align-items-center justify-content-center" style={{ height: `${height}px` }}>
                    <div className="text-center">
                        <Spinner animation="border" variant="primary" size="sm" />
                        <p className="mt-2 mb-0 text-muted">Preparing chart...</p>
                    </div>
                </div>
            );
        }

        try {
            const ChartComponent = type === 'bar' ? Bar : PolarArea;

            return (
                <div style={{ width: '100%', height: `${height}px` }}>
                    <ChartComponent
                        ref={chartRef}
                        data={chartConfig.data}
                        options={{
                            ...chartConfig.options,
                            maintainAspectRatio: false,
                            responsive: true,
                        }}
                        height={height}
                    />
                </div>
            );
        } catch (error) {
            return (
                <div className="d-flex align-items-center justify-content-center flex-column" style={{ height: `${height}px` }}>
                    <IconifyIcon icon="solar:chart-broken" className="fs-48 text-muted mb-2" />
                    <p className="text-muted mb-1">Rendering Error</p>
                    <small className="text-muted">{error.message}</small>
                </div>
            );
        }
    };

    // Add chart helper functions
    const getEmployeeAttendanceChart = useCallback((data) => {
        try {
            if (!data || !data.summary) {
                return {
                    data: {
                        labels: ['Present', 'Late', 'Absent'],
                        datasets: [{
                            label: 'Days',
                            data: [0, 0, 0],
                            backgroundColor: ['#28a745', '#ffc107', '#dc3545']
                        }]
                    },
                    options: {
                        plugins: { legend: { display: false } },
                        scales: { y: { beginAtZero: true } }
                    }
                };
            }

            const summary = data.summary;
            const presentDays = summary.present_days || 0;
            const lateDays = summary.late_days || 0;
            const absentDays = summary.absent_days || 0;

            return {
                data: {
                    labels: ['Present Days', 'Late Days', 'Absent Days'],
                    datasets: [{
                        label: 'Days',
                        data: [presentDays, lateDays, absentDays],
                        backgroundColor: [
                            'rgba(40, 167, 69, 0.8)',
                            'rgba(255, 193, 7, 0.8)',
                            'rgba(220, 53, 69, 0.8)'
                        ],
                        borderColor: [
                            '#28a745',
                            '#ffc107',
                            '#dc3545'
                        ],
                        borderWidth: 2,
                        borderRadius: 8,
                        borderSkipped: false,
                    }]
                },
                options: {
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            callbacks: {
                                label: function (context) {
                                    const value = context.parsed.y;
                                    return `${context.label}: ${value.toFixed(0)} day${value !== 1 ? 's' : ''}`;
                                }
                            }
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: {
                                stepSize: 1,
                                callback: function (value) {
                                    return Number.isInteger(value) ? value.toFixed(0) : '';
                                }
                            },
                            title: {
                                display: true,
                                text: 'Number of Days',
                                font: { size: 14, weight: 'bold' }
                            }
                        },
                        x: {
                            ticks: { font: { size: 12 } }
                        }
                    },
                    animation: {
                        duration: 1000,
                        easing: 'easeInOutQuart'
                    }
                }
            };
        } catch (error) {
            return {
                data: {
                    labels: ['Present', 'Late', 'Absent'],
                    datasets: [{
                        label: 'Days',
                        data: [0, 0, 0],
                        backgroundColor: ['#28a745', '#ffc107', '#dc3545']
                    }]
                },
                options: {
                    plugins: { legend: { display: false } },
                    scales: { y: { beginAtZero: true } }
                }
            };
        }
    }, []);

    // Add status badge helper
    const getStatusBadgeClass = useCallback((status) => {
        const colors = {
            'present': 'success',
            'absent': 'danger',
            'late': 'warning',
            'half day': 'info',
            'on leave': 'secondary',
            'exchanged leave': 'primary',
            'holiday': 'primary',
            'weekend': 'dark',
            'no_record': 'danger'
        };
        return colors[status?.toLowerCase()] || 'light';
    }, []);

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
                                <AppButton
                                    variant="outline-secondary"
                                    onClick={() => setLocalSearchTerm('')}
                                    className="border-start-0"
                                >
                                    <IconifyIcon icon="solar:close-circle-broken" />
                                </AppButton>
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
                                {' '}• Date: {formatDateText(filters.date)}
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
                                                            Check-in: {formatTime(employee.check_in_time)}
                                                        </small>
                                                        <small className="text-muted d-block">
                                                            Check-out: {formatTime(employee.check_out_time)}
                                                        </small>
                                                        {employee.work_hours > 0 && (
                                                            <small className="text-success d-block">
                                                                Work Hours: {formatTimeHours(employee.work_hours)}
                                                                {employee.overtime_hours > 0 && ` • Overtime: ${formatTimeHours(employee.overtime_hours)}`}
                                                            </small>
                                                        )}
                                                    </div>
                                                )}
                                                {selectedStatus === 'late' && (
                                                    <div>
                                                        {employee.check_in_time && (
                                                            <small className="text-warning d-block">
                                                                Late Check-in: {formatTime(employee.check_in_time)}
                                                            </small>
                                                        )}
                                                        {employee.check_out_time && (
                                                            <small className="text-muted d-block">
                                                                Check-out: {formatTime(employee.check_out_time)}
                                                            </small>
                                                        )}
                                                        {employee.work_hours > 0 && (
                                                            <small className="text-info d-block mt-1">
                                                                Work: {formatTimeHours(employee.work_hours)}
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
                                                            <small className="text-muted d-block">In: {formatTime(employee.check_in_time)}</small>
                                                        )}
                                                        {employee.check_out_time && (
                                                            <small className="text-muted d-block">Out: {formatTime(employee.check_out_time)}</small>
                                                        )}
                                                        {employee.work_hours > 0 && (
                                                            <small className="text-info d-block">Work: {formatTimeHours(employee.work_hours)}</small>
                                                        )}
                                                    </div>
                                                )}
                                                {selectedStatus === 'absent' && (
                                                    <div>
                                                        <Badge bg="danger" className="d-block mb-1">
                                                            Absent
                                                        </Badge>
                                                        <small className="text-muted">
                                                            Date: {formatDateText(employee.attendance_date || filters.date)}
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
                        <AppButton variant="secondary" onClick={handleModalClose}>
                            Close
                        </AppButton>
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


    const fetchPendingRequests = useCallback(async () => {
        if (!uiPermissions.canView) return;

        try {
            setPendingRequestsLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/dashboard/hr-dashboard/pending-requests/`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                throw new Error('Failed to fetch pending requests');
            }

            const result = await response.json();
            setPendingRequests(result.data || {
                leave_request: [],
                regularization_requests: [],
                payroll_requests: [],
                investment_requests: []
            });
            console.log('Fetched pending requests:', result.data);
        } catch (error) {
            console.error('Error fetching pending requests:', error);
        } finally {
            setPendingRequestsLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, uiPermissions.canView]);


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


    const fetchEmployeeData = useCallback(async () => {
        try {
            setEmployeeDataLoading(true);
            const employees = await getAllEmployees();
            setEmployeeData(employees);
        } catch (error) {
            console.error('Error fetching employee data:', error);
        } finally {
            setEmployeeDataLoading(false);
        }
    }, []);

    const filteredEmployees = useMemo(() => {
        let filtered = employeeData;

        // Filter by selected company first
        if (filters.company_id && companies.length > 0) {
            const selectedCompanyObj = companies.find(c => c?.id?.toString() === filters.company_id);
            if (selectedCompanyObj?.name) {
                filtered = filtered.filter(emp =>
                    emp.employee_company_name === selectedCompanyObj.name
                );
            }
        }

        return filtered;
    }, [employeeData, filters.company_id, companies]);

    // 5. ADD ATTENDANCE EXPORT FUNCTIONS (after employee data functions)
    const fetchEmployeeAttendanceReport = useCallback(async (employeeId, reportType, date) => {
        if (!uiPermissions.canViewAttendance) {
            showAlert('You do not have permission to view attendance reports');
            return;
        }

        try {
            setAttendanceReportLoading(true);

            // Find employee to get company info
            const employee = employeeData.find(emp => emp.employee_id === employeeId);
            if (!employee) {
                showAlert('Employee not found');
                return;
            }

            // Use the company ID from filters if available, otherwise from employee data
            const companyId = filters.company_id || employee.employee_company;
            if (!companyId) {
                showAlert('Company information is required');
                return;
            }

            const params = new URLSearchParams({
                employee_id: employeeId,
                company_id: companyId
            });

            const monthYear = date.split('-');
            const year = monthYear[0];
            const month = monthYear[1];

            const newDate = reportType === 'monthly' ? `${year}-${month}` : date;

            if (reportType === 'monthly') {
                params.append('month', newDate); // YYYY-MM format
            } else {
                params.append('date', newDate); // YYYY-MM-DD format
            }

            const endpoint = reportType === 'monthly' ? 'employee-monthly-report' :
                reportType === 'weekly' ? 'employee-weekly-report' : 'employee-daily-report';

            const response = await fetch(`${API_BASE_URL}/api/service_attendance/attendance-records/${endpoint}/?${params}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                }
            });

            if (!response.ok) {
                throw new Error(`Failed to fetch ${reportType} report`);
            }

            const data = await response.json();
            setAttendanceReportData({
                ...data,
                report_type: reportType
            });
            setShowAttendanceReportModal(true);

        } catch (error) {
            console.error(`Error fetching ${reportType} attendance report:`, error);
            showAlert(`Failed to fetch ${reportType} attendance report`);
        } finally {
            setAttendanceReportLoading(false);
        }
    }, [uiPermissions.canViewAttendance, employeeData, filters.company_id, API_BASE_URL, API_TOKEN, showAlert]);

    const exportEmployeeAttendancePDF = useCallback(async (employeeId, reportType, date) => {
        if (!uiPermissions.canExportAttendance) {
            showAlert('You do not have permission to export attendance reports');
            return;
        }

        try {
            setAttendanceExportLoading(true);

            const employee = employeeData.find(emp => emp.employee_id === employeeId);
            if (!employee) {
                showAlert('Employee not found');
                return;
            }

            const companyId = filters.company_id || employee.employee_company;
            if (!companyId) {
                showAlert('Company information is required');
                return;
            }

            const params = new URLSearchParams({
                employee_id: employeeId,
                company_id: companyId
            });

            if (reportType === 'monthly') {
                params.append('date', date);
            } else {
                params.append('date', date);
            }

            const endpoint = `employee-${reportType}-pdf`;
            const response = await fetch(`${API_BASE_URL}/api/service_attendance/attendance-records/${endpoint}/?${params}`, {
                headers: { 'Authorization': `Bearer ${API_TOKEN}` }
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;

                // Try to get filename from response headers, fallback to generated name
                const contentDisposition = response.headers.get('content-disposition');
                let filename = `${reportType}_attendance_${employeeId}_${date}.pdf`;

                if (contentDisposition) {
                    const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
                    if (filenameMatch && filenameMatch[1]) {
                        filename = filenameMatch[1].replace(/['"]/g, '');
                    }
                }

                a.download = filename;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
            } else {
                throw new Error('Export failed');
            }
        } catch (error) {
            console.error(`Error exporting ${reportType} PDF:`, error);
            showAlert(`Failed to export ${reportType} PDF report`);
        } finally {
            setAttendanceExportLoading(false);
        }
    }, [uiPermissions.canExportAttendance, employeeData, filters.company_id, API_BASE_URL, API_TOKEN, showAlert]);

    const exportCompanyAttendanceReport = useCallback(async () => {
        if (!uiPermissions.canExportAttendance) {
            showAlert('You do not have permission to export attendance reports');
            return;
        }

        if (!filters.company_id || !filters.date) {
            showAlert('Please select a company and date');
            return;
        }

        try {
            setAttendanceExportLoading(true);

            const params = new URLSearchParams({
                date: filters.date,
                company_id: filters.company_id,
            });

            if (filters.company_location) params.append('location_id', filters.company_location);

            let endpoint;
            if (attendanceExportType === 'daily') endpoint = 'company-daily-pdf';
            else if (attendanceExportType === 'monthly-summarized') endpoint = 'company-monthly-summary-pdf';
            else endpoint = 'company-monthly-calendar-pdf';
            const response = await fetch(`${API_BASE_URL}/api/service_attendance/attendance-records/${endpoint}/?${params}`, {
                headers: { 'Authorization': `Bearer ${API_TOKEN}` }
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;

                // Try to get filename from response headers, fallback to generated name
                const contentDisposition = response.headers.get('content-disposition');
                let filename = `${attendanceExportType}_company_attendance_${filters.date}.pdf`;

                if (contentDisposition) {
                    const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
                    if (filenameMatch && filenameMatch[1]) {
                        filename = filenameMatch[1].replace(/['"]/g, '');
                    }
                }

                a.download = filename;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
                setShowCompanyAttendanceExportModal(false);
            } else {
                throw new Error('Export failed');
            }
        } catch (error) {
            console.error(`Error exporting company ${attendanceExportType} report:`, error);
            showAlert(`Failed to export company ${attendanceExportType} report`);
        } finally {
            setAttendanceExportLoading(false);
        }
    }, [uiPermissions.canExportAttendance, filters, attendanceExportType, API_BASE_URL, API_TOKEN, showAlert]);

    const exportCustomRangeAttendance = useCallback(async (employeeId, format, startDate, endDate) => {
        if (!uiPermissions.canExportAttendance) {
            showAlert('You do not have permission to export attendance reports');
            return;
        }

        try {
            setAttendanceExportLoading(true);

            const params = new URLSearchParams({
                start_date: startDate,
                end_date: endDate,
                company_id: filters.company_id
            });

            if (employeeId) params.append('employee_id', employeeId);
            if (filters.company_location) params.append('location_id', filters.company_location);

            const endpoint = employeeId ? `employee-custom-range-${format}` : `company-custom-range-${format}`;
            const response = await fetch(`${API_BASE_URL}/api/service_attendance/attendance-records/${endpoint}/?${params}`, {
                headers: { 'Authorization': `Bearer ${API_TOKEN}` }
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;

                // Try to get filename from response headers, fallback to generated name
                const contentDisposition = response.headers.get('content-disposition');
                const extension = format === 'pdf' ? 'pdf' : 'xlsx';
                const prefix = employeeId ? `employee_${employeeId}` : 'company';
                let filename = `${prefix}_attendance_${startDate}_to_${endDate}.${extension}`;

                if (contentDisposition) {
                    const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
                    if (filenameMatch && filenameMatch[1]) {
                        filename = filenameMatch[1].replace(/['"]/g, '');
                    }
                }

                a.download = filename;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
                setShowCustomRangeModal(false);
            } else {
                throw new Error('Export failed');
            }
        } catch (error) {
            console.error(`Error exporting custom range ${format}:`, error);
            showAlert(`Failed to export custom range ${format.toUpperCase()} report`);
        } finally {
            setAttendanceExportLoading(false);
        }
    }, [uiPermissions.canExportAttendance, filters.company_id, filters.company_location, API_BASE_URL, API_TOKEN, showAlert]);

    // Handler functions
    const handleAttendanceReportClick = useCallback(() => {
        if (!uiPermissions.canViewAttendance) {
            showAlert('You do not have permission to view attendance reports');
            return;
        }

        if (!selectedEmployeeId) {
            showAlert('Please select an employee first');
            return;
        }

        setShowAttendanceReportSelectionModal(true);
    }, [uiPermissions.canViewAttendance, selectedEmployeeId, showAlert]);

    const handleAttendanceReportTypeSelection = useCallback((reportType) => {
        if (!selectedEmployeeId) return;

        setShowAttendanceReportSelectionModal(false);

        if (reportType === 'custom_range') {
            setCustomRangeType('employee');
            setCustomRangeStartDate('');
            setCustomRangeEndDate('');
            setSelectedAttendanceExportFormat('pdf');
            setShowCustomRangeModal(true);
            return;
        }

        const today = filters.date || new Date().toISOString().split('T')[0];
        fetchEmployeeAttendanceReport(selectedEmployeeId, reportType, today);
    }, [selectedEmployeeId, filters.date, fetchEmployeeAttendanceReport]);

    const handleCompanyAttendanceExportClick = useCallback(() => {
        if (!uiPermissions.canExportAttendance) {
            showAlert('You do not have permission to export attendance reports');
            return;
        }

        if (!filters.company_id) {
            showAlert('Please select a company first');
            return;
        }

        setAttendanceExportType('daily');
        setShowCompanyAttendanceExportModal(true);
    }, [uiPermissions.canExportAttendance, filters.company_id, showAlert]);

    const EnhancedCustomRangeModal = () => (
        <Modal show={showCustomRangeModal} onHide={() => setShowCustomRangeModal(false)} centered>
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon="solar:calendar-search-broken" className="me-2" />
                    Custom Range Export - {customRangeType === 'employee' ? 'Employee' : 'Company'}
                </Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <div className="text-center mb-4">
                    <IconifyIcon
                        icon={customRangeType === 'employee' ? 'solar:user-broken' : 'solar:building-broken'}
                        className="fs-48 text-primary mb-3"
                    />
                    <h5>Export {customRangeType === 'employee' ? 'Employee' : 'Company'} Custom Range Report</h5>
                    {customRangeType === 'employee' && selectedEmployeeId && (
                        <p className="text-muted">
                            Employee: <strong>{employeeData.find(emp => emp.employee_id === selectedEmployeeId)?.employee_full_name || selectedEmployeeId}</strong>
                        </p>
                    )}
                    {customRangeType === 'company' && (
                        <p className="text-muted">
                            Company: <strong>{getSelectedCompanyName()}</strong>
                        </p>
                    )}
                </div>

                <Row className="mb-4">
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label>Start Date</Form.Label>
                            <UniversalDatePicker
                                type="date"
                                value={customRangeStartDate}
                                onChange={(e) => setCustomRangeStartDate(e.target.value)}
                                max={new Date().toISOString().split('T')[0]}
                            />
                        </Form.Group>
                    </Col>
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label>End Date</Form.Label>
                            <UniversalDatePicker
                                type="date"
                                value={customRangeEndDate}
                                onChange={(e) => setCustomRangeEndDate(e.target.value)}
                                min={customRangeStartDate}
                                max={new Date().toISOString().split('T')[0]}
                            />
                        </Form.Group>
                    </Col>
                </Row>

                <h6 className="mb-3">Select Export Format:</h6>
                <div className="row g-3 mb-4">
                    <div className="col-md-6">
                        <Card
                            className={`h-100 cursor-pointer border-2 ${selectedAttendanceExportFormat === 'pdf' ? 'border-danger bg-danger bg-opacity-10' : 'border-light'}`}
                            onClick={() => setSelectedAttendanceExportFormat('pdf')}
                            style={{ cursor: 'pointer' }}
                        >
                            <CardBody className="text-center p-3">
                                <IconifyIcon icon="solar:file-text-broken" className="fs-40 text-danger mb-2" />
                                <h6 className="mb-1">PDF Report</h6>
                                <small className="text-muted">Formatted document (Default)</small>
                            </CardBody>
                        </Card>
                    </div>
                    {uiPermissions.canExcelExport && (
                        <div className="col-md-6">
                            <Card
                                className={`h-100 cursor-pointer border-2 ${selectedAttendanceExportFormat === 'excel' ? 'border-success bg-success bg-opacity-10' : 'border-light'}`}
                                onClick={() => setSelectedAttendanceExportFormat('excel')}
                                style={{ cursor: 'pointer' }}
                            >
                                <CardBody className="text-center p-3">
                                    <IconifyIcon icon="solar:file-excel-broken" className="fs-40 text-success mb-2" />
                                    <h6 className="mb-1">Excel Report</h6>
                                    <small className="text-muted">Spreadsheet data</small>
                                </CardBody>
                            </Card>
                        </div>
                    )}
                </div>

                {!uiPermissions.canExcelExport && (
                    <div className="alert alert-info">
                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                        Excel export requires additional permissions. PDF export is available.
                    </div>
                )}
            </Modal.Body>
            <Modal.Footer>
                <AppButton variant="secondary" onClick={() => setShowCustomRangeModal(false)}>
                    Cancel
                </AppButton>
                <AppButton
                    variant={selectedAttendanceExportFormat === 'pdf' ? 'danger' : 'success'}
                    onClick={() => {
                        const employeeId = customRangeType === 'employee' ? selectedEmployeeId : null;
                        if (selectedAttendanceExportFormat === 'excel') {
                            exportCustomRangeExcel(employeeId, customRangeStartDate, customRangeEndDate);
                        } else {
                            exportCustomRangeAttendance(employeeId, selectedAttendanceExportFormat, customRangeStartDate, customRangeEndDate);
                        }
                    }}
                    disabled={!customRangeStartDate || !customRangeEndDate || attendanceExportLoading}
                >
                    <IconifyIcon
                        icon={selectedAttendanceExportFormat === 'pdf' ? 'solar:file-text-broken' : 'solar:file-excel-broken'}
                        className="me-2"
                    />
                    Export {selectedAttendanceExportFormat.toUpperCase()}
                </AppButton>
            </Modal.Footer>
        </Modal>
    );

    const EmployeeExcelExportModal = () => (
        <Modal show={showEmployeeExcelModal} onHide={() => setShowEmployeeExcelModal(false)} centered>
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon="solar:file-excel-broken" className="me-2 text-success" />
                    Export Employee Excel Report
                </Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <div className="text-center mb-4">
                    <IconifyIcon icon="solar:file-excel-broken" className="fs-48 text-success mb-3" />
                    <h5>Employee Excel Export</h5>
                    <p className="text-muted">
                        Employee: <strong>
                            {employeeData.find(emp => emp.employee_id === selectedEmployeeId)?.employee_full_name || selectedEmployeeId}
                        </strong>
                    </p>
                </div>

                <div className="row g-3 mb-4">
                    <div className="col-md-4">
                        <Card
                            className={`h-100 cursor-pointer border-2 ${excelExportType === 'daily' ? 'border-primary bg-primary bg-opacity-10' : 'border-light'}`}
                            onClick={() => setExcelExportType('daily')}
                            style={{ cursor: 'pointer' }}
                        >
                            <CardBody className="text-center p-3">
                                <IconifyIcon icon="solar:calendar-broken" className="fs-40 text-primary mb-2" />
                                <h6 className="mb-1">Daily</h6>
                                <small className="text-muted">Current date</small>
                            </CardBody>
                        </Card>
                    </div>
                    <div className="col-md-4">
                        <Card
                            className={`h-100 cursor-pointer border-2 ${excelExportType === 'weekly' ? 'border-warning bg-warning bg-opacity-10' : 'border-light'}`}
                            onClick={() => setExcelExportType('weekly')}
                            style={{ cursor: 'pointer' }}
                        >
                            <CardBody className="text-center p-3">
                                <IconifyIcon icon="solar:calendar-linear" className="fs-40 text-warning mb-2" />
                                <h6 className="mb-1">Weekly</h6>
                                <small className="text-muted">7 days</small>
                            </CardBody>
                        </Card>
                    </div>
                    <div className="col-md-4">
                        <Card
                            className={`h-100 cursor-pointer border-2 ${excelExportType === 'monthly' ? 'border-success bg-success bg-opacity-10' : 'border-light'}`}
                            onClick={() => setExcelExportType('monthly')}
                            style={{ cursor: 'pointer' }}
                        >
                            <CardBody className="text-center p-3">
                                <IconifyIcon icon="solar:document-text-broken" className="fs-40 text-success mb-2" />
                                <h6 className="mb-1">Monthly</h6>
                                <small className="text-muted">Full month</small>
                            </CardBody>
                        </Card>
                    </div>
                </div>
            </Modal.Body>
            <Modal.Footer>
                <AppButton variant="secondary" onClick={() => setShowEmployeeExcelModal(false)}>
                    Cancel
                </AppButton>
                <AppButton
                    variant="success"
                    onClick={() => {
                        exportEmployeeExcelReport(selectedEmployeeId, excelExportType, filters.date);
                        setShowEmployeeExcelModal(false);
                    }}
                    disabled={attendanceExportLoading}
                >
                    <IconifyIcon icon="solar:file-excel-broken" className="me-2" />
                    Export Excel
                </AppButton>
            </Modal.Footer>
        </Modal>
    );

    const CompanyExcelExportModal = () => (
        <Modal show={showCompanyExcelModal} onHide={() => setShowCompanyExcelModal(false)} centered>
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon="solar:file-excel-broken" className="me-2 text-success" />
                    Export Company Excel Report
                </Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <div className="text-center mb-4">
                    <IconifyIcon icon="solar:file-excel-broken" className="fs-48 text-success mb-3" />
                    <h5>Company Excel Export</h5>
                    <p className="text-muted">
                        Company: <strong>{getSelectedCompanyName()}</strong>
                    </p>
                </div>

                <div className="bg-light rounded p-3 mb-4">
                    <div className="row text-start">
                        <div className="col-6"><strong>Company:</strong></div>
                        <div className="col-6">{getSelectedCompanyName()}</div>
                        <div className="col-6"><strong>Location:</strong></div>
                        <div className="col-6">{getSelectedLocationName()}</div>
                        <div className="col-6"><strong>Date:</strong></div>
                        <div className="col-6">{filters.date}</div>
                    </div>
                </div>

                <div className="row g-3 mb-4">
                    <div className="col-4">
                        <Card
                            className={`h-100 cursor-pointer border-2 ${excelExportType === 'daily' ? 'border-primary bg-primary bg-opacity-10' : 'border-light'}`}
                            onClick={() => setExcelExportType('daily')}
                            style={{ cursor: 'pointer' }}
                        >
                            <CardBody className="text-center p-3">
                                <IconifyIcon icon="solar:calendar-broken" className="fs-40 text-primary mb-2" />
                                <h6 className="mb-1">Daily</h6>
                                <small className="text-muted">Single day</small>
                            </CardBody>
                        </Card>
                    </div>
                    <div className="col-4">
                        <Card
                            className={`h-100 cursor-pointer border-2 ${excelExportType === 'monthly-summarized' ? 'border-warning bg-warning bg-opacity-10' : 'border-light'}`}
                            onClick={() => setExcelExportType('monthly-summarized')}
                            style={{ cursor: 'pointer' }}
                        >
                            <CardBody className="text-center p-3">
                                <IconifyIcon icon="solar:document-text-broken" className="fs-40 text-warning mb-2" />
                                <h6 className="mb-1">Monthly - Summarized</h6>
                                <small className="text-muted">Summary view</small>
                            </CardBody>
                        </Card>
                    </div>
                    <div className="col-4">
                        <Card
                            className={`h-100 cursor-pointer border-2 ${excelExportType === 'monthly-calendar' ? 'border-success bg-success bg-opacity-10' : 'border-light'}`}
                            onClick={() => setExcelExportType('monthly-calendar')}
                            style={{ cursor: 'pointer' }}
                        >
                            <CardBody className="text-center p-3">
                                <IconifyIcon icon="solar:calendar-broken" className="fs-40 text-success mb-2" />
                                <h6 className="mb-1">Monthly - Calendar</h6>
                                <small className="text-muted">Calendar view</small>
                            </CardBody>
                        </Card>
                    </div>
                </div>
            </Modal.Body>
            <Modal.Footer>
                <AppButton variant="secondary" onClick={() => setShowCompanyExcelModal(false)}>
                    Cancel
                </AppButton>
                <AppButton
                    variant="success"
                    onClick={() => {
                        exportCompanyExcelReport(excelExportType, filters.date);
                        setShowCompanyExcelModal(false);
                    }}
                    disabled={attendanceExportLoading}
                >
                    <IconifyIcon icon="solar:file-excel-broken" className="me-2" />
                    Export {excelExportType === 'daily' ? 'Daily' : excelExportType === 'monthly-summarized' ? 'Monthly Summarized' : 'Monthly Calendar'} Excel
                </AppButton>
            </Modal.Footer>
        </Modal>
    );

    const exportEmployeeExcelReport = useCallback(async (employeeId, reportType, date) => {
        if (!uiPermissions.canExcelExport) {
            showAlert('You do not have permission to export Excel reports');
            return;
        }

        try {
            setAttendanceExportLoading(true);

            const employee = employeeData.find(emp => emp.employee_id === employeeId);
            if (!employee) {
                showAlert('Employee not found');
                return;
            }

            const companyId = filters.company_id || employee.employee_company;
            if (!companyId) {
                showAlert('Company information is required');
                return;
            }

            const params = new URLSearchParams({
                employee_id: employeeId,
                company_id: companyId
            });

            let endpoint = '';
            if (reportType === 'monthly') {
                params.append('date', date); // Will extract month from date
                endpoint = 'employee-monthly-excel';
            } else if (reportType === 'weekly') {
                params.append('date', date);
                endpoint = 'employee-weekly-excel'; // Note: This endpoint might need to be added to backend
            } else {
                params.append('date', date);
                endpoint = 'employee-daily-excel'; // Note: This endpoint might need to be added to backend
            }

            const response = await fetch(`${API_BASE_URL}/api/service_attendance/attendance-records/${endpoint}/?${params}`, {
                headers: { 'Authorization': `Bearer ${API_TOKEN}` }
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;

                // Try to get filename from response headers, fallback to generated name
                const contentDisposition = response.headers.get('content-disposition');
                let filename = `${reportType}_attendance_excel_${employeeId}_${date}.xlsx`;

                if (contentDisposition) {
                    const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
                    if (filenameMatch && filenameMatch[1]) {
                        filename = filenameMatch[1].replace(/['"]/g, '');
                    }
                }

                a.download = filename;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
            } else {
                throw new Error('Export failed');
            }
        } catch (error) {
            console.error(`Error exporting ${reportType} Excel:`, error);
            showAlert(`Failed to export ${reportType} Excel report`);
        } finally {
            setAttendanceExportLoading(false);
        }
    }, [uiPermissions.canExcelExport, employeeData, filters.company_id, API_BASE_URL, API_TOKEN, showAlert]);

    const exportCompanyExcelReport = useCallback(async (reportType, date) => {
        if (!uiPermissions.canExcelExport) {
            showAlert('You do not have permission to export Excel reports');
            return;
        }

        try {
            setAttendanceExportLoading(true);

            const params = new URLSearchParams({
                date: date,
                company_id: filters.company_id,
            });

            if (filters.company_location) params.append('location_id', filters.company_location);

            let endpoint;
            if (reportType === 'daily') endpoint = 'company-daily-excel';
            else if (reportType === 'monthly-summarized') endpoint = 'company-monthly-summary-excel';
            else endpoint = 'company-monthly-calendar-excel';
            const response = await fetch(`${API_BASE_URL}/api/service_attendance/attendance-records/${endpoint}/?${params}`, {
                headers: { 'Authorization': `Bearer ${API_TOKEN}` }
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;

                // Try to get filename from response headers, fallback to generated name
                const contentDisposition = response.headers.get('content-disposition');
                let filename = `${reportType}_company_excel_${date}.xlsx`;

                if (contentDisposition) {
                    const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
                    if (filenameMatch && filenameMatch[1]) {
                        filename = filenameMatch[1].replace(/['"]/g, '');
                    }
                }

                a.download = filename;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
            } else {
                throw new Error('Export failed');
            }
        } catch (error) {
            console.error(`Error exporting company ${reportType} Excel:`, error);
            showAlert(`Failed to export company ${reportType} Excel report`);
        } finally {
            setAttendanceExportLoading(false);
        }
    }, [uiPermissions.canExcelExport, filters, API_BASE_URL, API_TOKEN, showAlert]);

    const exportCustomRangeExcel = useCallback(async (employeeId, startDate, endDate) => {
        if (!uiPermissions.canExcelExport) {
            showAlert('You do not have permission to export Excel reports');
            return;
        }

        try {
            setAttendanceExportLoading(true);

            const params = new URLSearchParams({
                start_date: startDate,
                end_date: endDate,
                company_id: filters.company_id
            });

            if (employeeId) params.append('employee_id', employeeId);
            if (filters.company_location) params.append('location_id', filters.company_location);

            const endpoint = employeeId ? 'employee-custom-range-excel' : 'company-custom-range-excel';
            const response = await fetch(`${API_BASE_URL}/api/service_attendance/attendance-records/${endpoint}/?${params}`, {
                headers: { 'Authorization': `Bearer ${API_TOKEN}` }
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;

                // Try to get filename from response headers, fallback to generated name
                const contentDisposition = response.headers.get('content-disposition');
                const prefix = employeeId ? `employee_${employeeId}` : 'company';
                let filename = `${prefix}_attendance_${startDate}_to_${endDate}.xlsx`;

                if (contentDisposition) {
                    const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
                    if (filenameMatch && filenameMatch[1]) {
                        filename = filenameMatch[1].replace(/['"]/g, '');
                    }
                }

                a.download = filename;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
                setShowCustomRangeModal(false);
            } else {
                throw new Error('Export failed');
            }
        } catch (error) {
            console.error(`Error exporting custom range Excel:`, error);
            showAlert(`Failed to export custom range Excel report`);
        } finally {
            setAttendanceExportLoading(false);
        }
    }, [uiPermissions.canExcelExport, filters.company_id, filters.company_location, API_BASE_URL, API_TOKEN, showAlert]);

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
            fetchEmployeeData();
            fetchPendingRequests(); // ADD THIS LINE
        }
    }, [permissionsLoading, uiPermissions.canView, fetchCompanies, fetchAllLocations, fetchEmployeeData, fetchPendingRequests]);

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

    const PendingRequestsCard = () => {
        const totalPending =
            (pendingRequests.leave_request?.length || 0) +
            (pendingRequests.regularization_requests?.length || 0) +
            (pendingRequests.payroll_requests?.length || 0) +
            (pendingRequests.investment_requests?.length || 0) +
            (pendingRequests.encashment_requests?.length || 0) +           // ADD THIS
            (pendingRequests.change_working_requests?.length || 0) +       // ADD THIS
            (pendingRequests.salary_appraisal_requests?.length || 0);      // ADD THIS

        const requestTypes = [
            {
                type: 'leave_request',
                label: 'Leave Requests',
                icon: 'solar:calendar-mark-broken',
                color: 'primary',
                count: pendingRequests.leave_request?.length || 0,
                data: pendingRequests.leave_request || []
            },
            {
                type: 'regularization_requests',
                label: 'Attendance Regularization',
                icon: 'solar:clock-circle-broken',
                color: 'warning',
                count: pendingRequests.regularization_requests?.length || 0,
                data: pendingRequests.regularization_requests || []
            },
            {
                type: 'payroll_requests',
                label: 'Payroll Approvals',
                icon: 'solar:wallet-money-broken',
                color: 'success',
                count: pendingRequests.payroll_requests?.length || 0,
                data: pendingRequests.payroll_requests || []
            },
            {
                type: 'investment_requests',
                label: 'Investment Approvals',
                icon: 'solar:chart-square-broken',
                color: 'info',
                count: pendingRequests.investment_requests?.length || 0,
                data: pendingRequests.investment_requests || []
            },
            {
                type: 'encashment_requests',
                label: 'Encashment Approvals',
                icon: 'solar:wallet-broken',
                color: 'danger',
                count: pendingRequests.encashment_requests?.length || 0,
                data: pendingRequests.encashment_requests || []
            },
            {
                type: 'change_working_requests',
                label: 'Location Transfer Requests',
                icon: 'solar:map-point-wave-broken',
                color: 'secondary',
                count: pendingRequests.change_working_requests?.length || 0,
                data: pendingRequests.change_working_requests || []
            },
            {
                type: 'salary_appraisal_requests',
                label: 'Salary Increment Requests',
                icon: 'solar:dollar-minimalistic-broken',
                color: 'success',
                count: pendingRequests.salary_appraisal_requests?.length || 0,
                data: pendingRequests.salary_appraisal_requests || []
            }
        ];

        const handleViewDetails = (type) => {
            setSelectedRequestType(type);
            setShowPendingRequestsModal(true);
        };

        if (pendingRequestsLoading) {
            return (
                <Card className="mb-4 border-warning border-2">
                    <CardBody className="text-center py-4">
                        <Spinner animation="border" variant="warning" size="sm" className="me-2" />
                        <span>Loading pending requests...</span>
                    </CardBody>
                </Card>
            );
        }

        if (totalPending === 0) {
            return null; // Don't show card if no pending requests
        }

        return (
            <Card className="mb-4 border-warning border-2 shadow-lg">
                <CardBody className="p-4">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                        <div className="d-flex align-items-center">
                            <div className="avatar bg-warning bg-opacity-20 rounded-circle p-3 me-3">
                                <IconifyIcon icon="solar:bell-bing-broken" className="text-warning fs-24" />
                            </div>
                            <div>
                                <h4 className="mb-1 text-warning">
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                    Action Required
                                </h4>
                                <p className="mb-0 text-muted">
                                    You have <strong className="text-warning">{totalPending}</strong> pending request{totalPending !== 1 ? 's' : ''} awaiting your approval
                                </p>
                            </div>
                        </div>
                        <AppButton
                            variant="outline-warning"
                            size="sm"
                            onClick={() => fetchPendingRequests()}
                            className="d-flex align-items-center"
                        >
                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                            Refresh
                        </AppButton>
                    </div>

                    <Row className="g-3">
                        {requestTypes.map((requestType) => (
                            requestType.count > 0 && (
                                <Col xl={3} lg={4} md={6} key={requestType.type}>
                                    <Card
                                        className={`h-100 border-${requestType.color} border-2 cursor-pointer hover-shadow`}
                                        onClick={() => handleViewDetails(requestType.type)}
                                        style={{ cursor: 'pointer', transition: 'all 0.3s' }}
                                    >
                                        <CardBody className="p-3">
                                            <div className="d-flex align-items-center justify-content-between mb-2">
                                                <div className={`avatar-sm bg-${requestType.color} bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center`}>
                                                    <IconifyIcon icon={requestType.icon} className={`text-${requestType.color} fs-20`} />
                                                </div>
                                                <Badge bg={requestType.color} pill className="fs-5">
                                                    {requestType.count}
                                                </Badge>
                                            </div>
                                            <h6 className="mb-1 text-dark">{requestType.label}</h6>
                                            <small className="text-muted">Click to view details</small>
                                            <div className="mt-2">
                                                <IconifyIcon icon="solar:arrow-right-broken" className={`text-${requestType.color}`} />
                                            </div>
                                        </CardBody>
                                    </Card>
                                </Col>
                            )
                        ))}
                    </Row>

                    <div className="mt-3 text-center">
                        <small className="text-muted">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                            Click on any card above to view detailed requests and take action
                        </small>
                    </div>
                </CardBody>
            </Card>
        );
    };

    const PendingRequestsModal = () => {
        const requestTypeConfig = {
            leave_request: {
                label: 'Leave Requests',
                icon: 'solar:calendar-mark-broken',
                color: 'primary',
                data: pendingRequests.leave_request || []
            },
            regularization_requests: {
                label: 'Attendance Regularization Requests',
                icon: 'solar:clock-circle-broken',
                color: 'warning',
                data: pendingRequests.regularization_requests || []
            },
            payroll_requests: {
                label: 'Payroll Approval Requests',
                icon: 'solar:wallet-money-broken',
                color: 'success',
                data: pendingRequests.payroll_requests || []
            },
            investment_requests: {
                label: 'Investment Approval Requests',
                icon: 'solar:chart-square-broken',
                color: 'info',
                data: pendingRequests.investment_requests || []
            },
            encashment_requests: {
                label: 'Encashment Approval Requests',
                icon: 'solar:wallet-broken',
                color: 'danger',
                data: pendingRequests.encashment_requests || []
            },
            change_working_requests: {
                label: 'Location Transfer Requests',
                icon: 'solar:map-point-wave-broken',
                color: 'secondary',
                data: pendingRequests.change_working_requests || []
            },
            salary_appraisal_requests: {
                label: 'Salary Increment Requests',
                icon: 'solar:dollar-minimalistic-broken',
                color: 'success',
                data: pendingRequests.salary_appraisal_requests || []
            }
        };

        const config = requestTypeConfig[selectedRequestType];
        if (!config) return null;

        const handleNavigate = (url) => {
            window.location.href = url;
        };

        return (
            <Modal
                show={showPendingRequestsModal}
                onHide={() => setShowPendingRequestsModal(false)}
                size="lg"
                centered
            >
                <Modal.Header closeButton className="border-bottom">
                    <Modal.Title>
                        <IconifyIcon icon={config.icon} className={`text-${config.color} me-2`} />
                        {config.label}
                        <Badge bg={config.color} className="ms-2">
                            {config.data.length}
                        </Badge>
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body style={{ maxHeight: '500px', overflowY: 'auto' }}>
                    {config.data.length === 0 ? (
                        <div className="text-center py-5">
                            <IconifyIcon icon="solar:check-circle-broken" className="fs-48 text-success mb-3" />
                            <h5>No Pending Requests</h5>
                            <p className="text-muted">All requests have been processed.</p>
                        </div>
                    ) : (
                        <div className="pending-requests-list">
                            {/* Leave Requests */}
                            {selectedRequestType === 'leave_request' && config.data.map((request, index) => (
                                <Card key={index} className="mb-3 border hover-shadow" style={{ cursor: 'pointer' }}>
                                    <CardBody onClick={() => handleNavigate(request.detailed_url)}>
                                        <div className="d-flex justify-content-between align-items-start">
                                            <div className="flex-grow-1">
                                                <div className="d-flex align-items-center mb-2">
                                                    <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle me-2 d-flex align-items-center justify-content-center">
                                                        <IconifyIcon icon="solar:user-broken" className="text-primary" />
                                                    </div>
                                                    <div>
                                                        <h6 className="mb-0">{request.leave_taken_by}</h6>
                                                    </div>
                                                </div>
                                                <div className="row mt-2">
                                                    <div className="col-6">
                                                        <small className="text-muted d-block">Leave Type</small>
                                                        <Badge bg="primary-subtle" text="primary">{request.leave_type}</Badge>
                                                    </div>
                                                    <div className="col-6">
                                                        <small className="text-muted d-block">Duration</small>
                                                        <strong>{request.number_of_days} day{request.number_of_days !== 1 ? 's' : ''}</strong>
                                                    </div>
                                                </div>
                                                <div className="row mt-2">
                                                    <div className="col-6">
                                                        <small className="text-muted d-block">Start Date</small>
                                                        <span>{formatDateText(request.start_date)}</span>
                                                    </div>
                                                    <div className="col-6">
                                                        <small className="text-muted d-block">End Date</small>
                                                        <span>{formatDateText(request.end_date)}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="text-end">
                                                <IconifyIcon icon="solar:arrow-right-broken" className="text-primary fs-20" />
                                            </div>
                                        </div>
                                    </CardBody>
                                </Card>
                            ))}

                            {/* Regularization Requests */}
                            {selectedRequestType === 'regularization_requests' && config.data.map((request, index) => (
                                <Card key={index} className="mb-3 border hover-shadow" style={{ cursor: 'pointer' }}>
                                    <CardBody onClick={() => handleNavigate(request.detailed_url)}>
                                        <div className="d-flex justify-content-between align-items-start">
                                            <div className="flex-grow-1">
                                                <div className="d-flex align-items-center mb-2">
                                                    <div className="avatar-sm bg-warning bg-opacity-10 rounded-circle me-2 d-flex align-items-center justify-content-center">
                                                        <IconifyIcon icon="solar:user-broken" className="text-warning" />
                                                    </div>
                                                    <div>
                                                        <h6 className="mb-0">{request.requested_by}</h6>
                                                    </div>
                                                </div>
                                                <div className="row mt-2">
                                                    <div className="col-12">
                                                        <small className="text-muted d-block">Date</small>
                                                        <strong>{formatDateText(request.date)}</strong>
                                                    </div>
                                                </div>
                                                <div className="row mt-2">
                                                    <div className="col-12">
                                                        <small className="text-muted d-block">Reason</small>
                                                        <p className="mb-0 small">{request.reason}</p>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="text-end">
                                                <IconifyIcon icon="solar:arrow-right-broken" className="text-warning fs-20" />
                                            </div>
                                        </div>
                                    </CardBody>
                                </Card>
                            ))}

                            {/* Payroll Requests */}
                            {selectedRequestType === 'payroll_requests' && config.data.map((request, index) => (
                                <Card key={index} className="mb-3 border hover-shadow" style={{ cursor: 'pointer' }}>
                                    <CardBody onClick={() => handleNavigate(request.detailed_url)}>
                                        <div className="d-flex justify-content-between align-items-start">
                                            <div className="flex-grow-1">
                                                <div className="d-flex align-items-center mb-2">
                                                    <div className="avatar-sm bg-success bg-opacity-10 rounded-circle me-2 d-flex align-items-center justify-content-center">
                                                        <IconifyIcon icon="solar:wallet-money-broken" className="text-success" />
                                                    </div>
                                                    <div>
                                                        <h6 className="mb-0">Payroll Run #{request.payroll_run_id}</h6>
                                                        <small className="text-muted">Approval #{request.pk}</small>
                                                    </div>
                                                </div>
                                                <div className="row mt-2">
                                                    <div className="col-12">
                                                        <small className="text-muted d-block">Company</small>
                                                        <Badge bg="success-subtle" text="success">{request.company}</Badge>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="text-end">
                                                <IconifyIcon icon="solar:arrow-right-broken" className="text-success fs-20" />
                                            </div>
                                        </div>
                                    </CardBody>
                                </Card>
                            ))}

                            {/* Investment Requests */}
                            {selectedRequestType === 'investment_requests' && config.data.map((request, index) => (
                                <Card key={index} className="mb-3 border hover-shadow" style={{ cursor: 'pointer' }}>
                                    <CardBody onClick={() => handleNavigate(request.detailed_url)}>
                                        <div className="d-flex justify-content-between align-items-start">
                                            <div className="flex-grow-1">
                                                <div className="d-flex align-items-center mb-2">
                                                    <div className="avatar-sm bg-info bg-opacity-10 rounded-circle me-2 d-flex align-items-center justify-content-center">
                                                        <IconifyIcon icon="solar:user-broken" className="text-info" />
                                                    </div>
                                                    <div>
                                                        <h6 className="mb-0">{request.employee}</h6>
                                                        <small className="text-muted">#{request.pk}</small>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="text-end">
                                                <IconifyIcon icon="solar:arrow-right-broken" className="text-info fs-20" />
                                            </div>
                                        </div>
                                    </CardBody>
                                </Card>
                            ))}

                            {/* Encashment Requests */}
                            {selectedRequestType === 'encashment_requests' && config.data.map((request, index) => (
                                <Card key={index} className="mb-3 border hover-shadow" style={{ cursor: 'pointer' }}>
                                    <CardBody onClick={() => handleNavigate(request.detailed_url)}>
                                        <div className="d-flex justify-content-between align-items-start">
                                            <div className="flex-grow-1">
                                                <div className="d-flex align-items-center mb-2">
                                                    <div className="avatar-sm bg-danger bg-opacity-10 rounded-circle me-2 d-flex align-items-center justify-content-center">
                                                        <IconifyIcon icon="solar:wallet-broken" className="text-danger" />
                                                    </div>
                                                    <div>
                                                        <h6 className="mb-0">Encashment Request #{request.encashment_id}</h6>
                                                        <small className="text-muted">Approval #{request.pk}</small>
                                                    </div>
                                                </div>
                                                <div className="row mt-2">
                                                    <div className="col-12">
                                                        <small className="text-muted d-block">Company</small>
                                                        <Badge bg="danger-subtle" text="danger">{request.company}</Badge>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="text-end">
                                                <IconifyIcon icon="solar:arrow-right-broken" className="text-danger fs-20" />
                                            </div>
                                        </div>
                                    </CardBody>
                                </Card>
                            ))}

                            {/* Change Working Location Requests */}
                            {selectedRequestType === 'change_working_requests' && config.data.map((request, index) => (
                                <Card key={index} className="mb-3 border hover-shadow" style={{ cursor: 'pointer' }}>
                                    <CardBody onClick={() => handleNavigate(request.detailed_url)}>
                                        <div className="d-flex justify-content-between align-items-start">
                                            <div className="flex-grow-1">
                                                <div className="d-flex align-items-center mb-2">
                                                    <div className="avatar-sm bg-secondary bg-opacity-10 rounded-circle me-2 d-flex align-items-center justify-content-center">
                                                        <IconifyIcon icon="solar:map-point-wave-broken" className="text-secondary" />
                                                    </div>
                                                    <div>
                                                        <h6 className="mb-0">Transfer Request #{request.transfer_request_id}</h6>
                                                        <small className="text-muted">Approval #{request.pk}</small>
                                                    </div>
                                                </div>
                                                <div className="row mt-2">
                                                    <div className="col-12">
                                                        <small className="text-muted d-block">Company</small>
                                                        <Badge bg="secondary-subtle" text="secondary">{request.company}</Badge>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="text-end">
                                                <IconifyIcon icon="solar:arrow-right-broken" className="text-secondary fs-20" />
                                            </div>
                                        </div>
                                    </CardBody>
                                </Card>
                            ))}

                            {/* Salary Appraisal Requests */}
                            {selectedRequestType === 'salary_appraisal_requests' && config.data.map((request, index) => (
                                <Card key={index} className="mb-3 border hover-shadow" style={{ cursor: 'pointer' }}>
                                    <CardBody onClick={() => handleNavigate(request.detailed_url)}>
                                        <div className="d-flex justify-content-between align-items-start">
                                            <div className="flex-grow-1">
                                                <div className="d-flex align-items-center mb-2">
                                                    <div className="avatar-sm bg-success bg-opacity-10 rounded-circle me-2 d-flex align-items-center justify-content-center">
                                                        <IconifyIcon icon="solar:dollar-minimalistic-broken" className="text-success" />
                                                    </div>
                                                    <div>
                                                        <h6 className="mb-0">Salary Increment Request #{request.salary_appraisal_request_id}</h6>
                                                        <small className="text-muted">Approval #{request.pk}</small>
                                                    </div>
                                                </div>
                                                <div className="row mt-2">
                                                    <div className="col-12">
                                                        <small className="text-muted d-block">Company</small>
                                                        <Badge bg="success-subtle" text="success">{request.company}</Badge>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="text-end">
                                                <IconifyIcon icon="solar:arrow-right-broken" className="text-success fs-20" />
                                            </div>
                                        </div>
                                    </CardBody>
                                </Card>
                            ))}
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <AppButton variant="secondary" onClick={() => setShowPendingRequestsModal(false)}>
                        Close
                    </AppButton>
                    {config.data.length > 0 && (
                        <AppButton
                            variant={config.color}
                            onClick={() => handleNavigate(config.data[0].url)}
                        >
                            <IconifyIcon icon="solar:list-broken" className="me-1" />
                            View All {config.label}
                        </AppButton>
                    )}
                </Modal.Footer>
            </Modal>
        );
    };

    const SearchableEmployeeDropdown = () => {
        const [isOpen, setIsOpen] = useState(false);
        const [searchTerm, setSearchTerm] = useState('');
        const [selectedEmployee, setSelectedEmployee] = useState(null);
        const [selectedIndex, setSelectedIndex] = useState(-1);
        const dropdownRef = useRef(null);

        // Update selected employee when selectedEmployeeId changes
        useEffect(() => {
            if (selectedEmployeeId) {
                const employee = filteredEmployees.find(emp => emp.employee_id === selectedEmployeeId);
                setSelectedEmployee(employee);
                if (employee) {
                    setSearchTerm(`${employee.employee_full_name} (${employee.employee_id})`);
                }
            } else {
                setSelectedEmployee(null);
                setSearchTerm('');
            }
        }, []);

        // Filter employees based on search term
        const searchFilteredEmployees = useMemo(() => {
            if (!searchTerm.trim()) return filteredEmployees;
            const term = searchTerm.toLowerCase();
            return filteredEmployees.filter(employee =>
                employee.employee_full_name?.toLowerCase().includes(term) ||
                employee.employee_id?.toLowerCase().includes(term) ||
                employee.employee_department_name?.toLowerCase().includes(term)
            );
        }, [searchTerm]);

        // Handle click outside to close dropdown
        useEffect(() => {
            const handleClickOutside = (event) => {
                if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                    setIsOpen(false);
                    setSelectedIndex(-1);
                    // Reset search term to selected employee if any
                    if (selectedEmployee) {
                        setSearchTerm(`${selectedEmployee.employee_full_name} (${selectedEmployee.employee_id})`);
                    } else {
                        setSearchTerm('');
                    }
                }
            };

            document.addEventListener('mousedown', handleClickOutside);
            return () => document.removeEventListener('mousedown', handleClickOutside);
        }, [selectedEmployee]);

        // Handle keyboard navigation
        const handleKeyDown = (e) => {
            if (!isOpen || searchFilteredEmployees.length === 0) return;

            switch (e.key) {
                case 'ArrowDown':
                    e.preventDefault();
                    setSelectedIndex(prev =>
                        prev < searchFilteredEmployees.length - 1 ? prev + 1 : 0
                    );
                    break;
                case 'ArrowUp':
                    e.preventDefault();
                    setSelectedIndex(prev =>
                        prev > 0 ? prev - 1 : searchFilteredEmployees.length - 1
                    );
                    break;
                case 'Enter':
                    e.preventDefault();
                    if (selectedIndex >= 0 && selectedIndex < searchFilteredEmployees.length) {
                        const employee = searchFilteredEmployees[selectedIndex];
                        handleEmployeeSelect(employee);
                    }
                    break;
                case 'Escape':
                    setIsOpen(false);
                    setSelectedIndex(-1);
                    // Reset search term
                    if (selectedEmployee) {
                        setSearchTerm(`${selectedEmployee.employee_full_name} (${selectedEmployee.employee_id})`);
                    } else {
                        setSearchTerm('');
                    }
                    break;
            }
        };

        const handleEmployeeSelect = (employee) => {
            setSelectedEmployee(employee);
            setSelectedEmployeeId(employee.employee_id);
            setSearchTerm(`${employee.employee_full_name} (${employee.employee_id})`);
            setIsOpen(false);
            setSelectedIndex(-1);
        };

        const handleInputChange = (e) => {
            const value = e.target.value;
            setSearchTerm(value);
            setIsOpen(true);
            setSelectedIndex(-1);

            // Clear selection if user is typing and search doesn't match current selection
            if (selectedEmployee && value !== `${selectedEmployee.employee_full_name} (${selectedEmployee.employee_id})`) {
                setSelectedEmployeeId('');
                setSelectedEmployee(null);
            }
        };

        const handleClearSelection = (e) => {
            e.stopPropagation();
            setSelectedEmployeeId('');
            setSelectedEmployee(null);
            setSearchTerm('');
            setIsOpen(false);
            setSelectedIndex(-1);
        };

        const handleDropdownClick = () => {
            if (filters.company_id && !employeeDataLoading) {
                setIsOpen(!isOpen);
                setSelectedIndex(-1);
            }
        };

        return (
            <div className="position-relative" ref={dropdownRef}>
                <div
                    className={`form-control d-flex align-items-center justify-content-between ${!filters.company_id ? 'bg-light' : ''
                        } ${isOpen ? 'border-primary' : ''}`}
                    style={{ cursor: 'pointer' }}
                    onClick={handleDropdownClick}
                >
                    <span className={selectedEmployee ? 'text-dark' : 'text-muted'}>
                        {selectedEmployee
                            ? `${selectedEmployee.employee_full_name} (${selectedEmployee.employee_id})`
                            : 'Search and select employee...'
                        }
                    </span>
                    <div className="d-flex align-items-center">
                        {employeeDataLoading && (
                            <Spinner animation="border" size="sm" className="me-2" />
                        )}
                        {selectedEmployeeId && (
                            <AppButton
                                variant="link"
                                size="sm"
                                className="p-0 me-2"
                                onClick={handleClearSelection}
                            >
                                <IconifyIcon icon="solar:close-circle-broken" className="text-muted" />
                            </AppButton>
                        )}
                        <IconifyIcon
                            icon={isOpen ? "solar:alt-arrow-up-broken" : "solar:alt-arrow-down-broken"}
                            className="text-muted"
                        />
                    </div>
                </div>

                {isOpen && filters.company_id && (
                    <div
                        className="dropdown-menu show w-100 shadow-lg"
                        style={{
                            position: 'absolute',
                            top: '100%',
                            left: 0,
                            right: 0,
                            zIndex: 1050,
                            maxHeight: '350px',
                            overflow: 'auto'
                        }}
                    >
                        <div className="p-2 border-bottom">
                            <input
                                type="text"
                                className="form-control form-control-sm"
                                placeholder="Search employees by name, ID, or department..."
                                value={searchTerm}
                                onChange={handleInputChange}
                                onKeyDown={handleKeyDown}
                                autoComplete="off"
                                autoFocus
                            />
                        </div>

                        {searchFilteredEmployees.length === 0 ? (
                            <div className="dropdown-item-text text-muted text-center py-3">
                                <IconifyIcon icon="solar:magnifer-broken" className="me-2" />
                                {searchTerm ?
                                    `No employees found matching "${searchTerm}"` :
                                    'No employees available'
                                }
                            </div>
                        ) : (
                            <>
                                <div className="dropdown-header bg-primary bg-opacity-10 text-primary fw-medium">
                                    <IconifyIcon icon="solar:users-group-rounded-broken" className="me-1" />
                                    Available Employees ({searchFilteredEmployees.length})
                                </div>
                                {searchFilteredEmployees.map((employee, index) => (
                                    <button
                                        key={employee.employee_id}
                                        type="button"
                                        className={`dropdown-item d-flex align-items-center ${index === selectedIndex ? 'active' : ''
                                            }`}
                                        onClick={() => handleEmployeeSelect(employee)}
                                        onMouseEnter={() => setSelectedIndex(index)}
                                    >
                                        <div className="me-2">
                                            <div className="avatar-xs bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                <IconifyIcon icon="solar:user-broken" className="text-primary fs-12" />
                                            </div>
                                        </div>
                                        <div className="flex-grow-1">
                                            <div className="fw-medium">{employee.employee_full_name}</div>
                                            <small className="text-muted">
                                                ID: {employee.employee_id} • {employee.employee_department_name || 'No Department'}
                                            </small>
                                        </div>
                                        <Badge bg="success" className="fs-10">Available</Badge>
                                    </button>
                                ))}
                            </>
                        )}
                    </div>
                )}

                {!filters.company_id && (
                    <small className="text-warning d-block mt-1">
                        <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                        Please select a company first to load employees
                    </small>
                )}
            </div>
        );
    };

    const AttendanceExportDropdown = () => (
        <Dropdown>
            <Dropdown.Toggle
                variant="warning"
                size="sm"
                id="attendance-export-dropdown"
                disabled={attendanceExportLoading}
            >
                {attendanceExportLoading ? (
                    <Spinner animation="border" size="sm" className="me-1" />
                ) : (
                    <IconifyIcon icon="solar:calendar-broken" className="me-1" />
                )}
                Attendance Reports
            </Dropdown.Toggle>
            <Dropdown.Menu>
                <Dropdown.Header>
                    <IconifyIcon icon="solar:user-check-broken" className="me-1" />
                    Employee Reports
                </Dropdown.Header>

                {/* Employee PDF Reports */}
                <Dropdown.Item
                    onClick={handleAttendanceReportClick}
                    disabled={!selectedEmployeeId || attendanceReportLoading}
                >
                    <IconifyIcon icon="solar:file-text-broken" className="me-2 text-danger" />
                    Employee Report
                </Dropdown.Item>

                <Dropdown.Divider />
                <Dropdown.Header>
                    <IconifyIcon icon="solar:building-broken" className="me-1" />
                    Company Reports
                </Dropdown.Header>

                {/* Company PDF Reports */}
                <Dropdown.Item
                    onClick={handleCompanyAttendanceExportClick}
                    disabled={!filters.company_id || attendanceExportLoading}
                >
                    <IconifyIcon icon="solar:file-text-broken" className="me-2 text-danger" />
                    Company Report (PDF)
                </Dropdown.Item>

                {/* Company Excel Reports */}
                {uiPermissions.canExcelExport && (
                    <Dropdown.Item
                        onClick={handleCompanyExcelExport}
                        disabled={!filters.company_id || attendanceExportLoading}
                    >
                        <IconifyIcon icon="solar:file-excel-broken" className="me-2 text-success" />
                        Company Report (Excel)
                    </Dropdown.Item>
                )}

                <Dropdown.Divider />
                <Dropdown.Header>
                    <IconifyIcon icon="solar:calendar-search-broken" className="me-1" />
                    Custom Range
                </Dropdown.Header>
                <Dropdown.Item
                    onClick={() => {
                        setCustomRangeType('employee');
                        setCustomRangeStartDate('');
                        setCustomRangeEndDate('');
                        setSelectedAttendanceExportFormat('pdf'); // Default to PDF
                        setShowCustomRangeModal(true);
                    }}
                    disabled={!selectedEmployeeId}
                >
                    <IconifyIcon icon="solar:user-search-broken" className="me-2" />
                    Employee Custom Range
                </Dropdown.Item>
                <Dropdown.Item
                    onClick={() => {
                        setCustomRangeType('company');
                        setCustomRangeStartDate('');
                        setCustomRangeEndDate('');
                        setSelectedAttendanceExportFormat('pdf'); // Default to PDF
                        setShowCustomRangeModal(true);
                    }}
                    disabled={!filters.company_id}
                >
                    <IconifyIcon icon="solar:building-search-broken" className="me-2" />
                    Company Custom Range
                </Dropdown.Item>
            </Dropdown.Menu>
        </Dropdown>
    );


    const handleEmployeeExcelExport = useCallback(() => {
        if (!uiPermissions.canExcelExport) {
            showAlert('You do not have permission to export Excel reports');
            return;
        }

        if (!selectedEmployeeId) {
            showAlert('Please select an employee first');
            return;
        }

        setExcelExportType('daily'); // Default to daily
        setShowEmployeeExcelModal(true);
    }, [uiPermissions.canExcelExport, selectedEmployeeId, showAlert]);

    const handleCompanyExcelExport = useCallback(() => {
        if (!uiPermissions.canExcelExport) {
            showAlert('You do not have permission to export Excel reports');
            return;
        }

        if (!filters.company_id) {
            showAlert('Please select a company first');
            return;
        }

        setExcelExportType('daily'); // Default to daily
        setShowCompanyExcelModal(true);
    }, [uiPermissions.canExcelExport, filters.company_id, showAlert]);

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
                <PageTitle title="HR Dashboard" />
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
                    <PageTitle title="HR Dashboard" />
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
                    <PageTitle title="HR Dashboard" />
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardBody className="text-center py-5">
                                    <IconifyIcon icon="solar:danger-circle-broken" className="fs-48 text-danger mb-3" />
                                    <h5 className="text-danger">Error Loading Dashboard</h5>
                                    <p className="text-muted mb-3">{error}</p>
                                    <AppButton variant="primary" onClick={handleRefresh}>
                                        <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                        Try Again
                                    </AppButton>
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
                <PageTitle title="HR Dashboard" />

                <PendingRequestsCard />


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
                                    {uiPermissions.canExportAttendance && filters.company_id && <AttendanceExportDropdown />}
                                    <AppButton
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
                                    </AppButton>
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
                                    <UniversalDatePicker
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

                <Card className="mb-4 shadow-sm">
                    <CardBody className="p-4">
                        <div className="d-flex justify-content-between align-items-center mb-4">
                            <div>
                                <h5 className="mb-1 d-flex align-items-center">
                                    <IconifyIcon icon="solar:user-search-broken" className="me-2 text-warning" />
                                    Employee Selection
                                </h5>
                                <p className="text-muted mb-0 small">
                                    Select an employee to generate attendance reports
                                </p>
                            </div>
                            <div className="d-flex align-items-center gap-2">
                                {selectedEmployeeId && (
                                    <Badge bg="success" className="d-flex align-items-center gap-1">
                                        <IconifyIcon icon="solar:user-check-broken" width={12} />
                                        Employee Selected
                                    </Badge>
                                )}
                            </div>
                        </div>

                        <Row className="g-3">
                            <Col md={12}>
                                <Form.Group>
                                    <Form.Label className="fw-medium text-dark mb-2">
                                        Search Employee
                                        {employeeDataLoading && (
                                            <Spinner animation="border" size="sm" className="ms-2" />
                                        )}
                                    </Form.Label>
                                    <SearchableEmployeeDropdown />
                                    {selectedEmployeeId && (
                                        <div className="mt-2">
                                            <small className="text-success">
                                                <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                                Selected Employee: {filteredEmployees.find(emp => emp.employee_id === selectedEmployeeId)?.employee_full_name || selectedEmployeeId}
                                            </small>
                                        </div>
                                    )}
                                </Form.Group>
                            </Col>
                        </Row>
                    </CardBody>
                </Card>

                {/* Filter loading indicator */}
                {filterLoading && (
                    <div className="d-flex align-items-center gap-2 mb-3 px-1 text-muted small">
                        <div className="spinner-border spinner-border-sm text-primary" role="status">
                            <span className="visually-hidden">Loading...</span>
                        </div>
                        <span>Updating dashboard data...</span>
                    </div>
                )}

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
                                                <AppButton
                                                    variant="outline-primary"
                                                    size="sm"
                                                    onClick={() => setShowHolidaysModal(true)}
                                                >
                                                    <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                                    View All ({holidaysData.holidays.length})
                                                </AppButton>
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

                {/* Attendance Report Selection Modal */}
                <Modal show={showAttendanceReportSelectionModal} onHide={() => setShowAttendanceReportSelectionModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:chart-2-broken" className="me-2" />
                            Select Attendance Report Type
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="text-center mb-4">
                            <IconifyIcon icon="solar:user-check-broken" className="fs-48 text-primary mb-3" />
                            <h5>Employee: {(() => {
                                const employee = employeeData.find(emp => emp.employee_id === selectedEmployeeId);
                                return employee?.employee_full_name || selectedEmployeeId || 'Unknown';
                            })()}</h5>
                            <p className="text-muted">Choose the type of attendance report you want to view</p>
                        </div>

                        <div className="row g-3">
                            <div className="col-md-4">
                                <Card
                                    className="h-100 cursor-pointer border-2 hover-card"
                                    onClick={() => handleAttendanceReportTypeSelection('daily')}
                                    style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                                >
                                    <CardBody className="text-center p-3">
                                        <IconifyIcon icon="solar:calendar-broken" className="fs-40 text-primary mb-3" />
                                        <h6 className="mb-2">Daily Report</h6>
                                        <p className="text-muted small mb-0">View selected date attendance</p>
                                    </CardBody>
                                </Card>
                            </div>

                            <div className="col-md-4">
                                <Card
                                    className="h-100 cursor-pointer border-2 hover-card"
                                    onClick={() => handleAttendanceReportTypeSelection('weekly')}
                                    style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                                >
                                    <CardBody className="text-center p-3">
                                        <IconifyIcon icon="solar:calendar-linear" className="fs-40 text-success mb-3" />
                                        <h6 className="mb-2">Weekly Report</h6>
                                        <p className="text-muted small mb-0">View weekly summary</p>
                                    </CardBody>
                                </Card>
                            </div>

                            <div className="col-md-4">
                                <Card
                                    className="h-100 cursor-pointer border-2 hover-card"
                                    onClick={() => handleAttendanceReportTypeSelection('monthly')}
                                    style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                                >
                                    <CardBody className="text-center p-3">
                                        <IconifyIcon icon="solar:document-text-broken" className="fs-40 text-warning mb-3" />
                                        <h6 className="mb-2">Monthly Report</h6>
                                        <p className="text-muted small mb-0">View monthly summary</p>
                                    </CardBody>
                                </Card>
                            </div>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowAttendanceReportSelectionModal(false)}>
                            Cancel
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Attendance Report Display Modal */}
                <Modal show={showAttendanceReportModal} onHide={() => setShowAttendanceReportModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon={
                                attendanceReportData?.report_type === 'daily' ? 'solar:calendar-broken' :
                                    attendanceReportData?.report_type === 'weekly' ? 'solar:calendar-linear' :
                                        'solar:document-text-broken'
                            } className="me-2" />
                            Employee {attendanceReportData?.report_type === 'daily' ? 'Daily' : attendanceReportData?.report_type === 'weekly' ? 'Weekly' : attendanceReportData?.report_type === 'monthly' ? 'Monthly' : ''} Report
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '80vh', overflowY: 'auto' }}>
                        {attendanceReportLoading ? (
                            <div className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading employee {attendanceReportData?.report_type || 'attendance'} report...</p>
                                <small className="text-muted">Fetching real-time data from API...</small>
                            </div>
                        ) : attendanceReportData ? (
                            <div>
                                {/* Employee Info - Universal */}
                                <div className="mb-4">
                                    <div className="row">
                                        <div className="col-md-6">
                                            <h5>{attendanceReportData.employee_info?.full_name}</h5>
                                            <p className="text-muted mb-1">ID: {attendanceReportData.employee_info?.employee_id}</p>
                                            <p className="text-muted mb-1">Department: {attendanceReportData.employee_info?.department}</p>
                                            <p className="text-muted">Company: {attendanceReportData.employee_info?.company}</p>
                                        </div>
                                        <div className="col-md-6">
                                            <div className="bg-light rounded p-3">
                                                <h6>Report Details</h6>
                                                {attendanceReportData.report_type === 'daily' && attendanceReportData.report_date && (
                                                    <>
                                                        <p className="mb-1">Date: {formatDateText(attendanceReportData.report_date.date)}</p>
                                                        <p className="mb-1">Day: {attendanceReportData.report_date.weekday}</p>
                                                        <p className="mb-0">Status:
                                                            <Badge bg={getStatusBadgeClass(attendanceReportData.attendance_data?.status)} className="ms-2">
                                                                {attendanceReportData.attendance_data?.status || 'No Record'}
                                                            </Badge>
                                                        </p>
                                                    </>
                                                )}
                                                {attendanceReportData.report_type === 'weekly' && attendanceReportData.report_period && (
                                                    <>
                                                        <p className="mb-1">Week: {formatDateText(attendanceReportData.report_period.week_start)} to {formatDateText(attendanceReportData.report_period.week_end)}</p>
                                                        <p className="mb-1">Working Days: {attendanceReportData.report_period.working_days}</p>
                                                        <p className="mb-0">Attendance: {attendanceReportData.summary?.attendance_percentage || '0%'}</p>
                                                    </>
                                                )}
                                                {attendanceReportData.report_type === 'monthly' && attendanceReportData.report_period && (
                                                    <>
                                                        <p className="mb-1">Period: {formatDateText(attendanceReportData.report_period.start_date)} to {formatDateText(attendanceReportData.report_period.end_date)}</p>
                                                        <p className="mb-1">Working Days: {attendanceReportData.report_period.working_days}</p>
                                                        <p className="mb-0">Attendance: {attendanceReportData.summary?.attendance_percentage || '0%'}</p>
                                                    </>
                                                )}
                                                {attendanceReportData.strict_attendance_mode && (
                                                    <div className="mt-2">
                                                        <Badge bg="info" className="fs-11">
                                                            <IconifyIcon icon="solar:shield-check-broken" className="me-1" />
                                                            Strict Mode (BioTime Data)
                                                        </Badge>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Daily Report Content */}
                                {attendanceReportData.report_type === 'daily' && attendanceReportData.attendance_data && (
                                    <div className="row mb-4">
                                        <div className="col-12">
                                            <Card>
                                                <CardHeader>
                                                    <h6 className="mb-0">Daily Attendance Details</h6>
                                                </CardHeader>
                                                <CardBody>
                                                    <div className="row">
                                                        <div className="col-md-4">
                                                            <div className="mb-3">
                                                                <label className="form-label text-muted small">Check In</label>
                                                                <div className="fw-medium">{formatTime(attendanceReportData.attendance_data.clock_in)}</div>
                                                                {attendanceReportData.attendance_data.check_in_location && (
                                                                    <small className="text-muted">
                                                                        Location: {attendanceReportData.attendance_data.check_in_location}
                                                                    </small>
                                                                )}
                                                            </div>
                                                        </div>
                                                        <div className="col-md-4">
                                                            <div className="mb-3">
                                                                <label className="form-label text-muted small">Check Out</label>
                                                                <div className="fw-medium">{formatTime(attendanceReportData.attendance_data.clock_out)}</div>
                                                                {attendanceReportData.attendance_data.check_out_location && (
                                                                    <small className="text-muted">
                                                                        Location: {attendanceReportData.attendance_data.check_out_location}
                                                                    </small>
                                                                )}
                                                            </div>
                                                        </div>
                                                        <div className="col-md-4">
                                                            <div className="mb-3">
                                                                <label className="form-label text-muted small">Work Summary</label>
                                                                <div className="fw-medium">{formatTimeHours(attendanceReportData.attendance_data.total_worked_hours)}</div>
                                                                <small className="text-muted">
                                                                    Regular: {formatTimeHours(attendanceReportData.attendance_data.regular_hours)}<br />
                                                                    Overtime: {formatTimeHours(attendanceReportData.attendance_data.overtime_hours)}
                                                                </small>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Notes for Daily Report */}
                                                    {attendanceReportData.attendance_data.notes && attendanceReportData.attendance_data.notes !== 'No notes available' && (
                                                        <div className="mt-3">
                                                            <h6>Notes</h6>
                                                            <div className="bg-light rounded p-3">
                                                                <pre className="mb-0" style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: '14px' }}>
                                                                    {attendanceReportData.attendance_data.notes}
                                                                </pre>
                                                            </div>
                                                        </div>
                                                    )}

                                                    {/* Punch Details for Daily Report */}
                                                    {attendanceReportData.punch_details && attendanceReportData.punch_details.all_punch_times && attendanceReportData.punch_details.all_punch_times.length > 0 && (
                                                        <div className="mt-4">
                                                            <h6>All Punch Times</h6>
                                                            <div className="table-responsive">
                                                                <table className="table table-sm table-striped">
                                                                    <thead>
                                                                        <tr>
                                                                            <th>#</th>
                                                                            <th>Time</th>
                                                                            <th>Location</th>
                                                                            <th>Terminal</th>
                                                                        </tr>
                                                                    </thead>
                                                                    <tbody>
                                                                        {attendanceReportData.punch_details.all_punch_times.map((punch, idx) => (
                                                                            <tr key={idx}>
                                                                                <td>{idx + 1}</td>
                                                                                <td>{punch.time}</td>
                                                                                <td>{punch.location}</td>
                                                                                <td>{punch.terminal}</td>
                                                                            </tr>
                                                                        ))}
                                                                    </tbody>
                                                                </table>
                                                            </div>
                                                        </div>
                                                    )}
                                                </CardBody>
                                            </Card>
                                        </div>
                                    </div>
                                )}

                                {/* Summary Stats for Weekly/Monthly */}
                                {(attendanceReportData.report_type === 'weekly' || attendanceReportData.report_type === 'monthly') && attendanceReportData.summary && (
                                    <div className="row mb-4">
                                        <div className="col-md-3">
                                            <div className="text-center p-3 bg-success bg-opacity-10 rounded">
                                                <h4 className="text-success mb-1">{attendanceReportData.summary.present_days || 0}</h4>
                                                <small className="text-muted">Present Days</small>
                                            </div>
                                        </div>
                                        <div className="col-md-2">
                                            <div className="text-center p-3 bg-warning bg-opacity-10 rounded">
                                                <h4 className="text-warning mb-1">{attendanceReportData.summary.late_days || 0}</h4>
                                                <small className="text-muted">Late Days</small>
                                            </div>
                                        </div>
                                        <div className="col-md-2">
                                            <div className="text-center p-3 bg-danger bg-opacity-10 rounded">
                                                <h4 className="text-danger mb-1">{attendanceReportData.summary.absent_days || 0}</h4>
                                                <small className="text-muted">Absent Days</small>
                                            </div>
                                        </div>
                                        <div className="col-md-2">
                                            <div className="text-center p-3 bg-info bg-opacity-10 rounded">
                                                <h4 className="text-info mb-1">{attendanceReportData.summary.half_days || 0}</h4>
                                                <small className="text-muted">Half Days</small>
                                            </div>
                                        </div>
                                        <div className="col-md-3">
                                            <div className="text-center p-3 bg-secondary bg-opacity-10 rounded">
                                                <h4 className="text-secondary mb-1">{attendanceReportData.summary.on_leave_days || 0}</h4>
                                                <small className="text-muted">On Leave</small>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Charts for Weekly/Monthly Reports */}
                                {(attendanceReportData.report_type === 'weekly' || attendanceReportData.report_type === 'monthly') && attendanceReportData.summary && (
                                    <div className="row mb-4">
                                        <div className="col-md-12">
                                            <Card>
                                                <CardHeader>
                                                    <h6 className="mb-0">{attendanceReportData.report_type === 'weekly' ? 'Weekly' : 'Monthly'} Attendance Overview</h6>
                                                </CardHeader>
                                                <CardBody>
                                                    <SafeChart
                                                        chartConfig={getEmployeeAttendanceChart(attendanceReportData)}
                                                        type="bar"
                                                        height={350}
                                                    />
                                                </CardBody>
                                            </Card>
                                        </div>
                                    </div>
                                )}

                                {/* Time Summary Cards for Weekly/Monthly */}
                                {(attendanceReportData.report_type === 'weekly' || attendanceReportData.report_type === 'monthly') && attendanceReportData.time_summary && (
                                    <div className="row mb-4">
                                        <div className="col-md-4">
                                            <Card className="bg-primary bg-opacity-10 border-primary">
                                                <CardBody className="text-center">
                                                    <h4 className="text-primary">{formatTimeHours(attendanceReportData.time_summary.total_worked_hours)}</h4>
                                                    <p className="mb-0">Total Work Hours</p>
                                                </CardBody>
                                            </Card>
                                        </div>
                                        <div className="col-md-4">
                                            <Card className="bg-success bg-opacity-10 border-success">
                                                <CardBody className="text-center">
                                                    <h4 className="text-success">{formatTimeHours(attendanceReportData.time_summary.average_daily_hours)}</h4>
                                                    <p className="mb-0">Average Daily Hours</p>
                                                </CardBody>
                                            </Card>
                                        </div>
                                        <div className="col-md-4">
                                            <Card className="bg-warning bg-opacity-10 border-warning">
                                                <CardBody className="text-center">
                                                    <h4 className="text-warning">{formatTimeHours(attendanceReportData.time_summary.total_overtime_hours)}</h4>
                                                    <p className="mb-0">Overtime Hours</p>
                                                </CardBody>
                                            </Card>
                                        </div>
                                    </div>
                                )}

                                {/* Holiday Details for Weekly/Monthly */}
                                {(attendanceReportData.report_type === 'weekly' || attendanceReportData.report_type === 'monthly') && attendanceReportData.holiday_details && attendanceReportData.holiday_details.holiday_list && attendanceReportData.holiday_details.holiday_list.length > 0 && (
                                    <div className="row mb-4">
                                        <div className="col-12">
                                            <Card>
                                                <CardHeader>
                                                    <h6 className="mb-0">Holidays ({attendanceReportData.holiday_details.total_holidays})</h6>
                                                </CardHeader>
                                                <CardBody>
                                                    <div className="row">
                                                        {attendanceReportData.holiday_details.holiday_list.map((holiday, idx) => (
                                                            <div key={idx} className="col-md-6 mb-2">
                                                                <div className="d-flex align-items-center">
                                                                    <div className="avatar-sm bg-warning bg-opacity-20 rounded me-3 d-flex align-items-center justify-content-center">
                                                                        <IconifyIcon icon="solar:calendar-broken" className="text-warning" />
                                                                    </div>
                                                                    <div>
                                                                        <div className="fw-medium">{holiday.name}</div>
                                                                        <small className="text-muted">{formatDateText(holiday.date)} ({holiday.type})</small>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </CardBody>
                                            </Card>
                                        </div>
                                    </div>
                                )}

                                {/* Detailed Records Table - Use correct field names based on report type */}
                                {(attendanceReportData.report_type === 'weekly' || attendanceReportData.report_type === 'monthly') && (
                                    <div className="table-responsive">
                                        <h6>{attendanceReportData.report_type === 'weekly' ? 'Daily' : 'Monthly'} Attendance Details</h6>
                                        <table className="table table-sm table-striped">
                                            <thead>
                                                <tr>
                                                    <th>Date</th>
                                                    <th>Day</th>
                                                    <th>Check In</th>
                                                    <th>Check Out</th>
                                                    <th>Hours</th>
                                                    <th>Status</th>
                                                    <th style={{ width: "400px" }}>Notes</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {/* Use different field names based on report type */}
                                                {(attendanceReportData.report_type === 'weekly' ? attendanceReportData.daily_attendance : attendanceReportData.detailed_attendance)?.map((record, idx) => (
                                                    <tr key={idx} className={record.is_non_working_day ? 'table-secondary' : ''}>
                                                        <td>{formatDateText(record.date)}</td>
                                                        <td>{record.weekday}</td>
                                                        <td>
                                                            <div>{formatTime(record.clock_in)}</div>
                                                            {record.check_in_location && record.check_in_location !== 'N/A' && record.check_in_location !== '—' && (
                                                                <small className="text-muted fs-11 d-flex align-items-center gap-1 mt-0.5" title={`Check In Location: ${record.check_in_location}`}>
                                                                    <IconifyIcon icon="solar:map-point-broken" className="fs-12 text-secondary flex-shrink-0" />
                                                                    <span className="text-truncate" style={{ maxWidth: '100px' }}>{record.check_in_location}</span>
                                                                </small>
                                                            )}
                                                        </td>
                                                        <td>
                                                            <div>{formatTime(record.clock_out)}</div>
                                                            {record.check_out_location && record.check_out_location !== 'N/A' && record.check_out_location !== '—' && (
                                                                <small className="text-muted fs-11 d-flex align-items-center gap-1 mt-0.5" title={`Check Out Location: ${record.check_out_location}`}>
                                                                    <IconifyIcon icon="solar:map-point-broken" className="fs-12 text-secondary flex-shrink-0" />
                                                                    <span className="text-truncate" style={{ maxWidth: '100px' }}>{record.check_out_location}</span>
                                                                </small>
                                                            )}
                                                        </td>
                                                        <td>{formatTimeHours(record.total_worked_hours)}</td>
                                                        <td>
                                                            <Badge bg={getStatusBadgeClass(record.status)} className="fs-11">
                                                                {record.status}
                                                            </Badge>
                                                            {record.is_holiday && (
                                                                <IconifyIcon icon="solar:calendar-broken" className="text-warning ms-1" title="Holiday" />
                                                            )}
                                                            {record.is_weekend && (
                                                                <IconifyIcon icon="solar:moon-broken" className="text-secondary ms-1" title="Weekend" />
                                                            )}
                                                        </td>
                                                        <td>
                                                            <small className="text-muted">{record.notes || 'No notes'}</small>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="text-center py-5">
                                <IconifyIcon icon="solar:document-broken" className="fs-48 text-muted mb-3" />
                                <h5 className="text-muted">No Report Data</h5>
                                <p className="text-muted">Unable to load employee attendance data.</p>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => {
                            setShowAttendanceReportModal(false);
                            setAttendanceReportData(null);
                        }}>
                            Close
                        </AppButton>

                        {/* Export Buttons */}
                        {attendanceReportData && uiPermissions.canExportAttendance && (
                            <>
                                {/* PDF Export */}
                                <AppButton
                                    variant="outline-danger"
                                    onClick={() => {
                                        const employeeId = attendanceReportData.employee_info.employee_id;
                                        const date = filters.date || new Date().toISOString().split('T')[0];
                                        exportEmployeeAttendancePDF(employeeId, attendanceReportData.report_type, date);
                                    }}
                                    disabled={attendanceExportLoading}
                                >
                                    <IconifyIcon icon="solar:file-text-broken" className="me-1" />
                                    Export PDF
                                </AppButton>

                                {/* Excel Export */}
                                {uiPermissions.canExcelExport && (
                                    <AppButton
                                        variant="outline-success"
                                        onClick={() => {
                                            const employeeId = attendanceReportData.employee_info.employee_id;
                                            const date = filters.date || new Date().toISOString().split('T')[0];
                                            exportEmployeeExcelReport(employeeId, attendanceReportData.report_type, date);
                                        }}
                                        disabled={attendanceExportLoading}
                                    >
                                        <IconifyIcon icon="solar:file-excel-broken" className="me-1" />
                                        Export Excel
                                    </AppButton>
                                )}
                            </>
                        )}

                        {/* Refresh Button */}
                        {attendanceReportData && uiPermissions.canViewAttendance && (
                            <AppButton
                                variant="outline-primary"
                                onClick={() => {
                                    const employeeId = attendanceReportData.employee_info.employee_id;
                                    const date = filters.date || new Date().toISOString().split('T')[0];
                                    if (attendanceReportData.report_type === 'daily') {
                                        fetchEmployeeAttendanceReport(employeeId, 'daily', date);
                                    } else if (attendanceReportData.report_type === 'weekly') {
                                        fetchEmployeeAttendanceReport(employeeId, 'weekly', date);
                                    } else {
                                        fetchEmployeeAttendanceReport(employeeId, 'monthly', date);
                                    }
                                }}
                                disabled={attendanceReportLoading}
                            >
                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                Refresh Data
                            </AppButton>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Company Attendance Export Modal */}
                <Modal show={showCompanyAttendanceExportModal} onHide={() => setShowCompanyAttendanceExportModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:building-broken" className="me-2" />
                            Export Company Attendance Report
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="text-center mb-4">
                            <IconifyIcon icon="solar:building-broken" className="fs-48 text-primary mb-3" />
                            <h5>Company Attendance Export</h5>
                            <p className="text-muted">Export attendance report for the selected company and filters</p>
                        </div>

                        <div className="bg-light rounded p-3 mb-4">
                            <div className="row text-start">
                                <div className="col-6"><strong>Company:</strong></div>
                                <div className="col-6">{getSelectedCompanyName()}</div>
                                <div className="col-6"><strong>Location:</strong></div>
                                <div className="col-6">{getSelectedLocationName()}</div>
                                <div className="col-6"><strong>Date:</strong></div>
                                <div className="col-6">{filters.date}</div>
                            </div>
                        </div>

                        <div className="row g-3 mb-4">
                            <div className="col-4">
                                <Card
                                    className={`h-100 cursor-pointer border-2 ${attendanceExportType === 'daily' ? 'border-primary bg-primary bg-opacity-10' : 'border-light'}`}
                                    onClick={() => setAttendanceExportType('daily')}
                                    style={{ cursor: 'pointer' }}
                                >
                                    <CardBody className="text-center p-3">
                                        <IconifyIcon icon="solar:calendar-broken" className="fs-40 text-primary mb-2" />
                                        <h6 className="mb-1">Daily</h6>
                                        <small className="text-muted">Single day</small>
                                    </CardBody>
                                </Card>
                            </div>
                            <div className="col-4">
                                <Card
                                    className={`h-100 cursor-pointer border-2 ${attendanceExportType === 'monthly-summarized' ? 'border-warning bg-warning bg-opacity-10' : 'border-light'}`}
                                    onClick={() => setAttendanceExportType('monthly-summarized')}
                                    style={{ cursor: 'pointer' }}
                                >
                                    <CardBody className="text-center p-3">
                                        <IconifyIcon icon="solar:document-text-broken" className="fs-40 text-warning mb-2" />
                                        <h6 className="mb-1">Monthly - Summarized</h6>
                                        <small className="text-muted">Summary view</small>
                                    </CardBody>
                                </Card>
                            </div>
                            <div className="col-4">
                                <Card
                                    className={`h-100 cursor-pointer border-2 ${attendanceExportType === 'monthly-calendar' ? 'border-danger bg-danger bg-opacity-10' : 'border-light'}`}
                                    onClick={() => setAttendanceExportType('monthly-calendar')}
                                    style={{ cursor: 'pointer' }}
                                >
                                    <CardBody className="text-center p-3">
                                        <IconifyIcon icon="solar:calendar-broken" className="fs-40 text-danger mb-2" />
                                        <h6 className="mb-1">Monthly - Calendar</h6>
                                        <small className="text-muted">Calendar view</small>
                                    </CardBody>
                                </Card>
                            </div>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowCompanyAttendanceExportModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={exportCompanyAttendanceReport}
                            disabled={attendanceExportLoading}
                        >
                            <IconifyIcon icon="solar:file-text-broken" className="me-2" />
                            Export {attendanceExportType === 'daily' ? 'Daily' : attendanceExportType === 'monthly-summarized' ? 'Monthly Summarized' : 'Monthly Calendar'} PDF
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                <CompanyExcelExportModal />
                <EnhancedCustomRangeModal />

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
                        <AppButton variant="secondary" onClick={() => setShowHolidaysModal(false)}>
                            Close
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Employee Status Modal */}
                <EmployeeStatusModal />

                <PendingRequestsModal />

                {/* Add this CSS for hover effects */}
                <style jsx>{`
                .hover-shadow {
                    transition: all 0.3s ease;
                }
                .hover-shadow:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 4px 12px rgba(0,0,0,0.15) !important;
                }
                .pending-requests-list .card:hover {
                    border-color: var(--bs-primary) !important;
                }
            `}</style>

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
                {/* Add hover styles */}
                <style jsx>{`
    .hover-card:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 8px rgba(0,0,0,0.1);
    }
    .hover-bg-light:hover {
        background-color: #f8f9fa !important;
    }
    .cursor-pointer {
        cursor: pointer;
    }
`}</style>
                <style jsx>{`
    .dropdown-menu {
        border: 1px solid #dee2e6;
        border-radius: 0.375rem;
        box-shadow: 0 0.5rem 1rem rgba(0, 0, 0, 0.15);
    }

    .dropdown-item {
        transition: background-color 0.15s ease-in-out;
    }

    .dropdown-item:hover,
    .dropdown-item.active {
        background-color: #f8f9fa;
        color: #495057;
    }

    .dropdown-item.active {
        background-color: #e9ecef;
        font-weight: 500;
    }

    .dropdown-item:focus {
        background-color: #e9ecef;
        outline: none;
    }

    .avatar-xs {
        width: 24px;
        height: 24px;
        font-size: 0.75rem;
        display: flex !important;
        align-items: center;
        justify-content: center;
    }

    .fs-10 {
        font-size: 0.625rem;
    }

    .fs-12 {
        font-size: 0.75rem;
    }

    .dropdown-header {
        padding: 0.5rem 1rem;
        margin-bottom: 0;
        font-size: 0.75rem;
        color: inherit;
        white-space: nowrap;
        background-color: transparent;
        border-bottom: 1px solid #dee2e6;
    }

    .form-control:focus {
        border-color: #0d6efd;
        box-shadow: 0 0 0 0.2rem rgba(13, 110, 253, 0.25);
    }

    .border-primary {
        border-color: #0d6efd !important;
    }

    /* Smooth animations */
    .dropdown-menu.show {
        animation: dropdownFadeIn 0.15s ease-out;
    }

    @keyframes dropdownFadeIn {
        from {
            opacity: 0;
            transform: translateY(-10px);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }

    /* Performance optimization for large lists */
    .dropdown-menu {
        will-change: transform;
        backface-visibility: hidden;
    }

    .dropdown-item {
        will-change: background-color;
    }
`}</style>
            </>
        </PageAccessGuard>
    );
};

export default HRDashboardPage;