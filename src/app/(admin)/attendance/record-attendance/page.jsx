'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { getAllEmployees } from '@/helpers/employeeData';
import Link from 'next/link';
import {
    Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form,
    Modal, InputGroup, Alert, Badge, Dropdown,
    Table, Spinner, OverlayTrigger, Tooltip
} from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useSearchParams, usePathname } from 'next/navigation';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import dynamic from 'next/dynamic';
import BaseURL from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';
import useOpt from '@/hooks/useOpt';
import PaginationBar from '@/components/PaginationBar';

// Chart.js imports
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

const attendanceTableStyles = `
.attendance-table-container {
  position: relative;
  max-height: calc(100vh - 400px);
  min-height: 300px;
  overflow: auto;
  border: 1px solid #dee2e6;
  border-radius: 0.375rem;
}

/* Custom premium thin scrollbar */
.attendance-table-container::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

.attendance-table-container::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 4px;
}

.attendance-table-container::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 4px;
}

.attendance-table-container::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}

.attendance-table {
  margin-bottom: 0;
  min-width: 100%;
}

.attendance-table thead th {
  position: sticky;
  top: 0;
  background-color: #f8f9fa !important;
  z-index: 10;
  border-bottom: 2px solid #dee2e6;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.attendance-table tbody tr:hover {
  background-color: #f8f9fa;
}

/* Scroll indicators */
.scroll-indicator {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  background: rgba(0,0,0,0.7);
  color: white;
  padding: 8px 12px;
  border-radius: 20px;
  z-index: 20;
  animation: pulse 2s infinite;
}

.scroll-indicator-right {
  right: 10px;
}

.scroll-indicator-left {
  left: 10px;
}

@keyframes pulse {
  0% { opacity: 0.6; }
  50% { opacity: 1; }
  100% { opacity: 0.6; }
}

@media (max-width: 1200px) {
  .attendance-table-container {
    border-radius: 0;
    margin: 0 -15px;
  }
}
`;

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

// Dynamic import for Chart.js
const Bar = dynamic(() => import('react-chartjs-2').then((mod) => mod.Bar), { ssr: false });
const Doughnut = dynamic(() => import('react-chartjs-2').then((mod) => mod.Doughnut), { ssr: false });
const PolarArea = dynamic(() => import('react-chartjs-2').then((mod) => mod.PolarArea), { ssr: false });

// CHART.JS DATA VALIDATION HELPERS
const sanitizeChartValue = (value, defaultValue = 0) => {
    if (value === null || value === undefined || value === '' || isNaN(value)) {
        return parseFloat(defaultValue.toFixed(2));
    }
    const num = Number(value);
    const sanitized = isNaN(num) ? defaultValue : Math.max(0, num);
    return parseFloat(sanitized.toFixed(2));
};

const sanitizePercentage = (value, defaultValue = 0) => {
    const num = sanitizeChartValue(value, defaultValue);
    const percentage = Math.min(100, Math.max(0, num));
    return parseFloat(percentage.toFixed(2));
};

const AttendanceRecordPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('record-attendance', ['view', 'update', 'export', 'excel_export', 'lock_unlock_attendance']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canSync: hasPermission('update'),
        canExport: hasPermission('export'),
        canExportExcel: hasPermission('excel_export'),
        canReport: hasPermission('export'),
        canLockUnlockAttendance: hasPermission('lock_unlock_attendance'),
        canManage: hasAnyPermission(),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['update', 'export']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    const [reportType, setReportType] = useState('daily'); // 'daily' or 'monthly'
    const [showReportSelectionModal, setShowReportSelectionModal] = useState(false);
    const [selectedEmployeeForReport, setSelectedEmployeeForReport] = useState(null);
    const [selectedSyncLocation, setSelectedSyncLocation] = useState('');

    // Add these new state variables after the existing ones
    const [customRangeStartDate, setCustomRangeStartDate] = useState('');
    const [customRangeEndDate, setCustomRangeEndDate] = useState('');
    const [customRangeType, setCustomRangeType] = useState('employee'); // 'employee' or 'company'
    const [selectedExportFormat, setSelectedExportFormat] = useState('pdf'); // 'pdf' or 'excel'

    // Cache refs for API data
    const employeeDataCache = useRef(null);
    const companiesCache = useRef(null);
    const initialDataFetched = useRef(false);
    const abortControllerRef = useRef(null);

    // Lock/Unlock states
    const [isAttendanceLocked, setIsAttendanceLocked] = useState(false);
    const [showLockModal, setShowLockModal] = useState(false);
    const [lockAction, setLockAction] = useState('lock'); // 'lock' or 'unlock'

    // Loading states - more granular
    const [loadingStates, setLoadingStates] = useState({
        initial: true,
        employees: false,
        companies: false,
        attendance: false,
        locations: false,
        departments: false,
        sync: false,
        report: false,
        export: false
    });

    // Data states
    const [rawAttendanceRecords, setRawAttendanceRecords] = useState([]);
    const [employeeData, setEmployeeData] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [locations, setLocations] = useState([]);
    const [statusMap, setStatusMap] = useState({});
    const [lockStartDate, setLockStartDate] = useState('');
    const [lockEndDate, setLockEndDate] = useState('');
    const [syncStartDate, setSyncStartDate] = useState('');
    const [syncEndDate, setSyncEndDate] = useState('');

    const searchParams = useSearchParams();
    const pathname = usePathname();

    // Filter States with safe defaults
    const [selectedDate, setSelectedDate] = useState(() => {
        const urlDate = searchParams.get('date');
        if (urlDate) {
            const parts = urlDate.split('-');
            if (parts.length === 3) {
                if (parts[0].length === 4) {
                    return urlDate;
                }
                const [day, month, year] = parts;
                return `${year}-${month}-${day}`;
            }
        }
        return new Date().toISOString().split('T')[0];
    });
    const urlDateUsed = useRef(false);
    const [selectedCompany, setSelectedCompany] = useState(() => searchParams.get('company_id') || '');
    const [selectedLocation, setSelectedLocation] = useState(() => searchParams.get('location_id') || '');
    const [selectedDepartment, setSelectedDepartment] = useState(() => searchParams.get('department_id') || '');
    const [selectedStatus, setSelectedStatus] = useState(() => searchParams.get('status') || '');
    const [searchInput, setSearchInput] = useState(() => searchParams.get('search') || '');
    const [searchTerm, setSearchTerm] = useState(() => searchParams.get('search') || '');

    const [currentPage, setCurrentPage] = useState(() => Number(searchParams.get('page')) || 1);
    const [pageSize, setPageSize] = useState(() => Number(searchParams.get('page_size')) || 20);
    const [totalPages, setTotalPages] = useState(1);
    const [totalRecords, setTotalRecords] = useState(0);

    // Options conversion with useOpt hook
    const companyOptions = useOpt(companies, 'id', 'name');
    const locationOptions = useOpt(locations, 'id', 'name');
    const departmentOptions = useOpt(departments, 'id', 'name');

    // Modal States
    const [showSyncModal, setShowSyncModal] = useState(false);
    const [showEmployeeReportModal, setShowEmployeeReportModal] = useState(false);
    const [showCompanyPdfModal, setShowCompanyPdfModal] = useState(false);
    const [showCompanyExcelModal, setShowCompanyExcelModal] = useState(false);
    const [showCompanyReportModal, setShowCompanyReportModal] = useState(false);
    const [showNotesModal, setShowNotesModal] = useState(false);
    const [showMonthlyPdfModal, setShowMonthlyPdfModal] = useState(false);
    const [showMonthlyExcelModal, setShowMonthlyExcelModal] = useState(false);
    const [showCustomRangePdfModal, setShowCustomRangePdfModal] = useState(false);
    const [showCustomRangeExcelModal, setShowCustomRangeExcelModal] = useState(false);
    const [monthlyExportSubtype, setMonthlyExportSubtype] = useState('summarized'); // 'summarized' or 'calendar'

    const [exportReportType, setExportReportType] = useState('monthly'); // 'daily' or 'monthly'

    // Form States
    const [reportData, setReportData] = useState(null);
    const [companyReportData, setCompanyReportData] = useState(null);
    const [selectedNotes, setSelectedNotes] = useState('');

    const [showScrollIndicators, setShowScrollIndicators] = useState(false);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);
    const tableContainerRef = useRef(null);

    // Handle scroll detection
    const handleScroll = useCallback((e) => {
        const container = e.target;
        const scrollLeft = container.scrollLeft;
        const scrollWidth = container.scrollWidth;
        const clientWidth = container.clientWidth;

        setCanScrollLeft(scrollLeft > 0);
        setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
    }, []);

    // Add touch support for better mobile experience
    const addTouchSupport = useCallback(() => {
        const container = tableContainerRef.current;
        if (!container) return;

        let isScrolling = false;
        let startX = 0;
        let scrollLeft = 0;

        const handleTouchStart = (e) => {
            isScrolling = true;
            startX = e.touches[0].pageX - container.offsetLeft;
            scrollLeft = container.scrollLeft;
        };

        const handleTouchMove = (e) => {
            if (!isScrolling) return;
            e.preventDefault();
            const x = e.touches[0].pageX - container.offsetLeft;
            const walk = (x - startX) * 2;
            container.scrollLeft = scrollLeft - walk;
        };

        const handleTouchEnd = () => {
            isScrolling = false;
        };

        container.addEventListener('touchstart', handleTouchStart);
        container.addEventListener('touchmove', handleTouchMove);
        container.addEventListener('touchend', handleTouchEnd);

        return () => {
            container.removeEventListener('touchstart', handleTouchStart);
            container.removeEventListener('touchmove', handleTouchMove);
            container.removeEventListener('touchend', handleTouchEnd);
        };
    }, []);

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Summary States
    const [summaryData, setSummaryData] = useState({
        total_records: 0,
        status_breakdown: {},
        department_breakdown: {},
        location_breakdown: {},
        is_holiday: false,
        holiday_info: null
    });

    // Optimized loading state setter
    const updateLoadingState = useCallback((key, value) => {
        setLoadingStates(prev => ({ ...prev, [key]: value }));
    }, []);

    // Optimized alert function
    const showAlert = useCallback((message, type, duration = 4000) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), duration);
    }, []);

    // Only abort for attendance records (when filters change rapidly)
    const abortAttendanceRequest = useCallback(() => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }
        abortControllerRef.current = new AbortController();
        return abortControllerRef.current;
    }, []);

    // CHART.JS SAFE CHART WRAPPER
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
                    // console.error('Chart validation error:', error);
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
            const ChartComponent = type === 'doughnut' ? Doughnut : type === 'bar' ? Bar : PolarArea;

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
            // console.error('Chart rendering error:', error);
            return (
                <div className="d-flex align-items-center justify-content-center flex-column" style={{ height: `${height}px` }}>
                    <IconifyIcon icon="solar:chart-broken" className="fs-48 text-muted mb-2" />
                    <p className="text-muted mb-1">Rendering Error</p>
                    <small className="text-muted">{error.message}</small>
                </div>
            );
        }
    };

    // Optimized employee data fetching with caching
    const fetchEmployeeData = useCallback(async () => {
        // Prevent duplicate calls
        if (employeeDataCache.current) {
            setEmployeeData(employeeDataCache.current);
            return employeeDataCache.current;
        }

        try {
            updateLoadingState('employees', true);
            // console.log('Fetching employee data...');
            const employees = await getAllEmployees();
            employeeDataCache.current = employees;
            setEmployeeData(employees);
            // console.log('Employee data fetched:', employees.length, 'employees');
            return employees;
        } catch (error) {
            // console.error('Error fetching employee data:', error);
            showAlert('Failed to load employee data', 'danger');
            return [];
        } finally {
            updateLoadingState('employees', false);
        }
    }, [updateLoadingState, showAlert]);

    // Dynamic fetch filter options using the utils API
    const fetchFiltersData = useCallback(async (companyId = selectedCompany, locationId = selectedLocation) => {
        try {
            updateLoadingState('initial', true);

            const params = new URLSearchParams();
            if (companyId) {
                params.set('company_id', companyId);
            }
            if (locationId) {
                params.set('location_id', locationId);
            }

            const response = await fetch(
                `${API_BASE_URL}/api/service_attendance/attendance-records/utils/?${params.toString()}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                }
            );

            if (response.ok) {
                const data = await response.json();

                if (data.status) {
                    setStatusMap(data.status);
                }
                if (data.companies) {
                    setCompanies(data.companies);

                    // Auto-select first company if none is selected
                    if (data.companies.length > 0 && !companyId) {
                        const firstCompanyId = String(data.companies[0].id);
                        setSelectedCompany(firstCompanyId);
                    }
                }
                if (data.locations) {
                    setLocations(data.locations);
                } else {
                    setLocations([]);
                }
                if (data.departments) {
                    setDepartments(data.departments);
                } else {
                    setDepartments([]);
                }
            }
        } catch (error) {
            console.error('Error fetching filter options:', error);
            showAlert('Failed to load filter options', 'danger');
        } finally {
            updateLoadingState('initial', false);
        }
    }, [API_BASE_URL, API_TOKEN, selectedCompany, selectedLocation, updateLoadingState, showAlert]);

    // Check if attendance is locked for the selected month
    const checkAttendanceLockStatus = useCallback(async (companyId, date) => {
        if (!companyId || !date) return;

        try {
            const selectedDateObj = new Date(date).toISOString().split('T')[0];

            const params = new URLSearchParams({
                company_id: companyId,
                start_date: selectedDateObj,
                end_date: selectedDateObj
            });

            const response = await fetch(
                `${API_BASE_URL}/api/service_attendance/attendance-records/check-lock-attendance/?${params}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    }
                }
            );

            if (response.ok) {
                const data = await response.json();
                setIsAttendanceLocked(data.is_locked || false);
            }
        } catch (error) {
            console.error('Error checking lock status:', error);
            setIsAttendanceLocked(false);
        }
    }, [API_BASE_URL, API_TOKEN]);


    // Optimized attendance records fetching with selective abort controller
    const fetchAttendanceRecords = useCallback(async (companyId, date, employees, pageNum = currentPage, size = pageSize) => {
        if (!companyId || !date) {
            return;
        }

        try {
            updateLoadingState('attendance', true);
            const controller = abortAttendanceRequest();

            const params = new URLSearchParams({
                date: date,
                company_id: companyId,
                page: String(pageNum),
                page_size: String(size)
            });

            if (selectedLocation) params.append('location_id', selectedLocation);
            if (selectedDepartment) params.append('department_id', selectedDepartment);
            if (selectedStatus) params.append('status', selectedStatus);
            if (searchTerm.trim()) params.append('search', searchTerm.trim());

            const response = await fetch(
                `${API_BASE_URL}/api/service_attendance/attendance-records/list-attendance-records/?${params.toString()}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                    signal: controller.signal
                }
            );

            if (response.ok) {
                const data = await response.json();
                const paginatedData = data.paginated_data || {};
                const results = paginatedData.results || [];

                // Format designation, location, department name by matching with employees if available
                const employeeMap = new Map(employees.map(emp => [emp.employee_id, emp]));

                const enhancedRecords = results.map(record => {
                    const employee = employeeMap.get(record.employee);

                    // Get department name by matching department ID
                    let departmentName = 'Not Assigned';
                    if (employee?.employee_department && departments.length > 0) {
                        const dept = departments.find(d => d.id === employee.employee_department);
                        if (dept) {
                            departmentName = dept.name;
                        }
                    }

                    // Get location name by matching location ID  
                    let locationName = 'Not Assigned';
                    if (employee?.employee_working_location && locations.length > 0) {
                        const location = locations.find(l => l.id === employee.employee_working_location);
                        if (location) {
                            locationName = location.name;
                        }
                    }

                    return {
                        ...record,
                        employee_info: employee || {},
                        employee_name: record.employee_name || employee?.employee_full_name || 'Unknown Employee',
                        employee_department: departmentName,
                        employee_company: employee?.employee_company_name || 'Not Assigned',
                        employee_location: locationName,
                        employee_designation: record.designation || employee?.employee_designation_name || 'Not Assigned'
                    };
                });

                setRawAttendanceRecords(enhancedRecords);
                setTotalPages(paginatedData.total_pages || 1);
                setTotalRecords(paginatedData.count || 0);

                setSummaryData({
                    total_records: paginatedData.count || 0,
                    status_breakdown: data.summary?.status_breakdown || {},
                    department_breakdown: data.summary?.department_breakdown || {},
                    location_breakdown: data.summary?.location_breakdown || {},
                    is_holiday: data.is_holiday || false,
                    holiday_info: data.holiday_info || null,
                    weekday: data.weekday || '',
                    company: data.company || null
                });
            }
        } catch (error) {
            if (error.name !== 'AbortError') {
                showAlert('Failed to fetch attendance records', 'danger');
            }
        } finally {
            updateLoadingState('attendance', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert, abortAttendanceRequest, selectedLocation, selectedDepartment, selectedStatus, searchTerm, currentPage, pageSize, departments, locations]);

    // Handle lock/unlock attendance
    const handleLockUnlockAttendance = useCallback(async () => {

        if (!uiPermissions.canLockUnlockAttendance) {
            showAlert('You do not have permission to lock/unlock attendance', 'warning');
            return;
        }

        if (!selectedCompany) {
            showAlert('Please select company', 'warning');
            return;
        }

        // UPDATED VALIDATION - More explicit checking
        const hasStartDate = lockStartDate && lockStartDate !== '';
        const hasEndDate = lockEndDate && lockEndDate !== '';


        if (!hasStartDate || !hasEndDate) {
            showAlert('Please select both start and end date', 'warning');
            return;
        }

        try {
            updateLoadingState('sync', true);

            const endpoint = lockAction === 'lock' ? 'lock-attendance' : 'unlock-attendance';

            const response = await fetch(
                `${API_BASE_URL}/api/service_attendance/attendance-records/${endpoint}/`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        company_id: selectedCompany,
                        start_date: lockStartDate,
                        end_date: lockEndDate
                    })
                }
            );

            const data = await response.json();

            if (response.ok) {
                showAlert(
                    `Successfully ${lockAction === 'lock' ? 'locked' : 'unlocked'} ${data.success} attendance records`,
                    'success'
                );
                setIsAttendanceLocked(lockAction === 'lock');
                setShowLockModal(false);
                // Clear dates after successful operation
                setLockStartDate('');
                setLockEndDate('');
                // Refresh attendance data
                fetchAttendanceRecords(selectedCompany, selectedDate, employeeData);
            } else {
                throw new Error(data.error || `Failed to ${lockAction} attendance`);
            }
        } catch (error) {
            console.error(`Error ${lockAction}ing attendance:`, error);
            showAlert(error.message || `Failed to ${lockAction} attendance`, 'danger');
        } finally {
            updateLoadingState('sync', false);
        }
    }, [uiPermissions.canLockUnlockAttendance, selectedCompany, selectedDate, lockAction, lockStartDate, lockEndDate, API_BASE_URL, API_TOKEN, updateLoadingState, showAlert, fetchAttendanceRecords, employeeData]);

    // ✅ PERMISSIONS: Initial data loading and dynamic filter options fetching
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView && API_TOKEN) {
            fetchEmployeeData();
            fetchFiltersData(selectedCompany, selectedLocation);
        }
    }, [permissionsLoading, uiPermissions.canView, API_TOKEN, selectedCompany, selectedLocation, fetchEmployeeData, fetchFiltersData]);

    // Debounce searchInput and update searchTerm
    useEffect(() => {
        const timer = setTimeout(() => {
            setSearchTerm(searchInput);
            setCurrentPage(1);
        }, 500); // 500ms debounce
        return () => clearTimeout(timer);
    }, [searchInput]);

    // Sync searchInput state with URL parameter changes (e.g. browser navigation)
    useEffect(() => {
        const urlSearch = searchParams.get('search') || '';
        if (urlSearch !== searchInput) {
            setSearchInput(urlSearch);
            setSearchTerm(urlSearch);
        }
    }, [searchParams, searchInput]);

    // Sync state changes with URL query parameters
    useEffect(() => {
        const updates = {
            date: selectedDate ? (() => {
                const parts = selectedDate.split('-');
                if (parts.length === 3) {
                    const [year, month, day] = parts;
                    return `${day}-${month}-${year}`;
                }
                return selectedDate;
            })() : '',
            company_id: selectedCompany,
            location_id: selectedLocation,
            department_id: selectedDepartment,
            status: selectedStatus,
            search: searchTerm,
            page: String(currentPage),
            page_size: String(pageSize),
        };

        const params = new URLSearchParams();
        Object.entries(updates).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                params.set(key, String(value));
            }
        });
        window.history.replaceState(null, '', `${pathname}?${params.toString()}`);
    }, [
        selectedDate,
        selectedCompany,
        selectedLocation,
        selectedDepartment,
        selectedStatus,
        searchTerm,
        currentPage,
        pageSize,
        pathname
    ]);

    // ✅ PERMISSIONS: Attendance data fetching with permission check
    useEffect(() => {
        if (selectedCompany && selectedDate && employeeData.length > 0 && !loadingStates.initial && !loadingStates.employees && uiPermissions.canView) {
            fetchAttendanceRecords(selectedCompany, selectedDate, employeeData, currentPage, pageSize);
        }
    }, [
        selectedCompany,
        selectedDate,
        selectedLocation,
        selectedDepartment,
        selectedStatus,
        searchTerm,
        currentPage,
        pageSize,
        employeeData,
        loadingStates.initial,
        loadingStates.employees,
        uiPermissions.canView,
        fetchAttendanceRecords
    ]);

    // Check lock status when company or date changes
    useEffect(() => {
        if (selectedCompany && selectedDate && !loadingStates.initial && uiPermissions.canSync) {
            checkAttendanceLockStatus(selectedCompany, selectedDate);
        }
    }, [selectedCompany, selectedDate, loadingStates.initial, uiPermissions.canSync, checkAttendanceLockStatus]);

    const safeCompare = (value, compareWith) => {
        if (value === null || value === undefined) return false;
        return value.toString() === compareWith.toString();
    };

    // Utility functions
    const formatTime = useCallback((datetimeString) => {
        if (!datetimeString || datetimeString === '--:--:--') return '--:--';
        try {
            const date = new Date(datetimeString);
            return date.toLocaleString('en-US', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                hour12: true
            });
        } catch {
            return datetimeString;
        }
    }, []);

    const formatTimeHours = (decimalHours) => {
        if (!decimalHours || decimalHours === 0) return '0 hours';

        const hours = Math.floor(decimalHours);
        const minutes = Math.round((decimalHours - hours) * 60);

        if (hours === 0) {
            return `${minutes} minutes`;
        } else if (minutes === 0) {
            return `${hours} hour${hours > 1 ? 's' : ''}`;
        } else {
            return `${hours} hour${hours > 1 ? 's' : ''} ${minutes} minutes`;
        }
    };

    const filteredAndSearchedRecords = useMemo(() => {
        return rawAttendanceRecords;
    }, [rawAttendanceRecords]);


    // Add scroll indicator check effect
    useEffect(() => {
        const container = tableContainerRef.current;
        if (container) {
            const hasHorizontalScroll = container.scrollWidth > container.clientWidth;
            setShowScrollIndicators(hasHorizontalScroll);

            if (hasHorizontalScroll) {
                setCanScrollRight(true);
                setCanScrollLeft(false);
            }
        }
    }, [filteredAndSearchedRecords]);

    // Add effect to initialize touch support
    useEffect(() => {
        const cleanup = addTouchSupport();
        return cleanup;
    }, [addTouchSupport]);

    // Optimized attendance statistics
    const attendanceStats = useMemo(() => {
        if (!filteredAndSearchedRecords.length) {
            return { totalAttendance: 0, presentCount: 0, absentCount: 0, lateCount: 0, halfDayCount: 0, attendancePercentage: 0 };
        }

        const totalRecords = filteredAndSearchedRecords.length;
        const presentCount = filteredAndSearchedRecords.filter(r => r?.status === 'present').length;
        const absentCount = filteredAndSearchedRecords.filter(r => r?.status === 'absent').length;
        const lateCount = filteredAndSearchedRecords.filter(r => r?.status === 'late').length;
        const halfDayCount = filteredAndSearchedRecords.filter(r => r?.status === 'half day').length;
        const totalAttendance = presentCount + lateCount + halfDayCount;
        const attendancePercentage = ((totalAttendance / totalRecords) * 100).toFixed(1);

        return { totalAttendance, presentCount, absentCount, lateCount, halfDayCount, attendancePercentage };
    }, [filteredAndSearchedRecords]);

    // ✅ PERMISSIONS: Protected sync function
    const syncFromBiotime = useCallback(async () => {
        if (!uiPermissions.canSync) {
            showAlert('You do not have permission to sync attendance data', 'warning');
            return;
        }

        if (!selectedCompany || !syncStartDate || !syncEndDate) {
            showAlert('Please select start and end date', 'warning');
            return;
        }


        try {
            updateLoadingState('sync', true);

            const requestBody = {
                company_id: selectedCompany,
                start_date: syncStartDate,
                end_date: syncEndDate,
                location_id: selectedSyncLocation || null
            };


            const response = await fetch(
                `${API_BASE_URL}/api/service_attendance/attendance-records/sync-biotime/`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(requestBody)
                }
            );

            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    showAlert(
                        `${data.success}`,
                        'success'
                    );
                    // Refresh attendance data
                    fetchAttendanceRecords(selectedCompany, selectedDate, employeeData);
                } else {
                    showAlert(`Sync failed: ${data.error}`, 'danger');
                }
            } else {
                throw new Error('Sync request failed');
            }
        } catch (error) {
            // console.error('Error syncing from biotime:', error);
            showAlert('Failed to sync from biotime', 'danger');
        } finally {
            updateLoadingState('sync', false);
            setShowSyncModal(false);
            setSelectedSyncLocation(''); // Reset location after sync
        }
    }, [uiPermissions.canSync, selectedCompany, selectedDate, syncStartDate, syncEndDate, selectedSyncLocation, API_BASE_URL, API_TOKEN, updateLoadingState, showAlert, fetchAttendanceRecords, employeeData]);

    const getWeekStartDate = useCallback((date) => {
        const d = new Date(date);
        const day = d.getDay();
        const diff = d.getDate() - day; // Adjust to get Monday as start of week
        const weekStart = new Date(d.setDate(diff));
        return weekStart.toISOString().split('T')[0];
    }, []);

    // ✅ PERMISSIONS: Protected employee report functions
    const fetchEmployeeMonthlyReport = useCallback(async (employeeId, month) => {
        if (!uiPermissions.canReport) {
            showAlert('You do not have permission to generate reports', 'warning');
            return;
        }

        if (!selectedCompany || !employeeId) {
            showAlert('Company and employee information required', 'warning');
            return;
        }

        try {
            updateLoadingState('report', true);
            // console.log('Fetching employee MONTHLY report for:', employeeId, 'month:', month);

            const params = new URLSearchParams({
                employee_id: employeeId,
                month: month, // YYYY-MM format
                company_id: selectedCompany
            });

            const response = await fetch(
                `${API_BASE_URL}/api/service_attendance/attendance-records/employee-monthly-report/?${params}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    }
                }
            );

            if (!response.ok) {
                throw new Error(`Monthly report API call failed: ${response.status}`);
            }

            const data = await response.json();
            // console.log('Employee monthly report data received:', data);

            setReportData({
                ...data,
                report_type: 'monthly'
            });

        } catch (error) {
            // console.error('Error fetching employee monthly report:', error);
            showAlert('Failed to fetch employee monthly report: ' + error.message, 'danger');
        } finally {
            updateLoadingState('report', false);
        }
    }, [uiPermissions.canReport, selectedCompany, API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    const fetchEmployeeDailyReport = useCallback(async (employeeId, date) => {
        if (!uiPermissions.canReport) {
            showAlert('You do not have permission to generate reports', 'warning');
            return;
        }

        if (!selectedCompany || !employeeId || !date) {
            showAlert('Company, employee, and date information required', 'warning');
            return;
        }

        try {
            updateLoadingState('report', true);
            // console.log('Fetching employee DAILY report for:', employeeId, 'date:', date);

            const params = new URLSearchParams({
                employee_id: employeeId,
                date: date,
                company_id: selectedCompany
            });

            const response = await fetch(
                `${API_BASE_URL}/api/service_attendance/attendance-records/employee-daily-report/?${params}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    }
                }
            );

            if (!response.ok) {
                throw new Error(`Daily report API call failed: ${response.status}`);
            }

            const data = await response.json();
            // console.log('Employee daily report data received:', data);

            setReportData({
                ...data,
                report_type: 'daily'
            });

        } catch (error) {
            // console.error('Error fetching employee daily report:', error);
            showAlert('Failed to fetch employee daily report: ' + error.message, 'danger');
        } finally {
            updateLoadingState('report', false);
        }
    }, [uiPermissions.canReport, selectedCompany, API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    const fetchEmployeeWeeklyReport = useCallback(async (employeeId, date) => {
        if (!uiPermissions.canReport) {
            showAlert('You do not have permission to generate reports', 'warning');
            return;
        }

        if (!selectedCompany || !employeeId || !date) {
            showAlert('Company, employee, and date information required', 'warning');
            return;
        }

        try {
            updateLoadingState('report', true);
            // console.log('Fetching employee WEEKLY report for:', employeeId, 'date:', date);

            const params = new URLSearchParams({
                employee_id: employeeId,
                date: date,
                company_id: selectedCompany
            });

            const response = await fetch(
                `${API_BASE_URL}/api/service_attendance/attendance-records/employee-weekly-report/?${params}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    }
                }
            );

            if (!response.ok) {
                throw new Error(`Weekly report API call failed: ${response.status}`);
            }

            const data = await response.json();
            // console.log('Employee weekly report data received:', data);

            setReportData({
                ...data,
                report_type: 'weekly'
            });

        } catch (error) {
            // console.error('Error fetching employee weekly report:', error);
            showAlert('Failed to fetch employee weekly report: ' + error.message, 'danger');
        } finally {
            updateLoadingState('report', false);
        }
    }, [uiPermissions.canReport, selectedCompany, API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    // ✅ PERMISSIONS: Protected company report function
    const fetchCompanyMonthlyReport = useCallback(async () => {
        if (!uiPermissions.canReport) {
            showAlert('You do not have permission to generate reports', 'warning');
            return;
        }

        try {
            // console.log('=== Company Report Generation (With Filters) ===');
            updateLoadingState('report', true);

            // Use FILTERED records instead of all records
            const recordsForReport = filteredAndSearchedRecords;

            if (!recordsForReport || !Array.isArray(recordsForReport) || recordsForReport.length === 0) {
                // console.log('No filtered records available for report');

                // Get filter names for display
                let companyName = 'Unknown Company';
                let locationName = 'All Locations';
                let departmentName = 'All Departments';

                // Safe lookups
                try {
                    if (companies && selectedCompany) {
                        const company = companies.find(c => c?.id?.toString() === selectedCompany);
                        if (company?.name) companyName = company.name;
                    }
                    if (locations && selectedLocation) {
                        const location = locations.find(l => l?.id?.toString() === selectedLocation);
                        if (location?.name) locationName = location.name;
                    }
                    if (departments && selectedDepartment) {
                        const department = departments.find(d => d?.id?.toString() === selectedDepartment);
                        if (department?.name) departmentName = department.name;
                    }
                } catch (e) {
                    // console.warn('Error getting filter names:', e);
                }

                // Create a report showing current filters even with no data
                const fallbackReport = {
                    company_info: {
                        name: companyName,
                        location: locationName,
                        department: departmentName,
                        month: new Date(selectedDate || new Date()).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
                        report_date: selectedDate || new Date().toISOString().split('T')[0],
                        filters_applied: {
                            company: selectedCompany ? companyName : 'All Companies',
                            location: selectedLocation ? locationName : 'All Locations',
                            department: selectedDepartment ? departmentName : 'All Departments',
                            status: selectedStatus || 'All Status',
                            search: searchTerm || 'No Search'
                        }
                    },
                    summary: {
                        total_employees: 0,
                        present_count: 0,
                        absent_count: 0,
                        late_count: 0,
                        on_leave_count: 0,
                        half_day_count: 0,
                        attendance_percentage: '0.0'
                    },
                    hourly_summary: {
                        total_hours: '0.0',
                        average_hours: '0.0',
                        total_overtime: '0.0'
                    }
                };

                setCompanyReportData(fallbackReport);
                return;
            }

            // Get CURRENT filter names (not just selected company)
            let companyName = 'Unknown Company';
            let locationName = selectedLocation ? 'Unknown Location' : 'All Locations';
            let departmentName = selectedDepartment ? 'Unknown Department' : 'All Departments';

            try {
                if (companies && selectedCompany) {
                    const company = companies.find(c => c?.id?.toString() === selectedCompany);
                    if (company?.name) companyName = company.name;
                }
                if (locations && selectedLocation) {
                    const location = locations.find(l => l?.id?.toString() === selectedLocation);
                    if (location?.name) locationName = location.name;
                }
                if (departments && selectedDepartment) {
                    const department = departments.find(d => d?.id?.toString() === selectedDepartment);
                    if (department?.name) departmentName = department.name;
                }
            } catch (e) {
                // console.warn('Error getting filter names:', e);
            }

            // Calculate statistics from FILTERED records
            let presentCount = 0, absentCount = 0, lateCount = 0, onLeaveCount = 0, halfDayCount = 0;
            let totalHours = 0, totalOvertime = 0;

            // console.log('Processing', recordsForReport.length, 'FILTERED records...');
            recordsForReport.forEach((record, index) => {
                try {
                    if (!record) return;

                    const status = record.status || '';
                    switch (status.toLowerCase()) {
                        case 'present': presentCount++; break;
                        case 'absent': absentCount++; break;
                        case 'late': lateCount++; break;
                        case 'on leave': onLeaveCount++; break;
                        case 'exchanged leave': presentCount++; break;
                        case 'half day': halfDayCount++; break;
                    }

                    if (record.workhours != null) {
                        const hours = parseFloat(record.workhours);
                        if (!isNaN(hours)) totalHours += hours;
                    }

                    if (record.overtime_hours != null) {
                        const overtime = parseFloat(record.overtime_hours);
                        if (!isNaN(overtime)) totalOvertime += overtime;
                    }
                } catch (e) {
                    // console.warn(`Error processing record ${index}:`, e);
                }
            });

            const totalEmployees = recordsForReport.length;
            const totalAttendance = presentCount + lateCount;
            const attendancePercentage = totalEmployees > 0 ?
                ((totalAttendance / totalEmployees) * 100).toFixed(1) : '0.0';
            const averageHours = totalEmployees > 0 ?
                (totalHours / totalEmployees).toFixed(1) : '0.0';

            // Create the report with CURRENT FILTER context
            const companyStats = {
                company_info: {
                    name: companyName,
                    location: locationName,
                    department: departmentName,
                    month: new Date(selectedDate || new Date()).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
                    report_date: selectedDate || new Date().toISOString().split('T')[0],
                    // Add filter context
                    filters_applied: {
                        company: selectedCompany ? companyName : 'All Companies',
                        location: selectedLocation ? locationName : 'All Locations',
                        department: selectedDepartment ? departmentName : 'All Departments',
                        status: selectedStatus || 'All Status',
                        search: searchTerm || 'No Search'
                    }
                },
                summary: {
                    total_employees: totalEmployees,
                    present_count: presentCount,
                    absent_count: absentCount,
                    late_count: lateCount,
                    on_leave_count: onLeaveCount,
                    half_day_count: halfDayCount,
                    attendance_percentage: attendancePercentage
                },
                hourly_summary: {
                    total_hours: totalHours.toFixed(1),
                    average_hours: averageHours,
                    total_overtime: totalOvertime.toFixed(1)
                }
            };

            // console.log('Filtered Company Report Generated:', companyStats);
            setCompanyReportData(companyStats);
        } catch (error) {
            // console.error('ERROR in filtered company report generation:', error);
            showAlert('Failed to fetch company report: ' + error.message, 'danger');
        } finally {
            updateLoadingState('report', false);
        }
    }, [uiPermissions.canReport, filteredAndSearchedRecords, selectedCompany, selectedLocation, selectedDepartment, selectedDate, selectedStatus, searchTerm, updateLoadingState, showAlert, companies, departments, locations]);

    // Add these export functions after the existing ones

    // Employee PDF exports
    const exportEmployeePDF = useCallback(async (reportType, employeeId, date) => {
        if (!uiPermissions.canExport) {
            showAlert('You do not have permission to export reports', 'warning');
            return;
        }

        try {
            updateLoadingState('export', true);
            const params = new URLSearchParams({
                employee_id: employeeId,
                date: date,
                company_id: selectedCompany
            });

            const endpoint = `employee-${reportType}-pdf`;
            const response = await fetch(`${API_BASE_URL}/api/service_attendance/attendance-records/${endpoint}/?${params}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;

                // Try to get filename from response headers, fallback to generated name
                const contentDisposition = response.headers.get('content-disposition');
                let filename = `${reportType}_report_${employeeId}_${date}.pdf`;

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
                showAlert(`${reportType.charAt(0).toUpperCase() + reportType.slice(1)} PDF report exported successfully`, 'success');
            } else {
                throw new Error('Export failed');
            }
        } catch (error) {
            console.error(`Error exporting ${reportType} PDF:`, error);
            showAlert(`Failed to export ${reportType} PDF report`, 'danger');
        } finally {
            updateLoadingState('export', false);
        }
    }, [uiPermissions.canExport, selectedCompany, API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    // Employee Excel exports
    const exportEmployeeExcel = useCallback(async (reportType, employeeId, date) => {
        if (!uiPermissions.canExportExcel) {
            showAlert('You do not have permission to export Excel reports', 'warning');
            return;
        }

        try {
            updateLoadingState('export', true);
            const params = new URLSearchParams({
                employee_id: employeeId,
                date: date,
                company_id: selectedCompany
            });

            const endpoint = `employee-${reportType}-excel`;
            const response = await fetch(`${API_BASE_URL}/api/service_attendance/attendance-records/${endpoint}/?${params}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;

                // Try to get filename from response headers, fallback to generated name
                const contentDisposition = response.headers.get('content-disposition');
                let filename = `${reportType}_report_${employeeId}_${date}.xlsx`;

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
                showAlert(`${reportType.charAt(0).toUpperCase() + reportType.slice(1)} Excel report exported successfully`, 'success');
            } else {
                throw new Error('Export failed');
            }
        } catch (error) {
            console.error(`Error exporting ${reportType} Excel:`, error);
            showAlert(`Failed to export ${reportType} Excel report`, 'danger');
        } finally {
            updateLoadingState('export', false);
        }
    }, [uiPermissions.canExportExcel, selectedCompany, API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    // Company PDF export
    const exportCompanyPDF = useCallback(async () => {
        if (!uiPermissions.canExport) {
            showAlert('You do not have permission to export PDF reports', 'warning');
            return;
        }

        try {
            updateLoadingState('export', true);
            const params = new URLSearchParams({
                date: selectedDate,
                company_id: selectedCompany,
            });

            if (selectedLocation) params.append('location_id', selectedLocation);
            if (selectedDepartment) params.append('department_id', selectedDepartment);
            if (selectedStatus) params.append('status', selectedStatus);

            const endpoint = exportReportType === 'daily' ? 'company-daily-pdf' : 'company-monthly-pdf';
            const response = await fetch(`${API_BASE_URL}/api/service_attendance/attendance-records/${endpoint}/?${params}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;

                // Try to get filename from response headers, fallback to generated name
                const contentDisposition = response.headers.get('content-disposition');
                let filename = `${exportReportType}_company_report_${selectedDate}.pdf`;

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
                showAlert(`${exportReportType === 'daily' ? 'Daily' : 'Monthly'} company PDF report exported successfully`, 'success');
            } else {
                throw new Error('Export failed');
            }
        } catch (error) {
            console.error(`Error exporting ${exportReportType} company PDF:`, error);
            showAlert(`Failed to export ${exportReportType} company PDF report`, 'danger');
        } finally {
            updateLoadingState('export', false);
            setShowCompanyPdfModal(false);
        }
    }, [uiPermissions.canExport, exportReportType, selectedDate, selectedCompany, selectedLocation, selectedDepartment, selectedStatus, API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    // Monthly Summarized / Calendar export
    const exportCompanyMonthlySubtype = useCallback(async (formatOverride = null) => {
        const format = formatOverride || selectedExportFormat;
        const isPDF = format === 'pdf';
        if (isPDF && !uiPermissions.canExport) {
            showAlert('You do not have permission to export PDF reports', 'warning');
            return;
        }
        if (!isPDF && !uiPermissions.canExportExcel) {
            showAlert('You do not have permission to export Excel reports', 'warning');
            return;
        }

        try {
            updateLoadingState('export', true);
            const params = new URLSearchParams({
                date: selectedDate,
                company_id: selectedCompany,
            });

            if (selectedLocation) params.append('location_id', selectedLocation);
            if (selectedDepartment) params.append('department_id', selectedDepartment);
            if (selectedStatus) params.append('status', selectedStatus);

            const endpointBase = monthlyExportSubtype === 'summarized'
                ? 'company-monthly-summary'
                : 'company-monthly-calendar';
            const endpoint = `${endpointBase}-${isPDF ? 'pdf' : 'excel'}`;

            const response = await fetch(`${API_BASE_URL}/api/service_attendance/attendance-records/${endpoint}/?${params}`, {
                headers: { 'Authorization': `Bearer ${API_TOKEN}` },
            });

            if (response.status === 202) {
                const data = await response.json();
                showAlert(data.detail || 'File is being processed. You will be notified when it is completed.', 'info', 8000);
            } else if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;

                const contentDisposition = response.headers.get('content-disposition');
                const ext = isPDF ? 'pdf' : 'xlsx';
                let filename = `monthly_${monthlyExportSubtype}_report_${selectedDate}.${ext}`;

                if (contentDisposition) {
                    const match = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
                    if (match && match[1]) filename = match[1].replace(/['"]/g, '');
                }

                a.download = filename;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
                showAlert(`Monthly ${monthlyExportSubtype} ${isPDF ? 'PDF' : 'Excel'} report exported successfully`, 'success');
            } else {
                throw new Error('Export failed');
            }
        } catch (error) {
            console.error(`Error exporting monthly ${monthlyExportSubtype}:`, error);
            showAlert(`Failed to export monthly ${monthlyExportSubtype} report`, 'danger');
        } finally {
            updateLoadingState('export', false);
            setShowMonthlyPdfModal(false);
            setShowMonthlyExcelModal(false);
        }
    }, [
        selectedExportFormat, monthlyExportSubtype,
        uiPermissions.canExport, uiPermissions.canExportExcel,
        selectedDate, selectedCompany, selectedLocation, selectedDepartment, selectedStatus,
        API_BASE_URL, API_TOKEN, updateLoadingState, showAlert
    ]);

    // Custom range exports
    const exportCustomRange = useCallback(async (type, format, startDate, endDate, employeeId = null) => {
        const canExport = format === 'pdf' ? uiPermissions.canExport : uiPermissions.canExportExcel;

        if (!canExport) {
            showAlert(`You do not have permission to export ${format.toUpperCase()} reports`, 'warning');
            return;
        }

        try {
            updateLoadingState('export', true);
            const params = new URLSearchParams({
                start_date: startDate,
                end_date: endDate,
                company_id: selectedCompany,
            });

            if (employeeId) params.append('employee_id', employeeId);
            if (selectedLocation) params.append('location_id', selectedLocation);
            if (selectedDepartment) params.append('department_id', selectedDepartment);
            if (selectedStatus) params.append('status', selectedStatus);

            const endpoint = `${type}-custom-range-${format}`;
            const response = await fetch(`${API_BASE_URL}/api/service_attendance/attendance-records/${endpoint}/?${params}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;

                // Try to get filename from response headers, fallback to generated name
                const contentDisposition = response.headers.get('content-disposition');
                const extension = format === 'pdf' ? 'pdf' : 'xlsx';
                let filename = `${type}_custom_range_${startDate}_to_${endDate}.${extension}`;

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
                showAlert(`Custom range ${format.toUpperCase()} report exported successfully`, 'success');
            } else {
                throw new Error('Export failed');
            }
        } catch (error) {
            console.error(`Error exporting custom range ${format}:`, error);
            showAlert(`Failed to export custom range ${format.toUpperCase()} report`, 'danger');
        } finally {
            updateLoadingState('export', false);
            setShowCustomRangePdfModal(false);
            setShowCustomRangeExcelModal(false);
        }
    }, [uiPermissions.canExport, uiPermissions.canExportExcel, selectedCompany, selectedLocation, selectedDepartment, selectedStatus, API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    // ✅ PERMISSIONS: Updated export function to handle both daily and monthly reports
    const exportCompanyReport = useCallback(async () => {
        if (!uiPermissions.canExportExcel) {
            showAlert('You do not have permission to export Excel reports', 'warning');
            return;
        }

        try {
            updateLoadingState('export', true);
            const params = new URLSearchParams({
                date: selectedDate,
                company_id: selectedCompany,
            });

            if (selectedLocation) params.append('location_id', selectedLocation);
            if (selectedDepartment) params.append('department_id', selectedDepartment);
            if (selectedStatus) params.append('status', selectedStatus);
            if (searchTerm.trim()) params.append('search', searchTerm.trim());

            const endpoint = exportReportType === 'daily'
                ? 'company-daily-excel'
                : 'company-monthly-excel';

            const response = await fetch(`${API_BASE_URL}/api/service_attendance/attendance-records/${endpoint}/?${params}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;

                // Try to get filename from response headers, fallback to generated name
                const contentDisposition = response.headers.get('content-disposition');
                let filename = `${exportReportType}_report_${selectedDate}`;
                if (selectedLocation) {
                    const locationName = locations.find(l => l?.id?.toString() === selectedLocation)?.name || 'location';
                    filename += `_${locationName.replace(/[^a-zA-Z0-9]/g, '_')}`;
                }
                if (selectedDepartment) {
                    const deptName = departments.find(d => d?.id?.toString() === selectedDepartment)?.name || 'dept';
                    filename += `_${deptName.replace(/[^a-zA-Z0-9]/g, '_')}`;
                }
                filename += '.xlsx';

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
                showAlert(`${exportReportType === 'daily' ? 'Daily' : 'Monthly'} company Excel report exported successfully`, 'success');
            } else {
                throw new Error('Export failed');
            }
        } catch (error) {
            console.error(`Error exporting ${exportReportType} company Excel:`, error);
            showAlert(`Failed to export ${exportReportType} company Excel report`, 'danger');
        } finally {
            updateLoadingState('export', false);
            setShowCompanyExcelModal(false);
        }
    }, [
        uiPermissions.canExportExcel,
        selectedDate,
        selectedCompany,
        selectedLocation,
        selectedDepartment,
        selectedStatus,
        searchTerm,
        exportReportType,
        locations,
        departments,
        API_BASE_URL,
        API_TOKEN,
        updateLoadingState,
        showAlert
    ]);

    const getStatusColor = useCallback((status) => {
        if (!status) return 'light';
        const colors = {
            'present': 'success',
            'absent': 'danger',
            'late': 'warning',
            'half day': 'info',
            'on leave': 'secondary',
            'exchanged leave': 'primary',
            'holiday': 'primary',
            'weekend': 'dark',
            'no_record': 'light'
        };
        return colors[status.toLowerCase()] || 'light';
    }, []);

    // ✅ PERMISSIONS: Protected event handlers
    const handleEmployeeReport = useCallback((employeeId, reportTypeOverride = null) => {
        if (!uiPermissions.canReport) {
            showAlert('You do not have permission to generate reports', 'warning');
            return;
        }

        const currentReportType = reportTypeOverride || 'daily'; // Default to daily

        // console.log('Opening employee report for:', employeeId, 'type:', currentReportType, 'date:', selectedDate);

        if (currentReportType === 'monthly') {
            // For monthly report, extract YYYY-MM from selectedDate
            const month = selectedDate.slice(0, 7); // Extract YYYY-MM
            fetchEmployeeMonthlyReport(employeeId, month);
        } else if (currentReportType === 'weekly') {
            // For weekly report, use the exact selectedDate as the week start
            fetchEmployeeWeeklyReport(employeeId, selectedDate);
        } else {
            // For daily report, use the exact selectedDate
            fetchEmployeeDailyReport(employeeId, selectedDate);
        }

        setShowEmployeeReportModal(true);
    }, [uiPermissions.canReport, selectedDate, fetchEmployeeMonthlyReport, fetchEmployeeWeeklyReport, fetchEmployeeDailyReport, showAlert]);

    const handleCompanyReport = useCallback(() => {
        if (!uiPermissions.canReport) {
            showAlert('You do not have permission to generate reports', 'warning');
            return;
        }

        try {
            // console.log('=== Company Report Debug ===');
            // console.log('Selected Company:', selectedCompany);
            // console.log('Selected Date:', selectedDate);
            // console.log('Employee Data Length:', employeeData?.length || 0);
            // console.log('Raw Attendance Records:', rawAttendanceRecords?.length || 0);
            // console.log('Filtered Records Length:', filteredAndSearchedRecords?.length || 0);
            // console.log('Companies Array:', companies?.length || 0);
            // console.log('Locations Array:', locations?.length || 0);
            // console.log('Departments Array:', departments?.length || 0);
            // console.log('============================');

            // More permissive validation - allow report even with no records
            if (!selectedCompany || selectedCompany === '' || !selectedDate || selectedDate === '') {
                showAlert('Please select a company and date', 'warning');
                return;
            }

            if (!employeeData || employeeData.length === 0) {
                showAlert('Employee data is not loaded yet. Please wait...', 'warning');
                return;
            }

            // Generate report even if no attendance records (will show zeros)
            // console.log('Generating company report...');
            fetchCompanyMonthlyReport();
            setShowCompanyReportModal(true);
        } catch (error) {
            // console.error('Error in handleCompanyReport:', error);
            showAlert('Error opening company report: ' + (error.message || 'Unknown error'), 'danger');
        }
    }, [uiPermissions.canReport, selectedCompany, selectedDate, employeeData, fetchCompanyMonthlyReport, showAlert]);

    const handleNotesView = useCallback((notes) => {
        setSelectedNotes(notes || 'No notes available');
        setShowNotesModal(true);
    }, []);

    // ✅ PERMISSIONS: Protected sync modal handler
    const handleSyncClick = useCallback(() => {
        if (!uiPermissions.canSync) {
            showAlert('You do not have permission to sync attendance data', 'warning');
            return;
        }
        setShowSyncModal(true);
    }, [uiPermissions.canSync, showAlert]);

    // ✅ PERMISSIONS: Protected export modal handler
    const handleExportClick = useCallback(() => {
        if (!uiPermissions.canExport) {
            showAlert('You do not have permission to export reports', 'warning');
            return;
        }
        setShowCompanyExportModal(true);
    }, [uiPermissions.canExport, showAlert]);

    const statusChoices = useOpt(statusMap);

    // ENHANCED CHART.JS CONFIGURATIONS

    // Better Attendance Distribution Chart
    const getAttendanceDistributionChart = useCallback((data) => {
        try {
            const summaryData = (data && typeof data === 'object' && data.summary) ? data.summary : {};

            const presentCount = sanitizeChartValue(summaryData.present_count);
            const lateCount = sanitizeChartValue(summaryData.late_count);
            const absentCount = sanitizeChartValue(summaryData.absent_count);
            const halfDayCount = sanitizeChartValue(summaryData.half_day_count);
            const onLeaveCount = sanitizeChartValue(summaryData.on_leave_count);

            const totalCount = presentCount + lateCount + absentCount + halfDayCount + onLeaveCount;
            if (totalCount === 0) {
                return {
                    data: {
                        labels: ['No Data Available'],
                        datasets: [{
                            data: [1],
                            backgroundColor: ['#e9ecef'],
                            borderColor: ['#dee2e6'],
                            borderWidth: 2
                        }]
                    },
                    options: {
                        plugins: {
                            legend: { display: false },
                            tooltip: {
                                callbacks: {
                                    label: () => 'No attendance data available'
                                }
                            }
                        }
                    }
                };
            }

            const chartData = [];
            const labels = [];
            const colors = [];
            const borderColors = [];

            if (presentCount > 0) {
                chartData.push(presentCount);
                labels.push('Present');
                colors.push('#28a745');
                borderColors.push('#1e7e34');
            }
            if (lateCount > 0) {
                chartData.push(lateCount);
                labels.push('Late');
                colors.push('#ffc107');
                borderColors.push('#e0a800');
            }
            if (absentCount > 0) {
                chartData.push(absentCount);
                labels.push('Absent');
                colors.push('#dc3545');
                borderColors.push('#c82333');
            }
            if (halfDayCount > 0) {
                chartData.push(halfDayCount);
                labels.push('Half Day');
                colors.push('#17a2b8');
                borderColors.push('#138496');
            }
            if (onLeaveCount > 0) {
                chartData.push(onLeaveCount);
                labels.push('On Leave');
                colors.push('#6c757d');
                borderColors.push('#5a6268');
            }

            return {
                data: {
                    labels: labels,
                    datasets: [{
                        data: chartData,
                        backgroundColor: colors,
                        borderColor: borderColors,
                        borderWidth: 3,
                        hoverOffset: 8,
                        hoverBorderWidth: 4
                    }]
                },
                options: {
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: {
                                padding: 25,
                                usePointStyle: true,
                                font: {
                                    size: 13,
                                    weight: 'bold'
                                },
                                generateLabels: function (chart) {
                                    const data = chart.data;
                                    return data.labels.map((label, i) => {
                                        const value = data.datasets[0].data[i];
                                        const total = data.datasets[0].data.reduce((a, b) => a + b, 0);
                                        const percentage = ((value / total) * 100);
                                        return {
                                            text: `${label}: ${value} (${percentage.toFixed(1)}%)`,
                                            fillStyle: data.datasets[0].backgroundColor[i],
                                            strokeStyle: data.datasets[0].borderColor[i],
                                            lineWidth: 2,
                                            hidden: false,
                                            index: i
                                        };
                                    });
                                }
                            }
                        },
                        tooltip: {
                            backgroundColor: 'rgba(0,0,0,0.8)',
                            titleColor: '#fff',
                            bodyColor: '#fff',
                            borderColor: '#fff',
                            borderWidth: 1,
                            callbacks: {
                                label: function (context) {
                                    const label = context.label || '';
                                    const value = context.parsed;
                                    const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                    const percentage = ((value / total) * 100);
                                    return `${label}: ${value.toFixed(0)} employee${value !== 1 ? 's' : ''} (${percentage.toFixed(1)}%)`;
                                }
                            }
                        }
                    },
                    cutout: '65%',
                    animation: {
                        animateScale: true,
                        animateRotate: true,
                        duration: 1200
                    },
                    elements: {
                        arc: {
                            borderJoinStyle: 'round'
                        }
                    }
                }
            };
        } catch (error) {
            // console.error('Attendance distribution chart error:', error);
            return {
                data: {
                    labels: ['Error'],
                    datasets: [{
                        data: [1],
                        backgroundColor: ['#dc3545']
                    }]
                },
                options: {
                    plugins: { legend: { display: false } }
                }
            };
        }
    }, []);

    const handleEmployeeAction = useCallback((employeeId) => {
        if (!uiPermissions.canReport) {
            showAlert('You do not have permission to generate reports', 'warning');
            return;
        }
        // console.log('Opening report selection for employee:', employeeId);
        setSelectedEmployeeForReport(employeeId);
        setShowReportSelectionModal(true);
    }, [uiPermissions.canReport, showAlert]);

    // Handler to fetch selected report type
    const handleReportTypeSelection = useCallback((reportType) => {
        // console.log('Selected report type:', reportType, 'for employee:', selectedEmployeeForReport);

        if (!selectedEmployeeForReport) {
            showAlert('No employee selected', 'warning');
            return;
        }

        // Close selection modal
        setShowReportSelectionModal(false);

        if (reportType === 'custom_range') {
            // Open custom range modal with employee pre-selected
            setCustomRangeType('employee');
            setCustomRangeStartDate('');
            setCustomRangeEndDate('');
            setSelectedExportFormat('pdf'); // Default to PDF
            setShowCustomRangeModal(true);
            return;
        }

        // Fetch the appropriate report for other types
        if (reportType === 'daily') {
            fetchEmployeeDailyReport(selectedEmployeeForReport, selectedDate);
        } else if (reportType === 'weekly') {
            fetchEmployeeWeeklyReport(selectedEmployeeForReport, selectedDate);
        } else if (reportType === 'monthly') {
            const month = selectedDate.slice(0, 7); // Extract YYYY-MM
            fetchEmployeeMonthlyReport(selectedEmployeeForReport, month);
        }

        // Open report modal
        setShowEmployeeReportModal(true);
    }, [selectedEmployeeForReport, selectedDate, fetchEmployeeDailyReport, fetchEmployeeWeeklyReport, fetchEmployeeMonthlyReport, showAlert]);

    const getEmployeeAttendanceChart = useCallback((data) => {
        try {
            // console.log('Generating employee attendance chart with data:', data);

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
            const presentDays = sanitizeChartValue(summary.present_days);
            const lateDays = sanitizeChartValue(summary.late_days);
            const absentDays = sanitizeChartValue(summary.absent_days);

            // console.log('Chart values:', { presentDays, lateDays, absentDays });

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
            // console.error('Employee bar chart error:', error);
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

    // Enhanced Productivity Chart
    const getProductivityChart = useCallback((data) => {
        try {
            // console.log('Generating productivity chart with data:', data);

            const hourlyData = (data && typeof data === 'object' && data.hourly_summary) ? data.hourly_summary : {};
            const summaryData = (data && typeof data === 'object' && data.summary) ? data.summary : {};

            // Basic values - sanitized with 2 decimal places
            const totalHours = sanitizeChartValue(hourlyData.total_hours);
            const averageHours = sanitizeChartValue(hourlyData.average_hours);
            const totalEmployees = sanitizeChartValue(summaryData.total_employees);
            const presentCount = sanitizeChartValue(summaryData.present_count);
            const lateCount = sanitizeChartValue(summaryData.late_count);

            // 1. ATTENDANCE RATE - formatted to 2 decimal places
            const attendancePercentage = totalEmployees > 0 ?
                sanitizePercentage(((presentCount + lateCount) / totalEmployees) * 100) : 0;

            // 2. PRODUCTIVITY (How close to full working hours) - formatted to 2 decimal places
            const productivityPercentage = averageHours > 0 ?
                sanitizePercentage((averageHours / 8) * 100) : 0;

            // 3. EFFICIENCY (How well present employees utilized their time) - formatted to 2 decimal places
            const presentEmployees = presentCount + lateCount;
            const efficiencyPercentage = presentEmployees > 0 ?
                sanitizePercentage((totalHours / (presentEmployees * 8)) * 100) : 0;

            // console.log('Productivity metrics calculated:', {
            //     attendancePercentage: `${attendancePercentage}% (${presentCount + lateCount}/${totalEmployees} employees present)`,
            //         productivityPercentage: `${productivityPercentage}% (${averageHours}h average vs 8h standard)`,
            //             efficiencyPercentage: `${efficiencyPercentage}% (${totalHours}h total / ${presentEmployees * 8}h expected)`
            // });

            return {
                data: {
                    labels: [
                        `Attendance Rate (${(presentCount + lateCount).toFixed(0)}/${totalEmployees.toFixed(0)})`,
                        `Productivity (${averageHours.toFixed(2)}h avg)`,
                        `Efficiency (${totalHours.toFixed(2)}h total)`
                    ],
                    datasets: [{
                        data: [attendancePercentage, productivityPercentage, efficiencyPercentage],
                        backgroundColor: [
                            'rgba(26, 183, 234, 0.7)',  // Attendance - Blue
                            'rgba(0, 132, 255, 0.7)',   // Productivity - Dark Blue  
                            'rgba(57, 83, 158, 0.7)'    // Efficiency - Navy
                        ],
                        borderColor: [
                            '#1ab7ea',
                            '#0084ff',
                            '#39539E'
                        ],
                        borderWidth: 2
                    }]
                },
                options: {
                    plugins: {
                        legend: {
                            position: 'right',
                            labels: {
                                padding: 20,
                                usePointStyle: true,
                                font: { size: 12 },
                                generateLabels: function (chart) {
                                    const data = chart.data;
                                    if (data.labels.length && data.datasets.length) {
                                        return data.labels.map((label, i) => {
                                            const value = data.datasets[0].data[i];
                                            return {
                                                text: `${label}: ${value.toFixed(2)}%`,
                                                fillStyle: data.datasets[0].backgroundColor[i],
                                                strokeStyle: data.datasets[0].borderColor[i],
                                                lineWidth: data.datasets[0].borderWidth,
                                                hidden: false,
                                                index: i
                                            };
                                        });
                                    }
                                    return [];
                                }
                            }
                        },
                        tooltip: {
                            callbacks: {
                                label: function (context) {
                                    const label = context.label || '';
                                    const value = context.parsed.r || 0;

                                    // Custom tooltips with explanations - formatted to 2 decimal places
                                    let explanation = '';
                                    if (label.includes('Attendance')) {
                                        explanation = `\nEmployees present: ${(presentCount + lateCount).toFixed(0)} out of ${totalEmployees.toFixed(0)}`;
                                    } else if (label.includes('Productivity')) {
                                        explanation = `\nAverage: ${averageHours.toFixed(2)}h vs 8.00h standard`;
                                    } else if (label.includes('Efficiency')) {
                                        explanation = `\nTotal: ${totalHours.toFixed(2)}h worked by ${presentEmployees.toFixed(0)} employees`;
                                    }

                                    return `${label}: ${value.toFixed(2)}%${explanation}`;
                                }
                            }
                        }
                    },
                    scales: {
                        r: {
                            beginAtZero: true,
                            max: 100,
                            ticks: {
                                stepSize: 20,
                                callback: function (value) {
                                    return value.toFixed(2) + '%';
                                }
                            }
                        }
                    },
                    animation: {
                        animateScale: true,
                        animateRotate: true
                    }
                }
            };
        } catch (error) {
            // console.error('Productivity polar chart error:', error);
            return {
                data: {
                    labels: ['Attendance', 'Productivity', 'Efficiency'],
                    datasets: [{
                        data: [0, 0, 0],
                        backgroundColor: ['#1ab7ea', '#0084ff', '#39539E']
                    }]
                },
                options: {
                    plugins: { legend: { display: false } },
                    scales: { r: { beginAtZero: true, max: 100 } }
                }
            };
        }
    }, []);

    // ✅ PERMISSIONS: Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Attendance Management" title="Attendance Records" />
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
                <PageTitle subName="Attendance Management" title="Attendance Records" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-3">Loading system data...</p>
                                <div className="d-flex justify-content-center gap-3 mt-3">
                                    <Badge bg={loadingStates.companies ? 'primary' : 'success'}>
                                        Companies {loadingStates.companies ? '...' : '✓'}
                                    </Badge>
                                    <Badge bg={loadingStates.employees ? 'primary' : 'success'}>
                                        Employees {loadingStates.employees ? '...' : '✓'}
                                    </Badge>
                                    <Badge bg={loadingStates.locations ? 'primary' : 'success'}>
                                        Locations {loadingStates.locations ? '...' : '✓'}
                                    </Badge>
                                    <Badge bg={loadingStates.departments ? 'primary' : 'success'}>
                                        Departments {loadingStates.departments ? '...' : '✓'}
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
        // PERMISSIONS: PageAccessGuard wrapper
        <PageAccessGuard featureName="record-attendance" requiredAction="view">
            <>
                <PageTitle subName="Attendance Management" title="Attendance Records" />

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

                {/* Summary Cards */}
                <Row className="mb-4">
                    <Col xl={2} md={4}>
                        <Card className="bg-primary bg-opacity-10 border-primary">
                            <CardBody>
                                <div className="d-flex align-items-center">
                                    <div className="avatar-sm bg-primary rounded-circle d-flex align-items-center justify-content-center me-3">
                                        <IconifyIcon icon="solar:users-group-rounded-broken" className="text-white fs-18" />
                                    </div>
                                    <div>
                                        <h4 className="mb-0">{filteredAndSearchedRecords.length}</h4>
                                        <p className="text-muted mb-0">Total Records</p>
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col xl={2} md={4}>
                        <Card className="bg-info bg-opacity-10 border-info">
                            <CardBody>
                                <div className="d-flex align-items-center">
                                    <div className="avatar-sm bg-info rounded-circle d-flex align-items-center justify-content-center me-3">
                                        <IconifyIcon icon="solar:clock-circle-broken" className="text-white fs-18" />
                                    </div>
                                    <div>
                                        <h4 className="mb-0">{attendanceStats.totalAttendance}</h4>
                                        <p className="text-muted mb-0">Total Attendance</p>
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col xl={2} md={4}>
                        <Card className="bg-success bg-opacity-10 border-success">
                            <CardBody>
                                <div className="d-flex align-items-center">
                                    <div className="avatar-sm bg-success rounded-circle d-flex align-items-center justify-content-center me-3">
                                        <IconifyIcon icon="solar:check-circle-broken" className="text-white fs-18" />
                                    </div>
                                    <div>
                                        <h4 className="mb-0">{attendanceStats.presentCount}</h4>
                                        <p className="text-muted mb-0">Present</p>
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col xl={2} md={4}>
                        <Card className="bg-danger bg-opacity-10 border-danger">
                            <CardBody>
                                <div className="d-flex align-items-center">
                                    <div className="avatar-sm bg-danger rounded-circle d-flex align-items-center justify-content-center me-3">
                                        <IconifyIcon icon="solar:close-circle-broken" className="text-white fs-18" />
                                    </div>
                                    <div>
                                        <h4 className="mb-0">{attendanceStats.absentCount}</h4>
                                        <p className="text-muted mb-0">Absent</p>
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col xl={2} md={4}>
                        <Card className="bg-warning bg-opacity-10 border-warning">
                            <CardBody>
                                <div className="d-flex align-items-center">
                                    <div className="avatar-sm bg-warning rounded-circle d-flex align-items-center justify-content-center me-3">
                                        <IconifyIcon icon="solar:clock-circle-broken" className="text-white fs-18" />
                                    </div>
                                    <div>
                                        <h4 className="mb-0">{attendanceStats.lateCount}</h4>
                                        <p className="text-muted mb-0">Late</p>
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col xl={2} md={4}>
                        <Card className="bg-info bg-opacity-10 border-info">
                            <CardBody>
                                <div className="d-flex align-items-center">
                                    <div className="avatar-sm bg-info rounded-circle d-flex align-items-center justify-content-center me-3">
                                        <IconifyIcon icon="solar:clock-circle-broken" className="text-white fs-18" />
                                    </div>
                                    <div>
                                        <h4 className="mb-0">{attendanceStats.halfDayCount}</h4>
                                        <p className="text-muted mb-0">Half Day</p>
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* Main Content */}
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader className="border-bottom">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <CardTitle as={'h4'} className="mb-0">
                                        Attendance Records
                                        {loadingStates.attendance && (
                                            <Spinner animation="border" size="sm" className="ms-2" />
                                        )}
                                        {summaryData.is_holiday && (
                                            <Badge bg="warning" className="ms-2">
                                                {summaryData.holiday_info?.name || 'Holiday'}
                                            </Badge>
                                        )}
                                        {summaryData.weekday && (
                                            <Badge bg="secondary" className="ms-2">
                                                {summaryData.weekday}
                                            </Badge>
                                        )}
                                    </CardTitle>
                                    <div className="d-flex gap-2">
                                        {/* ✅ PERMISSIONS: Protected Lock/Unlock Button */}
                                        {uiPermissions.canLockUnlockAttendance && (
                                            <Button
                                                variant={isAttendanceLocked ? "outline-warning" : "outline-danger"}
                                                size="sm"
                                                onClick={() => {
                                                    const action = isAttendanceLocked ? 'unlock' : 'lock';
                                                    setLockAction(action);
                                                    setLockStartDate(selectedDate || '');
                                                    setLockEndDate(selectedDate || '');
                                                    setShowLockModal(true);
                                                }}
                                                disabled={!selectedCompany || !selectedDate || !employeeData.length || loadingStates.sync}
                                            >
                                                <IconifyIcon
                                                    icon={isAttendanceLocked ? "solar:lock-unlocked-broken" : "solar:lock-broken"}
                                                    className="me-1"
                                                />
                                                {isAttendanceLocked ? 'Unlock' : 'Lock'} Attendance
                                            </Button>
                                        )}

                                        {/* ✅ PERMISSIONS: Protected Sync Button */}
                                        {uiPermissions.canSync && (
                                            <Button
                                                variant="outline-info"
                                                size="sm"
                                                onClick={handleSyncClick}
                                                disabled={!selectedCompany || !selectedDate || !employeeData.length || loadingStates.sync}
                                            >
                                                {loadingStates.sync ? (
                                                    <Spinner animation="border" size="sm" className="me-1" />
                                                ) : (
                                                    <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                )}
                                                Sync BioTime
                                            </Button>
                                        )}

                                        {/* ✅ PERMISSIONS: Protected Company Report Button */}
                                        {uiPermissions.canReport && (
                                            <Button
                                                variant="outline-primary"
                                                size="sm"
                                                onClick={handleCompanyReport}
                                                disabled={!selectedCompany || !selectedDate || !employeeData.length || loadingStates.report}
                                            >
                                                {loadingStates.report ? (
                                                    <Spinner animation="border" size="sm" className="me-1" />
                                                ) : (
                                                    <IconifyIcon icon="solar:chart-2-broken" className="me-1" />
                                                )}
                                                Company Statistics
                                            </Button>
                                        )}

                                        {/* ✅ PERMISSIONS: Replace single export button with dropdown */}
                                        {(uiPermissions.canExport || uiPermissions.canExportExcel) && (
                                            <Dropdown>
                                                <Dropdown.Toggle
                                                    variant="outline-primary"
                                                    size="sm"
                                                    disabled={!selectedCompany || !selectedDate || !employeeData.length || loadingStates.export}
                                                >
                                                    {loadingStates.export ? (
                                                        <Spinner animation="border" size="sm" className="me-1" />
                                                    ) : (
                                                        <IconifyIcon icon="solar:download-broken" className="me-1" />
                                                    )}
                                                    Export Reports
                                                </Dropdown.Toggle>
                                                <Dropdown.Menu>
                                                    <Dropdown.Header>Daily Reports</Dropdown.Header>
                                                    {uiPermissions.canExport && (
                                                        <Dropdown.Item
                                                            onClick={() => {
                                                                setExportReportType('daily');
                                                                setShowCompanyPdfModal(true);
                                                            }}
                                                            disabled={loadingStates.export}
                                                        >
                                                            <IconifyIcon icon="solar:file-text-broken" className="me-2 text-danger" />
                                                            Daily PDF Report
                                                        </Dropdown.Item>
                                                    )}
                                                    {uiPermissions.canExportExcel && (
                                                        <Dropdown.Item
                                                            onClick={() => {
                                                                setExportReportType('daily');
                                                                setShowCompanyExcelModal(true);
                                                            }}
                                                            disabled={loadingStates.export}
                                                        >
                                                            <IconifyIcon icon="solar:file-excel-broken" className="me-2 text-success" />
                                                            Daily Excel Report
                                                        </Dropdown.Item>
                                                    )}

                                                    <Dropdown.Divider />
                                                    <Dropdown.Header>Monthly Reports</Dropdown.Header>
                                                    {uiPermissions.canExport && (
                                                        <>
                                                            <Dropdown.Item
                                                                onClick={() => {
                                                                    setMonthlyExportSubtype('summarized');
                                                                    setShowMonthlyPdfModal(true);
                                                                }}
                                                                disabled={loadingStates.export}
                                                            >
                                                                <IconifyIcon icon="solar:document-text-broken" className="me-2 text-danger" />
                                                                Monthly PDF - Summarized
                                                            </Dropdown.Item>
                                                            <Dropdown.Item
                                                                onClick={() => {
                                                                    setMonthlyExportSubtype('calendar');
                                                                    setShowMonthlyPdfModal(true);
                                                                }}
                                                                disabled={loadingStates.export}
                                                            >
                                                                <IconifyIcon icon="solar:calendar-broken" className="me-2 text-danger" />
                                                                Monthly PDF - Calendar
                                                            </Dropdown.Item>
                                                        </>
                                                    )}
                                                    {uiPermissions.canExportExcel && (
                                                        <>
                                                            <Dropdown.Item
                                                                onClick={() => {
                                                                    setMonthlyExportSubtype('summarized');
                                                                    setShowMonthlyExcelModal(true);
                                                                }}
                                                                disabled={loadingStates.export}
                                                            >
                                                                <IconifyIcon icon="solar:document-text-broken" className="me-2 text-success" />
                                                                Monthly Excel - Summarized
                                                            </Dropdown.Item>
                                                            <Dropdown.Item
                                                                onClick={() => {
                                                                    setMonthlyExportSubtype('calendar');
                                                                    setShowMonthlyExcelModal(true);
                                                                }}
                                                                disabled={loadingStates.export}
                                                            >
                                                                <IconifyIcon icon="solar:calendar-broken" className="me-2 text-success" />
                                                                Monthly Excel - Calendar
                                                            </Dropdown.Item>
                                                        </>
                                                    )}

                                                    <Dropdown.Divider />
                                                    <Dropdown.Header>Custom Range Reports</Dropdown.Header>
                                                    {uiPermissions.canExport && (
                                                        <Dropdown.Item
                                                            onClick={() => {
                                                                    setCustomRangeType('company');
                                                                    setCustomRangeStartDate('');
                                                                    setCustomRangeEndDate('');
                                                                    setShowCustomRangePdfModal(true);
                                                            }}
                                                            disabled={loadingStates.export}
                                                        >
                                                            <IconifyIcon icon="solar:calendar-search-broken" className="me-2 text-danger" />
                                                            Custom Range PDF Export
                                                        </Dropdown.Item>
                                                    )}
                                                    {uiPermissions.canExportExcel && (
                                                        <Dropdown.Item
                                                            onClick={() => {
                                                                    setCustomRangeType('company');
                                                                    setCustomRangeStartDate('');
                                                                    setCustomRangeEndDate('');
                                                                    setShowCustomRangeExcelModal(true);
                                                            }}
                                                            disabled={loadingStates.export}
                                                        >
                                                            <IconifyIcon icon="solar:calendar-search-broken" className="me-2 text-success" />
                                                            Custom Range Excel Export
                                                        </Dropdown.Item>
                                                    )}
                                                </Dropdown.Menu>
                                            </Dropdown>
                                        )}
                                    </div>
                                </div>

                                {/* Filters */}
                                <Row className="g-3 align-items-end">
                                    <Col md={2}>
                                        <UniversalSearchableDropdown
                                            label={<span className="small d-block mb-1">Company <span className="text-danger">*</span></span>}
                                            options={companyOptions}
                                            value={selectedCompany}
                                            onChange={(e) => {
                                                setSelectedCompany(e.target.value);
                                                setSelectedLocation('');
                                                setSelectedDepartment('');
                                                setCurrentPage(1);
                                            }}
                                            placeholder="Select Company"
                                            valueKey="value"
                                            labelKey="label"
                                            showIcon={false}
                                            compact
                                        />
                                    </Col>
                                    <Col md={2}>
                                        <UniversalSearchableDropdown
                                            label={<span className="small d-block mb-1">Location</span>}
                                            options={locationOptions}
                                            value={selectedLocation}
                                            onChange={(e) => {
                                                setSelectedLocation(e.target.value);
                                                setSelectedDepartment('');
                                                setCurrentPage(1);
                                            }}
                                            placeholder="All Locations"
                                            valueKey="value"
                                            labelKey="label"
                                            disabled={!selectedCompany}
                                            showIcon={false}
                                            compact
                                        />
                                    </Col>
                                    <Col md={2}>
                                        <UniversalSearchableDropdown
                                            label={<span className="small d-block mb-1">Department</span>}
                                            options={departmentOptions}
                                            value={selectedDepartment}
                                            onChange={(e) => {
                                                setSelectedDepartment(e.target.value);
                                                setCurrentPage(1);
                                            }}
                                            placeholder="All Departments"
                                            valueKey="value"
                                            labelKey="label"
                                            disabled={!selectedCompany}
                                            showIcon={false}
                                            compact
                                        />
                                    </Col>
                                    <Col md={2}>
                                        <UniversalSearchableDropdown
                                            label={<span className="small d-block mb-1">Status</span>}
                                            options={statusChoices}
                                            value={selectedStatus}
                                            onChange={(e) => {
                                                setSelectedStatus(e.target.value);
                                                setCurrentPage(1);
                                            }}
                                            placeholder="All Status"
                                            valueKey="value"
                                            labelKey="label"
                                            showIcon={false}
                                            compact
                                        />
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label className="small mb-1">Date</Form.Label>
                                            <Form.Control
                                                type="date"
                                                value={selectedDate}
                                                onChange={(e) => {
                                                    setSelectedDate(e.target.value);
                                                    setCurrentPage(1);
                                                }}
                                                max={new Date().toISOString().split('T')[0]}
                                                disabled={loadingStates.attendance}
                                                style={{ height: '38px' }}
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label className="small mb-1">Search</Form.Label>
                                            <InputGroup style={{ height: '38px' }}>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Name or ID..."
                                                    value={searchInput}
                                                    onChange={(e) => setSearchInput(e.target.value)}
                                                    style={{ height: '38px' }}
                                                />
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {/* Filter Summary - SAFE */}
                                {selectedCompany && selectedCompany !== '' && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            <strong>Active Filters:</strong> Company: {(() => {
                                                try {
                                                    const company = companies.find(c => {
                                                        try {
                                                            return c && c.id !== undefined && c.id !== null && safeCompare(c.id, selectedCompany);
                                                        } catch (e) {
                                                            return false;
                                                        }
                                                    });
                                                    return company?.name || 'Unknown';
                                                } catch (e) {
                                                    return 'Unknown';
                                                }
                                            })()}
                                            {selectedLocation && selectedLocation !== '' && (() => {
                                                try {
                                                    const location = locations.find(l => {
                                                        try {
                                                            return l && l.id !== undefined && l.id !== null && safeCompare(l.id, selectedLocation);
                                                        } catch (e) {
                                                            return false;
                                                        }
                                                    });
                                                    return <span> • Location: {location?.name || 'Unknown'}</span>;
                                                } catch (e) {
                                                    return <span> • Location: Unknown</span>;
                                                }
                                            })()}
                                            {selectedDepartment && selectedDepartment !== '' && (() => {
                                                try {
                                                    const department = departments.find(d => {
                                                        try {
                                                            return d && d.id !== undefined && d.id !== null && safeCompare(d.id, selectedDepartment);
                                                        } catch (e) {
                                                            return false;
                                                        }
                                                    });
                                                    return <span> • Department: {department?.name || 'Unknown'}</span>;
                                                } catch (e) {
                                                    return <span> • Department: Unknown</span>;
                                                }
                                            })()}
                                            {selectedStatus && selectedStatus !== '' && <span> • Status: {(() => {
                                                try {
                                                    const status = statusChoices.find(s => s && s.value === selectedStatus);
                                                    return status?.label || selectedStatus;
                                                } catch (e) {
                                                    return selectedStatus;
                                                }
                                            })()}</span>}
                                            {searchTerm && searchTerm.trim() !== '' && <span> • Search: &quot;{searchTerm}&quot;</span>}
                                            <span> • Showing {filteredAndSearchedRecords?.length || 0} record{(filteredAndSearchedRecords?.length || 0) !== 1 ? 's' : ''}</span>
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {!selectedCompany ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:buildings-broken" className="fs-48 text-primary mb-3" />
                                        <h5 className="text-primary">Select Company to Begin</h5>
                                        <p className="text-muted mb-3">
                                            Please select a company from the filter above to view attendance records.
                                        </p>
                                    </div>
                                ) : loadingStates.attendance ? (
                                    <div className="text-center py-5">
                                        <Spinner animation="border" variant="primary" />
                                        <p className="mt-2">Loading attendance records...</p>
                                        <small className="text-muted">This may take a moment for large datasets</small>
                                    </div>
                                ) : !filteredAndSearchedRecords.length ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:document-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Attendance Records Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredAndSearchedRecords.length === 0 && rawAttendanceRecords.length > 0
                                                ? "Try adjusting your search criteria"
                                                : "No records found for the selected date and filters"
                                            }
                                        </p>
                                        {selectedCompany && selectedDate && uiPermissions.canSync && (
                                            <Button
                                                variant="primary"
                                                onClick={handleSyncClick}
                                            >
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Sync from BioTime
                                            </Button>
                                        )}
                                    </div>
                                ) : (
                                    <div>
                                        <style dangerouslySetInnerHTML={{ __html: attendanceTableStyles }} />
                                        <div
                                            ref={tableContainerRef}
                                            className="attendance-table-container position-relative"
                                            onScroll={handleScroll}
                                        >
                                            <Table className="attendance-table align-middle table-hover">
                                                <thead>
                                                    <tr>
                                                        <th style={{ width: '50px' }}>#</th>
                                                        <th style={{ width: '160px' }}>Employee</th>
                                                        <th style={{ width: '200px' }}>Department, Designation & Location</th>
                                                        <th style={{ width: '130px' }}>Check In</th>
                                                        <th style={{ width: '130px' }}>Check Out</th>
                                                        <th style={{ width: '100px' }}>Work Hours</th>
                                                        <th style={{ width: '110px' }}>Overtime Hours</th>
                                                        <th style={{ width: '90px' }}>Status</th>
                                                        <th style={{ width: '120px' }}>Notes</th>
                                                        <th style={{ width: '120px' }}>Remarks</th>
                                                        <th style={{ width: '60px' }}>Actions</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {filteredAndSearchedRecords.map((record, idx) => (
                                                        <tr key={record.id || idx}>
                                                            <td>{((currentPage - 1) * pageSize) + idx + 1}</td>
                                                            <td>
                                                                <div className="d-flex align-items-center">
                                                                    <div className="avatar-sm bg-light rounded-circle d-flex align-items-center justify-content-center me-2">
                                                                        <IconifyIcon icon="solar:user-broken" className="text-muted" />
                                                                    </div>
                                                                    <div>
                                                                        <span className="fw-medium">{record.employee_name}</span>
                                                                        <br />
                                                                        <small className="text-muted">ID: {record.employee}</small>
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div>
                                                                    <div className="fw-medium text-primary">
                                                                        {record.employee_department}
                                                                    </div>
                                                                    <small className="text-muted">
                                                                        {record.employee_designation}
                                                                    </small>
                                                                    <br />
                                                                    <small className="text-muted">
                                                                        {record.employee_location}
                                                                    </small>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div className='d-flex flex-column'>
                                                                    <span className="fw-medium">{formatTime(record.check_in_time)}</span>
                                                                    <span className="fw-small">Location: {record.check_in_location}</span>
                                                                    <span className="fw-small">Method: {record.check_in_method}</span>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div className='d-flex flex-column'>
                                                                    <span className="fw-medium">{formatTime(record.check_out_time)}</span>
                                                                    <span className="fw-small">Location: {record.check_out_location}</span>
                                                                    <span className="fw-small">Method: {record.check_out_method}</span>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <Badge bg="info" className="fs-12">
                                                                    {formatTimeHours(record.workhours || 0)}

                                                                    {/* {record.workhours ? `${parseFloat(record.workhours).toFixed(1)}h` : '--'} */}
                                                                </Badge>
                                                            </td>
                                                            <td>
                                                                <Badge bg="warning" className="fs-12">
                                                                    {formatTimeHours(record.overtime_hours || 0)}

                                                                    {/* {record.overtime_hours ? `${parseFloat(record.overtime_hours).toFixed(1)}h` : '--'} */}
                                                                </Badge>
                                                            </td>
                                                            <td>
                                                                <Badge bg={getStatusColor(record.status)} className="fs-12">
                                                                    {record.status || 'No Status'}
                                                                </Badge>
                                                                {record.is_locked && (
                                                                    <IconifyIcon
                                                                        icon="solar:lock-broken"
                                                                        className="text-warning ms-1"
                                                                        title="Record is locked"
                                                                    />
                                                                )}
                                                            </td>
                                                            <td>
                                                                <div>
                                                                    {record.display_notes ? (
                                                                        <div>
                                                                            <small className="text-muted">
                                                                                {record.display_notes.length > 10
                                                                                    ? `${record.display_notes.substring(0, 10)}...`
                                                                                    : record.display_notes
                                                                                }
                                                                            </small>
                                                                            {record.display_notes.length > 10 && (
                                                                                <Button
                                                                                    variant="link"
                                                                                    size="sm"
                                                                                    className="p-0 ms-1 text-decoration-none"
                                                                                    onClick={() => handleNotesView(record.display_notes)}
                                                                                >
                                                                                    <small>View More</small>
                                                                                </Button>
                                                                            )}
                                                                        </div>
                                                                    ) : (
                                                                        <small className="text-muted">No notes</small>
                                                                    )}
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div>
                                                                    {record.manually_attendance_notes ? (
                                                                        <div>
                                                                            <small className="text-muted">
                                                                                {record.manually_attendance_notes.length > 10
                                                                                    ? `${record.manually_attendance_notes.substring(0, 10)}...`
                                                                                    : record.manually_attendance_notes
                                                                                }
                                                                            </small>
                                                                            {record.manually_attendance_notes.length > 10 && (
                                                                                <Button
                                                                                    variant="link"
                                                                                    size="sm"
                                                                                    className="p-0 ms-1 text-decoration-none"
                                                                                    onClick={() => handleNotesView(record.manually_attendance_notes)}
                                                                                >
                                                                                    <small>View More</small>
                                                                                </Button>
                                                                            )}
                                                                        </div>
                                                                    ) : (
                                                                        <small className="text-muted">No remarks</small>
                                                                    )}
                                                                </div>
                                                            </td>
                                                            <td>
                                                                {/* ✅ PERMISSIONS: Protected Employee Report Button */}
                                                                {uiPermissions.canReport && (
                                                                    <OverlayTrigger
                                                                        placement="top"
                                                                        overlay={<Tooltip>Employee Reports</Tooltip>}
                                                                    >
                                                                        <Button
                                                                            variant="soft-info"
                                                                            size="sm"
                                                                            onClick={() => handleEmployeeAction(record.employee)}
                                                                            disabled={loadingStates.report}
                                                                        >
                                                                            <IconifyIcon icon="solar:document-text-broken" className="fs-16" />
                                                                        </Button>
                                                                    </OverlayTrigger>
                                                                )}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </Table>
                                        </div>
                                    </div>
                                )}
                            </CardBody>

                            {filteredAndSearchedRecords.length > 0 && (
                                <CardFooter>
                                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
                                        <div className="text-muted small">
                                            Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, totalRecords)} of {totalRecords} records
                                        </div>
                                        <PaginationBar
                                            info={{
                                                currentPage: currentPage,
                                                totalPage: totalPages,
                                                previousPage: currentPage > 1 ? currentPage - 1 : null,
                                                nextPage: currentPage < totalPages ? currentPage + 1 : null
                                            }}
                                            onPage={(page) => setCurrentPage(page)}
                                            pageSize={pageSize}
                                            onPageSizeChange={(size) => {
                                                setPageSize(size);
                                                setCurrentPage(1);
                                            }}
                                        />
                                    </div>
                                </CardFooter>
                            )}
                        </Card>
                    </Col>
                </Row>

                {/* UPDATED: Company Report Modal with Filter Information */}
                <Modal show={showCompanyReportModal} onHide={() => setShowCompanyReportModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:building-broken" className="me-2" />
                            Company Attendance Report
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '80vh', overflowY: 'auto' }}>
                        {loadingStates.report ? (
                            <div className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading company report...</p>
                            </div>
                        ) : companyReportData ? (
                            <div>
                                {/* UPDATED: Company Info with Filter Context */}
                                <div className="mb-4">
                                    <div className="row">
                                        <div className="col-md-6">
                                            <h5>{companyReportData.company_info.name}</h5>
                                            <p className="text-muted mb-1">Location: {companyReportData.company_info.location}</p>
                                            <p className="text-muted mb-1">Department: {companyReportData.company_info.department}</p>
                                            <p className="text-muted">Date: {new Date(companyReportData.company_info.report_date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                                        </div>
                                        <div className="col-md-6">
                                            <div className="bg-light rounded p-3">
                                                <h6>Report Filters Applied</h6>
                                                {companyReportData.company_info.filters_applied && (
                                                    <>
                                                        <p className="mb-1">Company: {companyReportData.company_info.filters_applied.company}</p>
                                                        <p className="mb-1">Location: {companyReportData.company_info.filters_applied.location}</p>
                                                        <p className="mb-1">Department: {companyReportData.company_info.filters_applied.department}</p>
                                                        {companyReportData.company_info.filters_applied.status !== 'All Status' && (
                                                            <p className="mb-1">Status: {companyReportData.company_info.filters_applied.status}</p>
                                                        )}
                                                        {companyReportData.company_info.filters_applied.search !== 'No Search' && (
                                                            <p className="mb-1">Search: {companyReportData.company_info.filters_applied.search}</p>
                                                        )}
                                                    </>
                                                )}
                                                <hr className="my-2" />
                                                <p className="mb-1">Total Employees: {companyReportData.summary.total_employees}</p>
                                                <p className="mb-1">Attendance Rate: {companyReportData.summary.attendance_percentage}%</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Summary Stats Cards */}
                                <div className="row mb-4">
                                    <div className="col-md-2">
                                        <div className="text-center p-3 bg-success bg-opacity-10 rounded">
                                            <h4 className="text-success mb-1">{companyReportData.summary.present_count}</h4>
                                            <small className="text-muted">Present</small>
                                        </div>
                                    </div>
                                    <div className="col-md-2">
                                        <div className="text-center p-3 bg-warning bg-opacity-10 rounded">
                                            <h4 className="text-warning mb-1">{companyReportData.summary.late_count}</h4>
                                            <small className="text-muted">Late</small>
                                        </div>
                                    </div>
                                    <div className="col-md-2">
                                        <div className="text-center p-3 bg-danger bg-opacity-10 rounded">
                                            <h4 className="text-danger mb-1">{companyReportData.summary.absent_count}</h4>
                                            <small className="text-muted">Absent</small>
                                        </div>
                                    </div>
                                    <div className="col-md-2">
                                        <div className="text-center p-3 bg-info bg-opacity-10 rounded">
                                            <h4 className="text-info mb-1">{companyReportData.summary.half_day_count}</h4>
                                            <small className="text-muted">Half Day</small>
                                        </div>
                                    </div>
                                    <div className="col-md-2">
                                        <div className="text-center p-3 bg-secondary bg-opacity-10 rounded">
                                            <h4 className="text-secondary mb-1">{companyReportData.summary.on_leave_count}</h4>
                                            <small className="text-muted">On Leave</small>
                                        </div>
                                    </div>
                                    <div className="col-md-2">
                                        <div className="text-center p-3 bg-primary bg-opacity-10 rounded">
                                            <h4 className="text-primary mb-1">{companyReportData.hourly_summary.total_overtime}h</h4>
                                            <small className="text-muted">Overtime</small>
                                        </div>
                                    </div>
                                </div>

                                {/* Enhanced Charts Section */}
                                <div className="row mb-4">
                                    <div className="col-md-6">
                                        <Card>
                                            <CardHeader>
                                                <h6 className="mb-0">Attendance Distribution</h6>
                                            </CardHeader>
                                            <CardBody>
                                                <SafeChart
                                                    chartConfig={getAttendanceDistributionChart(companyReportData)}
                                                    type="doughnut"
                                                    height={350}
                                                />
                                            </CardBody>
                                        </Card>
                                    </div>
                                    <div className="col-md-6">
                                        <Card>
                                            <CardHeader>
                                                <h6 className="mb-0">Productivity Metrics</h6>
                                            </CardHeader>
                                            <CardBody>
                                                <SafeChart
                                                    chartConfig={getProductivityChart(companyReportData)}
                                                    type="polarArea"
                                                    height={350}
                                                />
                                            </CardBody>
                                        </Card>
                                    </div>
                                </div>

                                {/* Work Hours Summary */}
                                <div className="row">
                                    <div className="col-12">
                                        <Card>
                                            <CardHeader>
                                                <h6 className="mb-0">Work Hours Summary</h6>
                                            </CardHeader>
                                            <CardBody>
                                                <div className="row text-center">
                                                    <div className="col-md-3">
                                                        <div className="p-3">
                                                            <h4 className="text-primary">{companyReportData.hourly_summary.total_hours}h</h4>
                                                            <p className="text-muted mb-0">Total Hours Worked</p>
                                                        </div>
                                                    </div>
                                                    <div className="col-md-3">
                                                        <div className="p-3">
                                                            <h4 className="text-success">{companyReportData.hourly_summary.average_hours}h</h4>
                                                            <p className="text-muted mb-0">Average Hours/Employee</p>
                                                        </div>
                                                    </div>
                                                    <div className="col-md-3">
                                                        <div className="p-3">
                                                            <h4 className="text-warning">{companyReportData.hourly_summary.total_overtime}h</h4>
                                                            <p className="text-muted mb-0">Total Overtime</p>
                                                        </div>
                                                    </div>
                                                    <div className="col-md-3">
                                                        <div className="p-3">
                                                            <h4 className="text-info">{companyReportData.summary.attendance_percentage}%</h4>
                                                            <p className="text-muted mb-0">Attendance Rate</p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </CardBody>
                                        </Card>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="text-center py-5">
                                <IconifyIcon icon="solar:document-broken" className="fs-48 text-muted mb-3" />
                                <h5 className="text-muted">No Report Data</h5>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => {
                            setShowCompanyReportModal(false);
                            setCompanyReportData(null);
                        }}>
                            Close
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* ✅ PERMISSIONS: Protected Report Selection Modal */}
                <Modal show={showReportSelectionModal} onHide={() => setShowReportSelectionModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:chart-2-broken" className="me-2" />
                            Select Report Type
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="text-center mb-4">
                            <IconifyIcon icon="solar:user-check-broken" className="fs-48 text-primary mb-3" />
                            <h5>Employee: {(() => {
                                const employee = employeeData.find(emp => emp.employee_id === selectedEmployeeForReport);
                                return employee?.employee_full_name || selectedEmployeeForReport || 'Unknown';
                            })()}</h5>
                            <p className="text-muted">Choose the type of attendance report you want to view</p>
                        </div>

                        <div className="row g-3">
                            <div className="col-md-3">
                                <Card
                                    className="h-100 cursor-pointer border-2 hover-card"
                                    onClick={() => handleReportTypeSelection('daily')}
                                    style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                                    onMouseEnter={(e) => e.currentTarget.classList.add('border-primary')}
                                    onMouseLeave={(e) => e.currentTarget.classList.remove('border-primary')}
                                >
                                    <CardBody className="text-center p-3">
                                        <IconifyIcon icon="solar:calendar-broken" className="fs-40 text-primary mb-3" />
                                        <h6 className="mb-2">Daily Report</h6>
                                        <p className="text-muted small mb-0">
                                            View attendance details for {new Date(selectedDate).toLocaleDateString('en-US', {
                                                weekday: 'long',
                                                month: 'short',
                                                day: 'numeric',
                                                year: 'numeric'
                                            })}
                                        </p>
                                    </CardBody>
                                </Card>
                            </div>

                            <div className="col-md-3">
                                <Card
                                    className="h-100 cursor-pointer border-2 hover-card"
                                    onClick={() => handleReportTypeSelection('weekly')}
                                    style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                                    onMouseEnter={(e) => e.currentTarget.classList.add('border-success')}
                                    onMouseLeave={(e) => e.currentTarget.classList.remove('border-success')}
                                >
                                    <CardBody className="text-center p-3">
                                        <IconifyIcon icon="solar:calendar-linear" className="fs-40 text-success mb-3" />
                                        <h6 className="mb-2">Weekly Report</h6>
                                        <p className="text-muted small mb-0">
                                            View weekly attendance summary for the week containing {new Date(selectedDate).toLocaleDateString('en-US', {
                                                month: 'short',
                                                day: 'numeric'
                                            })}
                                        </p>
                                    </CardBody>
                                </Card>
                            </div>

                            <div className="col-md-3">
                                <Card
                                    className="h-100 cursor-pointer border-2 hover-card"
                                    onClick={() => handleReportTypeSelection('monthly')}
                                    style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                                    onMouseEnter={(e) => e.currentTarget.classList.add('border-warning')}
                                    onMouseLeave={(e) => e.currentTarget.classList.remove('border-warning')}
                                >
                                    <CardBody className="text-center p-3">
                                        <IconifyIcon icon="solar:document-text-broken" className="fs-40 text-warning mb-3" />
                                        <h6 className="mb-2">Monthly Report</h6>
                                        <p className="text-muted small mb-0">
                                            View comprehensive monthly report for {new Date(selectedDate).toLocaleDateString('en-US', {
                                                month: 'long',
                                                year: 'numeric'
                                            })}
                                        </p>
                                    </CardBody>
                                </Card>
                            </div>

                            <div className="col-md-3">
                                <Card
                                    className="h-100 cursor-pointer border-2 hover-card"
                                    onClick={() => handleReportTypeSelection('custom_range')}
                                    style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                                    onMouseEnter={(e) => e.currentTarget.classList.add('border-info')}
                                    onMouseLeave={(e) => e.currentTarget.classList.remove('border-info')}
                                >
                                    <CardBody className="text-center p-3">
                                        <IconifyIcon icon="solar:calendar-search-broken" className="fs-40 text-info mb-3" />
                                        <h6 className="mb-2">Custom Range</h6>
                                        <p className="text-muted small mb-0">
                                            Export attendance data for a custom date range with PDF/Excel options
                                        </p>
                                    </CardBody>
                                </Card>
                            </div>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowReportSelectionModal(false)}>
                            Cancel
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Employee Report Modal */}
                <Modal show={showEmployeeReportModal} onHide={() => setShowEmployeeReportModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon={
                                reportData?.report_type === 'daily' ? 'solar:calendar-broken' :
                                    reportData?.report_type === 'weekly' ? 'solar:calendar-linear' :
                                        'solar:document-text-broken'
                            } className="me-2" />
                            Employee {reportData?.report_type === 'daily' ? 'Daily' : reportData?.report_type === 'weekly' ? 'Weekly' : reportData?.report_type === 'monthly' ? 'Monthly' : ''} Report
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '80vh', overflowY: 'auto' }}>
                        {loadingStates.report ? (
                            <div className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading employee {reportData?.report_type || 'attendance'} report...</p>
                                <small className="text-muted">Fetching real-time data from API...</small>
                            </div>
                        ) : reportData ? (
                            <div>
                                {/* Employee Info - Universal */}
                                <div className="mb-4">
                                    <div className="row">
                                        <div className="col-md-6">
                                            <h5>{reportData.employee_info.full_name}</h5>
                                            <p className="text-muted mb-1">ID: {reportData.employee_info.employee_id}</p>
                                            <p className="text-muted mb-1">Department: {reportData.employee_info.department}</p>
                                            <p className="text-muted">Company: {reportData.employee_info.company}</p>
                                        </div>
                                        <div className="col-md-6">
                                            <div className="bg-light rounded p-3">
                                                <h6>Report Details</h6>
                                                {reportData.report_type === 'daily' && reportData.report_date && (
                                                    <>
                                                        <p className="mb-1">Date: {new Date(reportData.report_date.date).toLocaleDateString('en-US', {
                                                            weekday: 'long',
                                                            year: 'numeric',
                                                            month: 'long',
                                                            day: 'numeric'
                                                        })}</p>
                                                        <p className="mb-1">Day: {reportData.report_date.weekday}</p>
                                                        <p className="mb-0">Status:
                                                            <Badge bg={getStatusColor(reportData.attendance_data?.status)} className="ms-2">
                                                                {reportData.attendance_data?.status || 'No Record'}
                                                            </Badge>
                                                        </p>
                                                    </>
                                                )}
                                                {reportData.report_type === 'weekly' && reportData.report_period && (
                                                    <>
                                                        <p className="mb-1">Week: {reportData.report_period.week_start} to {reportData.report_period.week_end}</p>
                                                        <p className="mb-1">Working Days: {reportData.report_period.working_days}</p>
                                                        <p className="mb-0">Attendance: {reportData.summary?.attendance_percentage || '0%'}</p>
                                                    </>
                                                )}
                                                {reportData.report_type === 'monthly' && reportData.report_period && (
                                                    <>
                                                        <p className="mb-1">Period: {reportData.report_period.start_date} to {reportData.report_period.end_date}</p>
                                                        <p className="mb-1">Working Days: {reportData.report_period.working_days}</p>
                                                        <p className="mb-0">Attendance: {reportData.summary?.attendance_percentage || '0%'}</p>
                                                    </>
                                                )}
                                                {reportData.strict_attendance_mode && (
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
                                {reportData.report_type === 'daily' && reportData.attendance_data && (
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
                                                                <div className="fw-medium">{reportData.attendance_data.clock_in}</div>
                                                                <small className="text-muted">
                                                                    Location: {reportData.attendance_data.check_in_location}
                                                                </small>
                                                            </div>
                                                        </div>
                                                        <div className="col-md-4">
                                                            <div className="mb-3">
                                                                <label className="form-label text-muted small">Check Out</label>
                                                                <div className="fw-medium">{reportData.attendance_data.clock_out}</div>
                                                                <small className="text-muted">
                                                                    Location: {reportData.attendance_data.check_out_location}
                                                                </small>
                                                            </div>
                                                        </div>
                                                        <div className="col-md-4">
                                                            <div className="mb-3">
                                                                <label className="form-label text-muted small">Work Summary</label>
                                                                <div className="fw-medium">{reportData.attendance_data.total_worked_hours}h</div>
                                                                <small className="text-muted">
                                                                    Regular: {reportData.attendance_data.regular_hours}h<br />
                                                                    Overtime: {reportData.attendance_data.overtime_hours}h
                                                                </small>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Notes for Daily Report */}
                                                    {reportData.attendance_data.notes && reportData.attendance_data.notes !== 'No notes available' && (
                                                        <div className="mt-3">
                                                            <h6>Notes</h6>
                                                            <div className="bg-light rounded p-3">
                                                                <pre className="mb-0" style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: '14px' }}>
                                                                    {reportData.attendance_data.notes}
                                                                </pre>
                                                            </div>
                                                        </div>
                                                    )}

                                                    {/* Punch Details for Daily Report */}
                                                    {reportData.punch_details && reportData.punch_details.all_punch_times && reportData.punch_details.all_punch_times.length > 0 && (
                                                        <div className="mt-4">
                                                            <h6>All Punch Times</h6>
                                                            <div className="table-responsive">
                                                                <Table size="sm" striped>
                                                                    <thead>
                                                                        <tr>
                                                                            <th>#</th>
                                                                            <th>Time</th>
                                                                            <th>Location</th>
                                                                            <th>Terminal</th>
                                                                        </tr>
                                                                    </thead>
                                                                    <tbody>
                                                                        {reportData.punch_details.all_punch_times.map((punch, idx) => (
                                                                            <tr key={idx}>
                                                                                <td>{idx + 1}</td>
                                                                                <td>{punch.time}</td>
                                                                                <td>{punch.location}</td>
                                                                                <td>{punch.terminal}</td>
                                                                            </tr>
                                                                        ))}
                                                                    </tbody>
                                                                </Table>
                                                            </div>
                                                        </div>
                                                    )}
                                                </CardBody>
                                            </Card>
                                        </div>
                                    </div>
                                )}

                                {/* Summary Stats for Weekly/Monthly */}
                                {(reportData.report_type === 'weekly' || reportData.report_type === 'monthly') && reportData.summary && (
                                    <div className="row mb-4">
                                        <div className="col-md-2">
                                            <div className="text-center p-3 bg-success bg-opacity-10 rounded">
                                                <h4 className="text-success mb-1">{reportData.summary.present_days || 0}</h4>
                                                <small className="text-muted">Present Days</small>
                                            </div>
                                        </div>
                                        <div className="col-md-2">
                                            <div className="text-center p-3 bg-warning bg-opacity-10 rounded">
                                                <h4 className="text-warning mb-1">{reportData.summary.late_days || 0}</h4>
                                                <small className="text-muted">Late Days</small>
                                            </div>
                                        </div>
                                        <div className="col-md-2">
                                            <div className="text-center p-3 bg-danger bg-opacity-10 rounded">
                                                <h4 className="text-danger mb-1">{reportData.summary.absent_days || 0}</h4>
                                                <small className="text-muted">Absent Days</small>
                                            </div>
                                        </div>
                                        <div className="col-md-2">
                                            <div className="text-center p-3 bg-info bg-opacity-10 rounded">
                                                <h4 className="text-info mb-1">{reportData.summary.half_days || 0}</h4>
                                                <small className="text-muted">Half Days</small>
                                            </div>
                                        </div>
                                        <div className="col-md-2">
                                            <div className="text-center p-3 bg-secondary bg-opacity-10 rounded">
                                                <h4 className="text-secondary mb-1">{reportData.summary.on_leave_days || 0}</h4>
                                                <small className="text-muted">On Leave</small>
                                            </div>
                                        </div>
                                        <div className="col-md-2">
                                            <div className="text-center p-3 bg-primary bg-opacity-10 rounded">
                                                <h4 className="text-primary mb-1">{reportData.time_summary?.total_worked_hours || '0.0'}h</h4>
                                                <small className="text-muted">Total Hours</small>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Charts for Weekly/Monthly Reports */}
                                {(reportData.report_type === 'weekly' || reportData.report_type === 'monthly') && reportData.summary && (
                                    <div className="row mb-4">
                                        <div className="col-md-12">
                                            <Card>
                                                <CardHeader>
                                                    <h6 className="mb-0">{reportData.report_type === 'weekly' ? 'Weekly' : 'Monthly'} Attendance Overview</h6>
                                                </CardHeader>
                                                <CardBody>
                                                    <SafeChart
                                                        chartConfig={getEmployeeAttendanceChart(reportData)}
                                                        type="bar"
                                                        height={350}
                                                    />
                                                </CardBody>
                                            </Card>
                                        </div>
                                    </div>
                                )}

                                {/* Time Summary Cards for Weekly/Monthly */}
                                {(reportData.report_type === 'weekly' || reportData.report_type === 'monthly') && reportData.time_summary && (
                                    <div className="row mb-4">
                                        <div className="col-md-4">
                                            <Card className="bg-primary bg-opacity-10 border-primary">
                                                <CardBody className="text-center">
                                                    <h4 className="text-primary">{reportData.time_summary.total_worked_hours}h</h4>
                                                    <p className="mb-0">Total Work Hours</p>
                                                </CardBody>
                                            </Card>
                                        </div>
                                        <div className="col-md-4">
                                            <Card className="bg-success bg-opacity-10 border-success">
                                                <CardBody className="text-center">
                                                    <h4 className="text-success">{reportData.time_summary.average_daily_hours}h</h4>
                                                    <p className="mb-0">Average Daily Hours</p>
                                                </CardBody>
                                            </Card>
                                        </div>
                                        <div className="col-md-4">
                                            <Card className="bg-warning bg-opacity-10 border-warning">
                                                <CardBody className="text-center">
                                                    <h4 className="text-warning">{reportData.time_summary.total_overtime_hours}h</h4>
                                                    <p className="mb-0">Overtime Hours</p>
                                                </CardBody>
                                            </Card>
                                        </div>
                                    </div>
                                )}

                                {/* Holiday Details for Weekly/Monthly */}
                                {(reportData.report_type === 'weekly' || reportData.report_type === 'monthly') && reportData.holiday_details && reportData.holiday_details.holiday_list && reportData.holiday_details.holiday_list.length > 0 && (
                                    <div className="row mb-4">
                                        <div className="col-12">
                                            <Card>
                                                <CardHeader>
                                                    <h6 className="mb-0">Holidays ({reportData.holiday_details.total_holidays})</h6>
                                                </CardHeader>
                                                <CardBody>
                                                    <div className="row">
                                                        {reportData.holiday_details.holiday_list.map((holiday, idx) => (
                                                            <div key={idx} className="col-md-6 mb-2">
                                                                <div className="d-flex align-items-center">
                                                                    <div className="avatar-sm bg-warning bg-opacity-20 rounded me-3 d-flex align-items-center justify-content-center">
                                                                        <IconifyIcon icon="solar:calendar-broken" className="text-warning" />
                                                                    </div>
                                                                    <div>
                                                                        <div className="fw-medium">{holiday.name}</div>
                                                                        <small className="text-muted">{holiday.date} ({holiday.type})</small>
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
                                {(reportData.report_type === 'weekly' || reportData.report_type === 'monthly') && (
                                    <div className="table-responsive">
                                        <h6>{reportData.report_type === 'weekly' ? 'Daily' : 'Monthly'} Attendance Details</h6>
                                        <Table size="sm" striped>
                                            <thead>
                                                <tr>
                                                    <th>Date</th>
                                                    <th>Day</th>
                                                    <th>Check In</th>
                                                    <th>Check Out</th>
                                                    <th>Hours</th>
                                                    <th>Status</th>
                                                    <th>Notes</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {/* Use different field names based on report type */}
                                                {(reportData.report_type === 'weekly' ? reportData.daily_attendance : reportData.detailed_attendance)?.map((record, idx) => (
                                                    <tr key={idx} className={record.is_non_working_day ? 'table-secondary' : ''}>
                                                        <td>{record.date}</td>
                                                        <td>{record.weekday}</td>
                                                        <td>{record.clock_in}</td>
                                                        <td>{record.clock_out}</td>
                                                        <td>{record.total_worked_hours}h</td>
                                                        <td>
                                                            <Badge bg={getStatusColor(record.status)} className="fs-11">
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
                                                            {record.notes && record.notes.length > 30 ? (
                                                                <div>
                                                                    <small className="text-muted">
                                                                        {record.notes.substring(0, 30)}...
                                                                    </small>
                                                                    <Button
                                                                        variant="link"
                                                                        size="sm"
                                                                        className="p-0 ms-1 text-decoration-none"
                                                                        onClick={() => handleNotesView(record.notes)}
                                                                    >
                                                                        <small>View More</small>
                                                                    </Button>
                                                                </div>
                                                            ) : (
                                                                <small className="text-muted">{record.notes || 'No notes'}</small>
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </Table>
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
                        <Button variant="secondary" onClick={() => {
                            setShowEmployeeReportModal(false);
                            setReportData(null);
                        }}>
                            Close
                        </Button>

                        {/* Export Buttons */}
                        {reportData && uiPermissions.canExport && (
                            <>
                                {/* PDF Export */}
                                <Button
                                    variant="outline-danger"
                                    onClick={() => {
                                        const employeeId = reportData.employee_info.employee_id;
                                        const date = reportData.report_type === 'monthly'
                                            ? selectedDate
                                            : selectedDate;
                                        exportEmployeePDF(reportData.report_type, employeeId, date);
                                    }}
                                    disabled={loadingStates.export}
                                >
                                    <IconifyIcon icon="solar:file-text-broken" className="me-1" />
                                    Export PDF
                                </Button>

                                {/* Excel Export */}
                                {uiPermissions.canExportExcel && (
                                    <Button
                                        variant="outline-success"
                                        onClick={() => {
                                            const employeeId = reportData.employee_info.employee_id;
                                            const date = reportData.report_type === 'monthly'
                                                ? selectedDate.slice(0, 7)
                                                : selectedDate;
                                            exportEmployeeExcel(reportData.report_type, employeeId, date);
                                        }}
                                        disabled={loadingStates.export}
                                    >
                                        <IconifyIcon icon="solar:file-excel-broken" className="me-1" />
                                        Export Excel
                                    </Button>
                                )}
                            </>
                        )}

                        {/* Refresh Button */}
                        {reportData && uiPermissions.canReport && (
                            <Button
                                variant="outline-primary"
                                onClick={() => {
                                    if (reportData.report_type === 'daily') {
                                        fetchEmployeeDailyReport(reportData.employee_info.employee_id, selectedDate);
                                    } else if (reportData.report_type === 'weekly') {
                                        fetchEmployeeWeeklyReport(reportData.employee_info.employee_id, selectedDate);
                                    } else {
                                        fetchEmployeeMonthlyReport(reportData.employee_info.employee_id, selectedDate.slice(0, 7));
                                    }
                                }}
                                disabled={loadingStates.report}
                            >
                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                Refresh Data
                            </Button>
                        )}
                    </Modal.Footer>
                </Modal>



                {/* ✅ PERMISSIONS: Protected Sync BioTime Modal */}
                <Modal show={showSyncModal} onHide={() => {
                    setShowSyncModal(false);
                    setSelectedSyncLocation(''); // Reset on close
                }} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:refresh-broken" className="me-2" />
                            Sync from BioTime
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div>
                            <div className="text-center mb-4">
                                <IconifyIcon icon="solar:server-broken" className="fs-48 text-primary mb-3" />
                                <h5>Sync Attendance Data</h5>
                                <p className="text-muted mb-3">
                                    This will fetch and process attendance data from BioTime for:
                                </p>
                            </div>

                            <div className="mb-3">
                                <div className="row text-start">
                                    <div className="col-6">
                                        <strong>Company:</strong>
                                    </div>
                                    <div className="col-6">
                                        {companies.find(c => c?.id?.toString() === selectedCompany)?.name || 'Unknown Company'}
                                    </div>
                                </div>
                            </div>

                            {/* Start Date */}
                            <Form.Group className="mt-3">
                                <Form.Label>
                                    Start Date <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="date"
                                    value={syncStartDate}
                                    onChange={(e) => setSyncStartDate(e.target.value)}
                                    max={syncEndDate || new Date().toISOString().split('T')[0]}
                                    required
                                />
                            </Form.Group>

                            {/* End Date */}
                            <Form.Group className="mt-3">
                                <Form.Label>
                                    End Date <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="date"
                                    value={syncEndDate}
                                    onChange={(e) => setSyncEndDate(e.target.value)}
                                    min={syncStartDate}
                                    max={new Date().toISOString().split('T')[0]}
                                    required
                                />
                            </Form.Group>


                            {/* Location Selection */}
                            <Form.Group className="mt-3 mb-3">
                                <Form.Label>
                                    Location <small className="text-muted">(Optional)</small>
                                </Form.Label>
                                <Form.Select
                                    value={selectedSyncLocation}
                                    onChange={(e) => setSelectedSyncLocation(e.target.value)}
                                >
                                    <option value="">All Locations</option>
                                    {locations
                                        .filter(location => !selectedCompany || safeCompare(location.company, selectedCompany))
                                        .map(location => (
                                            <option key={location.id} value={location.id}>
                                                {location.name}
                                            </option>
                                        ))}
                                </Form.Select>
                                <Form.Text className="text-muted">
                                    Select a specific location to sync only its employees, or leave blank to sync all locations.
                                </Form.Text>
                            </Form.Group>

                            <Alert variant="info" className="mb-0">
                                <small>
                                    <strong>Note:</strong> This process may take a few moments depending on the amount of data.
                                    {selectedSyncLocation ? ' Only employees from the selected location will be synced.' : ' All employees from the company will be synced.'}
                                    Existing records will be updated with new information from BioTime.
                                </small>
                            </Alert>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => {
                            setShowSyncModal(false);
                            setSelectedSyncLocation('');
                            setSyncStartDate('');
                            setSyncEndDate('');

                        }}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={syncFromBiotime}
                            disabled={loadingStates.sync || !syncStartDate || !syncEndDate}
                        >
                            {loadingStates.sync ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Syncing...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:download-broken" className="me-1" />
                                    Start Sync
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Dedicated Company PDF Export Modal */}
                <Modal show={showCompanyPdfModal} onHide={() => setShowCompanyPdfModal(false)} centered>
                    <Modal.Header closeButton className="border-bottom-0 pb-0">
                        <Modal.Title className="d-flex align-items-center text-danger">
                            <IconifyIcon icon="solar:file-text-broken" className="me-2 fs-24" />
                            <span>Export Company PDF Report</span>
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body className="pt-2">
                        {uiPermissions.canExport ? (
                            <div className="text-center">
                                <div className="d-inline-flex align-items-center justify-content-center bg-danger bg-opacity-10 rounded-circle p-3 mb-3">
                                    <IconifyIcon
                                        icon={exportReportType === 'daily' ? 'solar:calendar-broken' : 'solar:document-text-broken'}
                                        className="fs-36 text-danger"
                                    />
                                </div>
                                <h5 className="mb-2">Daily/Monthly PDF Report</h5>
                                <p className="text-muted small mb-4">
                                    Generate a formatted PDF attendance report for <strong>{companies.find(c => c && c.id && c.id.toString() === selectedCompany)?.name || 'Selected Company'}</strong>.
                                </p>

                                {/* Enhanced Filter Details */}
                                <div className="bg-light rounded-3 p-3 mb-3 text-start border border-light-subtle">
                                    <div className="row g-2 small">
                                        <div className="col-5 text-muted"><strong>Company:</strong></div>
                                        <div className="col-7 text-dark fw-semibold">{companies.find(c => c && c.id && c.id.toString() === selectedCompany)?.name || 'Unknown'}</div>
                                        
                                        <div className="col-5 text-muted"><strong>Report Type:</strong></div>
                                        <div className="col-7 text-dark fw-semibold">{exportReportType === 'daily' ? 'Daily Attendance' : 'Monthly Summary'}</div>
                                        
                                        <div className="col-5 text-muted"><strong>Date/Period:</strong></div>
                                        <div className="col-7 text-dark fw-semibold">
                                            {exportReportType === 'daily'
                                                ? new Date(selectedDate).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
                                                : new Date(selectedDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
                                            }
                                        </div>
                                        
                                        <div className="col-5 text-muted"><strong>Location:</strong></div>
                                        <div className="col-7 text-dark fw-semibold">{selectedLocation ? (locations.find(l => l && l.id && l.id.toString() === selectedLocation)?.name || 'Unknown') : 'All Locations'}</div>
                                        
                                        <div className="col-5 text-muted"><strong>Department:</strong></div>
                                        <div className="col-7 text-dark fw-semibold">{selectedDepartment ? (departments.find(d => d && d.id && d.id.toString() === selectedDepartment)?.name || 'Unknown') : 'All Departments'}</div>
                                        
                                        <div className="col-5 text-muted"><strong>Filtered Records:</strong></div>
                                        <div className="col-7 text-danger fw-bold">{filteredAndSearchedRecords.length} record{(filteredAndSearchedRecords.length || 0) !== 1 ? 's' : ''}</div>
                                    </div>
                                </div>

                                <Alert variant="danger" className="text-start py-2 px-3 mb-0 border-0 bg-danger bg-opacity-10 text-danger rounded-3">
                                    <div className="d-flex align-items-center">
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-2 fs-18 flex-shrink-0" />
                                        <small className="fw-medium">
                                            Ready to export {filteredAndSearchedRecords.length} records to PDF format.
                                        </small>
                                    </div>
                                </Alert>
                            </div>
                        ) : (
                            <Alert variant="warning" className="mb-0">
                                You do not have permission to perform this action.
                            </Alert>
                        )}
                    </Modal.Body>
                    <Modal.Footer className="border-top-0 pt-0">
                        <Button variant="outline-secondary" size="sm" onClick={() => setShowCompanyPdfModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="danger"
                            size="sm"
                            onClick={exportCompanyPDF}
                            disabled={!uiPermissions.canExport || loadingStates.export}
                            className="d-flex align-items-center"
                        >
                            {loadingStates.export ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    <span>Generating PDF...</span>
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:file-text-broken" className="me-1 fs-16" />
                                    <span>Export PDF</span>
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Dedicated Company Excel Export Modal */}
                <Modal show={showCompanyExcelModal} onHide={() => setShowCompanyExcelModal(false)} centered>
                    <Modal.Header closeButton className="border-bottom-0 pb-0">
                        <Modal.Title className="d-flex align-items-center text-success">
                            <IconifyIcon icon="solar:file-excel-broken" className="me-2 fs-24" />
                            <span>Export Company Excel Report</span>
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body className="pt-2">
                        {uiPermissions.canExportExcel ? (
                            <div className="text-center">
                                <div className="d-inline-flex align-items-center justify-content-center bg-success bg-opacity-10 rounded-circle p-3 mb-3">
                                    <IconifyIcon
                                        icon={exportReportType === 'daily' ? 'solar:calendar-broken' : 'solar:document-text-broken'}
                                        className="fs-36 text-success"
                                    />
                                </div>
                                <h5 className="mb-2">Daily/Monthly Excel Report</h5>
                                <p className="text-muted small mb-4">
                                    Generate a spreadsheet Excel report for <strong>{companies.find(c => c && c.id && c.id.toString() === selectedCompany)?.name || 'Selected Company'}</strong>.
                                </p>

                                {/* Enhanced Filter Details */}
                                <div className="bg-light rounded-3 p-3 mb-3 text-start border border-light-subtle">
                                    <div className="row g-2 small">
                                        <div className="col-5 text-muted"><strong>Company:</strong></div>
                                        <div className="col-7 text-dark fw-semibold">{companies.find(c => c && c.id && c.id.toString() === selectedCompany)?.name || 'Unknown'}</div>
                                        
                                        <div className="col-5 text-muted"><strong>Report Type:</strong></div>
                                        <div className="col-7 text-dark fw-semibold">{exportReportType === 'daily' ? 'Daily Attendance' : 'Monthly Summary'}</div>
                                        
                                        <div className="col-5 text-muted"><strong>Date/Period:</strong></div>
                                        <div className="col-7 text-dark fw-semibold">
                                            {exportReportType === 'daily'
                                                ? new Date(selectedDate).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
                                                : new Date(selectedDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
                                            }
                                        </div>
                                        
                                        <div className="col-5 text-muted"><strong>Location:</strong></div>
                                        <div className="col-7 text-dark fw-semibold">{selectedLocation ? (locations.find(l => l && l.id && l.id.toString() === selectedLocation)?.name || 'Unknown') : 'All Locations'}</div>
                                        
                                        <div className="col-5 text-muted"><strong>Department:</strong></div>
                                        <div className="col-7 text-dark fw-semibold">{selectedDepartment ? (departments.find(d => d && d.id && d.id.toString() === selectedDepartment)?.name || 'Unknown') : 'All Departments'}</div>
                                        
                                        <div className="col-5 text-muted"><strong>Filtered Records:</strong></div>
                                        <div className="col-7 text-success fw-bold">{filteredAndSearchedRecords.length} record{(filteredAndSearchedRecords.length || 0) !== 1 ? 's' : ''}</div>
                                    </div>
                                </div>

                                <Alert variant="success" className="text-start py-2 px-3 mb-0 border-0 bg-success bg-opacity-10 text-success rounded-3">
                                    <div className="d-flex align-items-center">
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-2 fs-18 flex-shrink-0" />
                                        <small className="fw-medium">
                                            Ready to export {filteredAndSearchedRecords.length} records to Excel format.
                                        </small>
                                    </div>
                                </Alert>
                            </div>
                        ) : (
                            <Alert variant="warning" className="mb-0">
                                You do not have permission to perform this action.
                            </Alert>
                        )}
                    </Modal.Body>
                    <Modal.Footer className="border-top-0 pt-0">
                        <Button variant="outline-secondary" size="sm" onClick={() => setShowCompanyExcelModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="success"
                            size="sm"
                            onClick={exportCompanyReport}
                            disabled={!uiPermissions.canExportExcel || loadingStates.export}
                            className="d-flex align-items-center"
                        >
                            {loadingStates.export ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    <span>Generating Excel...</span>
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:file-excel-broken" className="me-1 fs-16" />
                                    <span>Export Excel</span>
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Dedicated Monthly PDF Export Modal */}
                <Modal show={showMonthlyPdfModal} onHide={() => setShowMonthlyPdfModal(false)} centered>
                    <Modal.Header closeButton className="border-bottom-0 pb-0">
                        <Modal.Title className="d-flex align-items-center text-danger">
                            <IconifyIcon
                                icon={monthlyExportSubtype === 'summarized' ? 'solar:document-text-broken' : 'solar:calendar-broken'}
                                className="me-2 fs-24"
                            />
                            <span>Export Monthly PDF ({monthlyExportSubtype === 'summarized' ? 'Summarized' : 'Calendar'})</span>
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body className="pt-2">
                        {uiPermissions.canExport ? (
                            <div className="text-center">
                                <div className="d-inline-flex align-items-center justify-content-center bg-danger bg-opacity-10 rounded-circle p-3 mb-3">
                                    <IconifyIcon
                                        icon={monthlyExportSubtype === 'summarized' ? 'solar:document-text-broken' : 'solar:calendar-broken'}
                                        className="fs-36 text-danger"
                                    />
                                </div>
                                <h5 className="mb-2">Monthly {monthlyExportSubtype === 'summarized' ? 'Summarized' : 'Calendar'} PDF</h5>
                                <p className="text-muted small mb-4">
                                    Generate and process monthly PDF report for <strong>{companies.find(c => c && c.id && c.id.toString() === selectedCompany)?.name || 'Selected Company'}</strong>.
                                </p>

                                <div className="bg-light rounded-3 p-3 mb-3 text-start border border-light-subtle">
                                    <div className="row g-2 small">
                                        <div className="col-5 text-muted"><strong>Company:</strong></div>
                                        <div className="col-7 text-dark fw-semibold">{companies.find(c => c && c.id && c.id.toString() === selectedCompany)?.name || 'Unknown'}</div>
                                        
                                        <div className="col-5 text-muted"><strong>Month:</strong></div>
                                        <div className="col-7 text-dark fw-semibold">{new Date(selectedDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</div>
                                        
                                        <div className="col-5 text-muted"><strong>Report Type:</strong></div>
                                        <div className="col-7 text-dark fw-semibold">Monthly {monthlyExportSubtype === 'summarized' ? 'Summarized' : 'Calendar'} Layout</div>
                                        
                                        <div className="col-5 text-muted"><strong>Filters Applied:</strong></div>
                                        <div className="col-7 text-danger fw-bold">{filteredAndSearchedRecords.length} records</div>
                                    </div>
                                </div>

                                <Alert variant="danger" className="text-start py-2 px-3 mb-0 border-0 bg-danger bg-opacity-10 text-danger rounded-3">
                                    <div className="d-flex align-items-center">
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-2 fs-18 flex-shrink-0" />
                                        <small className="fw-medium">
                                            This PDF report will be prepared and downloaded on completion.
                                        </small>
                                    </div>
                                </Alert>
                            </div>
                        ) : (
                            <Alert variant="warning" className="mb-0">
                                You do not have permission to perform this action.
                            </Alert>
                        )}
                    </Modal.Body>
                    <Modal.Footer className="border-top-0 pt-0">
                        <Button variant="outline-secondary" size="sm" onClick={() => setShowMonthlyPdfModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="danger"
                            size="sm"
                            onClick={() => exportCompanyMonthlySubtype('pdf')}
                            disabled={!uiPermissions.canExport || loadingStates.export}
                            className="d-flex align-items-center"
                        >
                            {loadingStates.export ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    <span>Generating...</span>
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:file-text-broken" className="me-1 fs-16" />
                                    <span>Generate PDF</span>
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Dedicated Monthly Excel Export Modal */}
                <Modal show={showMonthlyExcelModal} onHide={() => setShowMonthlyExcelModal(false)} centered>
                    <Modal.Header closeButton className="border-bottom-0 pb-0">
                        <Modal.Title className="d-flex align-items-center text-success">
                            <IconifyIcon
                                icon={monthlyExportSubtype === 'summarized' ? 'solar:document-text-broken' : 'solar:calendar-broken'}
                                className="me-2 fs-24"
                            />
                            <span>Export Monthly Excel ({monthlyExportSubtype === 'summarized' ? 'Summarized' : 'Calendar'})</span>
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body className="pt-2">
                        {uiPermissions.canExportExcel ? (
                            <div className="text-center">
                                <div className="d-inline-flex align-items-center justify-content-center bg-success bg-opacity-10 rounded-circle p-3 mb-3">
                                    <IconifyIcon
                                        icon={monthlyExportSubtype === 'summarized' ? 'solar:document-text-broken' : 'solar:calendar-broken'}
                                        className="fs-36 text-success"
                                    />
                                </div>
                                <h5 className="mb-2">Monthly {monthlyExportSubtype === 'summarized' ? 'Summarized' : 'Calendar'} Excel</h5>
                                <p className="text-muted small mb-4">
                                    Generate and process monthly Excel report for <strong>{companies.find(c => c && c.id && c.id.toString() === selectedCompany)?.name || 'Selected Company'}</strong>.
                                </p>

                                <div className="bg-light rounded-3 p-3 mb-3 text-start border border-light-subtle">
                                    <div className="row g-2 small">
                                        <div className="col-5 text-muted"><strong>Company:</strong></div>
                                        <div className="col-7 text-dark fw-semibold">{companies.find(c => c && c.id && c.id.toString() === selectedCompany)?.name || 'Unknown'}</div>
                                        
                                        <div className="col-5 text-muted"><strong>Month:</strong></div>
                                        <div className="col-7 text-dark fw-semibold">{new Date(selectedDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</div>
                                        
                                        <div className="col-5 text-muted"><strong>Report Type:</strong></div>
                                        <div className="col-7 text-dark fw-semibold">Monthly {monthlyExportSubtype === 'summarized' ? 'Summarized' : 'Calendar'} Layout</div>
                                        
                                        <div className="col-5 text-muted"><strong>Filters Applied:</strong></div>
                                        <div className="col-7 text-success fw-bold">{filteredAndSearchedRecords.length} records</div>
                                    </div>
                                </div>

                                <Alert variant="success" className="text-start py-2 px-3 mb-0 border-0 bg-success bg-opacity-10 text-success rounded-3">
                                    <div className="d-flex align-items-center">
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-2 fs-18 flex-shrink-0" />
                                        <small className="fw-medium">
                                            This spreadsheet will be prepared in the background and downloaded.
                                        </small>
                                    </div>
                                </Alert>
                            </div>
                        ) : (
                            <Alert variant="warning" className="mb-0">
                                You do not have permission to perform this action.
                            </Alert>
                        )}
                    </Modal.Body>
                    <Modal.Footer className="border-top-0 pt-0">
                        <Button variant="outline-secondary" size="sm" onClick={() => setShowMonthlyExcelModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="success"
                            size="sm"
                            onClick={() => exportCompanyMonthlySubtype('excel')}
                            disabled={!uiPermissions.canExportExcel || loadingStates.export}
                            className="d-flex align-items-center"
                        >
                            {loadingStates.export ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    <span>Generating...</span>
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:file-excel-broken" className="me-1 fs-16" />
                                    <span>Generate Excel</span>
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Dedicated Custom Range PDF Export Modal */}
                <Modal show={showCustomRangePdfModal} onHide={() => setShowCustomRangePdfModal(false)} centered>
                    <Modal.Header closeButton className="border-bottom-0 pb-0">
                        <Modal.Title className="d-flex align-items-center text-danger">
                            <IconifyIcon icon="solar:calendar-search-broken" className="me-2 fs-24" />
                            <span>Custom Range PDF Export</span>
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body className="pt-2">
                        {uiPermissions.canExport ? (
                            <div>
                                <div className="text-center mb-3">
                                    <div className="d-inline-flex align-items-center justify-content-center bg-danger bg-opacity-10 rounded-circle p-3 mb-2">
                                        <IconifyIcon icon="solar:calendar-broken" className="fs-36 text-danger" />
                                    </div>
                                    <h5 className="mb-1">Custom Range PDF</h5>
                                    <p className="text-muted small">
                                        Export custom range PDF report for <strong>{companies.find(c => c && c.id && c.id.toString() === selectedCompany)?.name || 'Selected Company'}</strong>.
                                    </p>
                                </div>

                                {/* Date Range Selection */}
                                <Row className="g-3 mb-3">
                                    <Col sm={6}>
                                        <Form.Group>
                                            <Form.Label className="small fw-semibold text-muted mb-1">Start Date</Form.Label>
                                            <Form.Control
                                                type="date"
                                                size="sm"
                                                value={customRangeStartDate}
                                                onChange={(e) => setCustomRangeStartDate(e.target.value)}
                                                max={new Date().toISOString().split('T')[0]}
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col sm={6}>
                                        <Form.Group>
                                            <Form.Label className="small fw-semibold text-muted mb-1">End Date</Form.Label>
                                            <Form.Control
                                                type="date"
                                                size="sm"
                                                value={customRangeEndDate}
                                                onChange={(e) => setCustomRangeEndDate(e.target.value)}
                                                min={customRangeStartDate}
                                                max={new Date().toISOString().split('T')[0]}
                                            />
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {customRangeStartDate && customRangeEndDate && (
                                    <Alert variant="danger" className="py-2 px-3 mb-0 border-0 bg-danger bg-opacity-10 text-danger rounded-3">
                                        <div className="d-flex align-items-center small">
                                            <IconifyIcon icon="solar:info-circle-broken" className="me-2 fs-16 flex-shrink-0" />
                                            <div>
                                                <strong>Range Selected: </strong>
                                                {new Date(customRangeStartDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} to{' '}
                                                {new Date(customRangeEndDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}{' '}
                                                ({Math.ceil((new Date(customRangeEndDate) - new Date(customRangeStartDate)) / (1000 * 60 * 60 * 24)) + 1} days)
                                            </div>
                                        </div>
                                    </Alert>
                                )}
                            </div>
                        ) : (
                            <Alert variant="warning" className="mb-0">
                                You do not have permission to perform this action.
                            </Alert>
                        )}
                    </Modal.Body>
                    <Modal.Footer className="border-top-0 pt-0">
                        <Button variant="outline-secondary" size="sm" onClick={() => setShowCustomRangePdfModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="danger"
                            size="sm"
                            onClick={() => {
                                exportCustomRange(
                                    customRangeType,
                                    'pdf',
                                    customRangeStartDate,
                                    customRangeEndDate,
                                    customRangeType === 'employee' ? selectedEmployeeForReport : null
                                );
                            }}
                            disabled={!customRangeStartDate || !customRangeEndDate || !uiPermissions.canExport || loadingStates.export}
                            className="d-flex align-items-center"
                        >
                            {loadingStates.export ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    <span>Generating...</span>
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:file-text-broken" className="me-1 fs-16" />
                                    <span>Export PDF</span>
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Dedicated Custom Range Excel Export Modal */}
                <Modal show={showCustomRangeExcelModal} onHide={() => setShowCustomRangeExcelModal(false)} centered>
                    <Modal.Header closeButton className="border-bottom-0 pb-0">
                        <Modal.Title className="d-flex align-items-center text-success">
                            <IconifyIcon icon="solar:calendar-search-broken" className="me-2 fs-24" />
                            <span>Custom Range Excel Export</span>
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body className="pt-2">
                        {uiPermissions.canExportExcel ? (
                            <div>
                                <div className="text-center mb-3">
                                    <div className="d-inline-flex align-items-center justify-content-center bg-success bg-opacity-10 rounded-circle p-3 mb-2">
                                        <IconifyIcon icon="solar:calendar-broken" className="fs-36 text-success" />
                                    </div>
                                    <h5 className="mb-1">Custom Range Excel</h5>
                                    <p className="text-muted small">
                                        Export custom range Excel spreadsheet report for <strong>{companies.find(c => c && c.id && c.id.toString() === selectedCompany)?.name || 'Selected Company'}</strong>.
                                    </p>
                                </div>

                                {/* Date Range Selection */}
                                <Row className="g-3 mb-3">
                                    <Col sm={6}>
                                        <Form.Group>
                                            <Form.Label className="small fw-semibold text-muted mb-1">Start Date</Form.Label>
                                            <Form.Control
                                                type="date"
                                                size="sm"
                                                value={customRangeStartDate}
                                                onChange={(e) => setCustomRangeStartDate(e.target.value)}
                                                max={new Date().toISOString().split('T')[0]}
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col sm={6}>
                                        <Form.Group>
                                            <Form.Label className="small fw-semibold text-muted mb-1">End Date</Form.Label>
                                            <Form.Control
                                                type="date"
                                                size="sm"
                                                value={customRangeEndDate}
                                                onChange={(e) => setCustomRangeEndDate(e.target.value)}
                                                min={customRangeStartDate}
                                                max={new Date().toISOString().split('T')[0]}
                                            />
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {customRangeStartDate && customRangeEndDate && (
                                    <Alert variant="success" className="py-2 px-3 mb-0 border-0 bg-success bg-opacity-10 text-success rounded-3">
                                        <div className="d-flex align-items-center small">
                                            <IconifyIcon icon="solar:info-circle-broken" className="me-2 fs-16 flex-shrink-0" />
                                            <div>
                                                <strong>Range Selected: </strong>
                                                {new Date(customRangeStartDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} to{' '}
                                                {new Date(customRangeEndDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}{' '}
                                                ({Math.ceil((new Date(customRangeEndDate) - new Date(customRangeStartDate)) / (1000 * 60 * 60 * 24)) + 1} days)
                                            </div>
                                        </div>
                                    </Alert>
                                )}
                            </div>
                        ) : (
                            <Alert variant="warning" className="mb-0">
                                You do not have permission to perform this action.
                            </Alert>
                        )}
                    </Modal.Body>
                    <Modal.Footer className="border-top-0 pt-0">
                        <Button variant="outline-secondary" size="sm" onClick={() => setShowCustomRangeExcelModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="success"
                            size="sm"
                            onClick={() => {
                                exportCustomRange(
                                    customRangeType,
                                    'excel',
                                    customRangeStartDate,
                                    customRangeEndDate,
                                    customRangeType === 'employee' ? selectedEmployeeForReport : null
                                );
                            }}
                            disabled={!customRangeStartDate || !customRangeEndDate || !uiPermissions.canExportExcel || loadingStates.export}
                            className="d-flex align-items-center"
                        >
                            {loadingStates.export ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    <span>Generating...</span>
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:file-excel-broken" className="me-1 fs-16" />
                                    <span>Export Excel</span>
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Notes Modal */}
                <Modal show={showNotesModal} onHide={() => setShowNotesModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:notes-broken" className="me-2" />
                            Attendance Notes
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="p-3">
                            <div className="border rounded p-3 bg-light">
                                <pre className="mb-0" style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}>
                                    {selectedNotes}
                                </pre>
                            </div>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowNotesModal(false)}>
                            Close
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Lock/Unlock Attendance Modal */}
                <Modal
                    show={showLockModal}
                    onHide={() => {
                        setShowLockModal(false);
                        setLockStartDate('');
                        setLockEndDate('');
                    }}
                    centered
                >                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon
                                icon={lockAction === 'lock' ? "solar:lock-broken" : "solar:lock-unlocked-broken"}
                                className="me-2"
                            />
                            {lockAction === 'lock' ? 'Lock' : 'Unlock'} Attendance Records
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div>
                            <div className="text-center mb-4">
                                <IconifyIcon
                                    icon={lockAction === 'lock' ? "solar:shield-check-broken" : "solar:shield-warning-broken"}
                                    className={`fs-48 mb-3 ${lockAction === 'lock' ? 'text-danger' : 'text-warning'}`}
                                />
                                <h5>{lockAction === 'lock' ? 'Lock' : 'Unlock'} Attendance for Period</h5>
                                <p className="text-muted mb-3">
                                    {lockAction === 'lock'
                                        ? 'This will prevent any modifications to attendance records for the selected period.'
                                        : 'This will allow modifications to attendance records for the selected period.'
                                    }
                                </p>
                            </div>

                            <div className="bg-light rounded p-3 mb-3">
                                <div className="row text-start">
                                    <div className="col-12 mb-2">
                                        <strong>Company:</strong> {companies.find(c => c?.id?.toString() === selectedCompany)?.name || 'Unknown Company'}
                                    </div>

                                    {/* UPDATED: Start Date Field with Required */}
                                    <div className="col-12 mt-2">
                                        <Form.Group>
                                            <Form.Label>
                                                Start Date <span className="text-danger">*</span>
                                            </Form.Label>
                                            <Form.Control
                                                type="date"
                                                value={lockStartDate}
                                                onChange={(e) => setLockStartDate(e.target.value)}
                                                max={lockEndDate || new Date().toISOString().split('T')[0]}
                                                required
                                            />
                                        </Form.Group>
                                    </div>

                                    {/* UPDATED: End Date Field with Required */}
                                    <div className="col-12 mt-2">
                                        <Form.Group>
                                            <Form.Label>
                                                End Date <span className="text-danger">*</span>
                                            </Form.Label>
                                            <Form.Control
                                                type="date"
                                                value={lockEndDate}
                                                onChange={(e) => setLockEndDate(e.target.value)}
                                                min={lockStartDate}
                                                max={new Date().toISOString().split('T')[0]}
                                                required
                                            />
                                        </Form.Group>
                                    </div>

                                    <div className="col-6 mt-3">
                                        <strong className='me-2'>Action:</strong>
                                        <Badge bg={lockAction === 'lock' ? 'danger' : 'warning'}>
                                            {lockAction === 'lock' ? 'LOCK' : 'UNLOCK'}
                                        </Badge>
                                    </div>
                                </div>
                            </div>

                            <Alert variant={lockAction === 'lock' ? 'danger' : 'warning'} className="mb-0">
                                <small>
                                    <strong>Warning:</strong> {lockAction === 'lock'
                                        ? 'Once locked, attendance records cannot be modified until unlocked. Only users with proper permissions can unlock the records.'
                                        : 'Unlocking will allow modifications to attendance records. Please ensure you want to proceed.'
                                    }
                                </small>
                            </Alert>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowLockModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant={lockAction === 'lock' ? 'danger' : 'warning'}
                            onClick={handleLockUnlockAttendance}
                            disabled={loadingStates.sync || !lockStartDate || !lockEndDate}
                        >
                            {loadingStates.sync ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Processing...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon
                                        icon={lockAction === 'lock' ? "solar:lock-broken" : "solar:lock-unlocked-broken"}
                                        className="me-1"
                                    />
                                    Confirm {lockAction === 'lock' ? 'Lock' : 'Unlock'}
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                <style jsx>{`
                    .hover-card:hover {
                        transform: translateY(-2px);
                        box-shadow: 0 4px 8px rgba(0,0,0,0.1);
                    }
                `}</style>
            </>
        </PageAccessGuard>
    );
};

export default AttendanceRecordPage;