'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { getAllEmployees } from '@/helpers/employeeData';
import Link from 'next/link';
import {
    Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form,
    Modal, InputGroup, Alert, Badge, Tab, Tabs, Dropdown, ProgressBar,
    Table, Spinner, OverlayTrigger, Tooltip
} from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import dynamic from 'next/dynamic';

// Chart.js imports - REPLACED ApexCharts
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

// Dynamic import for Chart.js - REPLACED ApexCharts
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
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000';
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // Cache refs for API data
    const employeeDataCache = useRef(null);
    const companiesCache = useRef(null);
    const initialDataFetched = useRef(false);
    const abortControllerRef = useRef(null);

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

    // Filter States with safe defaults
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [selectedCompany, setSelectedCompany] = useState('');
    const [selectedDepartment, setSelectedDepartment] = useState('');
    const [selectedLocation, setSelectedLocation] = useState('');
    const [selectedStatus, setSelectedStatus] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    // View States
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(20); // Increased for better performance

    // Modal States
    const [showSyncModal, setShowSyncModal] = useState(false);
    const [showStatusModal, setShowStatusModal] = useState(false);
    const [showEmployeeReportModal, setShowEmployeeReportModal] = useState(false);
    const [showCompanyExportModal, setShowCompanyExportModal] = useState(false);
    const [showCompanyReportModal, setShowCompanyReportModal] = useState(false);
    const [showNotesModal, setShowNotesModal] = useState(false);

    // Form States
    const [selectedRecord, setSelectedRecord] = useState(null);
    const [statusFormData, setStatusFormData] = useState({
        status: '',
        notes: ''
    });
    const [reportData, setReportData] = useState(null);
    const [companyReportData, setCompanyReportData] = useState(null);
    const [selectedNotes, setSelectedNotes] = useState('');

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
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 4000);
    }, []);

    // Only abort for attendance records (when filters change rapidly)
    const abortAttendanceRequest = useCallback(() => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }
        abortControllerRef.current = new AbortController();
        return abortControllerRef.current;
    }, []);

    // CHART.JS SAFE CHART WRAPPER - REPLACED ApexCharts SafeChart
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
                    console.error('Chart validation error:', error);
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
            console.error('Chart rendering error:', error);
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
            console.log('Fetching employee data...');
            const employees = await getAllEmployees();
            employeeDataCache.current = employees;
            setEmployeeData(employees);
            console.log('Employee data fetched:', employees.length, 'employees');
            return employees;
        } catch (error) {
            console.error('Error fetching employee data:', error);
            showAlert('Failed to load employee data', 'danger');
            return [];
        } finally {
            updateLoadingState('employees', false);
        }
    }, [updateLoadingState, showAlert]);

    // Optimized companies fetching with caching
    const fetchCompanies = useCallback(async () => {
        // Prevent duplicate calls
        if (companiesCache.current) {
            setCompanies(companiesCache.current);
            return companiesCache.current;
        }

        try {
            updateLoadingState('companies', true);
            console.log('Fetching companies...');

            const response = await fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                companiesCache.current = data;
                setCompanies(data);
                console.log('Companies fetched:', data.length, 'companies');

                // Auto-select first company if none selected - SAFE
                try {
                    if (data && Array.isArray(data) && data.length > 0 && (!selectedCompany || selectedCompany === '')) {
                        const firstCompany = data[0];
                        if (firstCompany && firstCompany.id !== undefined && firstCompany.id !== null) {
                            const companyId = String(firstCompany.id);
                            console.log('Auto-selecting first company:', companyId);
                            setSelectedCompany(companyId);
                        }
                    }
                } catch (e) {
                    console.warn('Error auto-selecting company:', e);
                }

                return data;
            }
            throw new Error('Failed to fetch companies');
        } catch (error) {
            console.error('Error fetching companies:', error);
            showAlert('Failed to load companies', 'danger');
            return [];
        } finally {
            updateLoadingState('companies', false);
        }
    }, [API_BASE_URL, API_TOKEN, selectedCompany, updateLoadingState, showAlert]);

    // Fetch all locations (not filtered by company for dropdown)
    const fetchAllLocations = useCallback(async () => {
        try {
            console.log('Fetching all locations...');
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                console.log('Locations fetched:', data.length, 'locations');
                return data;
            }
            return [];
        } catch (error) {
            console.error('Error fetching all locations:', error);
            return [];
        }
    }, [API_BASE_URL, API_TOKEN]);

    // Fetch all departments (not filtered by company for dropdown)
    const fetchAllDepartments = useCallback(async () => {
        try {
            console.log('Fetching all departments...');
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-department/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                console.log('Departments fetched:', data.length, 'departments');
                return data;
            }
            return [];
        } catch (error) {
            console.error('Error fetching all departments:', error);
            return [];
        }
    }, [API_BASE_URL, API_TOKEN]);

    // Optimized initial data fetching - ONLY ONCE
    const fetchInitialData = useCallback(async () => {
        // Prevent duplicate calls
        if (initialDataFetched.current) {
            console.log('Initial data already fetched, skipping...');
            return;
        }

        try {
            console.log('Starting initial data fetch...');
            updateLoadingState('initial', true);
            initialDataFetched.current = true;

            // Fetch companies and employees in parallel
            const [companiesData, employeesData, allLocations, allDepartments] = await Promise.all([
                fetchCompanies(),
                fetchEmployeeData(),
                fetchAllLocations(),
                fetchAllDepartments()
            ]);

            // Set all locations and departments for dropdowns
            setLocations(allLocations);
            setDepartments(allDepartments);

            console.log('Initial data fetch completed successfully');
        } catch (error) {
            console.error('Error fetching initial data:', error);
            showAlert('Failed to load initial data', 'danger');
            initialDataFetched.current = false; // Reset on error to allow retry
        } finally {
            updateLoadingState('initial', false);
        }
    }, [fetchCompanies, fetchEmployeeData, fetchAllLocations, fetchAllDepartments, updateLoadingState, showAlert]);

    // Optimized attendance records fetching with selective abort controller
    const fetchAttendanceRecords = useCallback(async (companyId, date, employees) => {
        if (!companyId || !date || !employees?.length) {
            console.log('Skipping attendance fetch - missing requirements:', { companyId, date, employeeCount: employees?.length });
            return;
        }

        try {
            console.log('Fetching attendance records for company:', companyId, 'date:', date);
            updateLoadingState('attendance', true);
            const controller = abortAttendanceRequest();

            const params = new URLSearchParams({
                date: date,
                company_id: companyId,
            });

            const response = await fetch(
                `${API_BASE_URL}/api/service_attendance/attendance-records/list-by-date/?${params}`,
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
                console.log('Attendance records fetched:', data.attendance_records?.length || 0, 'records');

                // Optimized employee data mapping
                const employeeMap = new Map(employees.map(emp => [emp.employee_id, emp]));

                const enhancedRecords = (data.attendance_records || []).map(record => {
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
                        employee_name: employee?.employee_full_name || record.employee_name || 'Unknown Employee',
                        employee_department: departmentName,
                        employee_company: employee?.employee_company_name || 'Not Assigned',
                        employee_location: locationName,
                        employee_designation: employee?.employee_designation_name || 'Not Assigned'
                    };
                });

                setRawAttendanceRecords(enhancedRecords);
                setSummaryData({
                    total_records: enhancedRecords.length,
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
                console.error('Error fetching attendance records:', error);
                showAlert('Failed to fetch attendance records', 'danger');
            } else {
                console.log('Attendance fetch aborted (new request started)');
            }
        } finally {
            updateLoadingState('attendance', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert, abortAttendanceRequest, departments, locations]);

    // Initial data loading - ONLY ONCE
    useEffect(() => {
        console.log('Component mounted, fetching initial data...');
        fetchInitialData();

        // Cleanup function
        return () => {
            console.log('Component unmounting, cleaning up...');
            if (abortControllerRef.current) {
                abortControllerRef.current.abort();
            }
        };
    }, []); // Empty dependency array - runs only once

    // Company change handler - simplified
    useEffect(() => {
        if (selectedCompany && !loadingStates.initial) {
            console.log('Company changed to:', selectedCompany);
            // Reset dependent filters
            setSelectedLocation('');
            setSelectedDepartment('');
        }
    }, [selectedCompany, loadingStates.initial]);

    // Attendance data fetching - only when initial data is ready and we have company + date + employees
    useEffect(() => {
        if (selectedCompany && selectedDate && employeeData.length > 0 && !loadingStates.initial && !loadingStates.employees) {
            console.log('All requirements met, fetching attendance records...');
            fetchAttendanceRecords(selectedCompany, selectedDate, employeeData);
        } else {
            console.log('Waiting for requirements:', {
                selectedCompany: !!selectedCompany,
                selectedDate: !!selectedDate,
                employeeCount: employeeData.length,
                initialLoading: loadingStates.initial,
                employeesLoading: loadingStates.employees
            });
        }
    }, [selectedCompany, selectedDate, employeeData.length, loadingStates.initial, loadingStates.employees, fetchAttendanceRecords]);

    // Optimized client-side filtering with memoization
    const filteredAndSearchedRecords = useMemo(() => {
        if (!rawAttendanceRecords.length) return [];

        let filtered = rawAttendanceRecords;

        // Filter by company
        if (selectedCompany && companies.length > 0) {
            const selectedCompanyObj = companies.find(c => c?.id?.toString() === selectedCompany);
            if (selectedCompanyObj?.name) {
                filtered = filtered.filter(record =>
                    record.employee_info?.employee_company_name === selectedCompanyObj.name
                );
            }
        }

        // Filter by department - Updated to use department ID matching
        if (selectedDepartment && departments.length > 0) {
            const selectedDepartmentObj = departments.find(d => d?.id?.toString() === selectedDepartment);
            if (selectedDepartmentObj) {
                filtered = filtered.filter(record => {
                    // Match by department ID from employee data
                    return record.employee_info?.employee_department === selectedDepartmentObj.id;
                });
            }
        }

        // Filter by location - Updated to use location ID matching  
        if (selectedLocation && locations.length > 0) {
            const selectedLocationObj = locations.find(l => l?.id?.toString() === selectedLocation);
            if (selectedLocationObj) {
                filtered = filtered.filter(record => {
                    // Match by location ID from employee data
                    return record.employee_info?.employee_working_location === selectedLocationObj.id;
                });
            }
        }

        // Filter by status
        if (selectedStatus) {
            filtered = filtered.filter(record => record.status === selectedStatus);
        }

        // Filter by search term
        if (searchTerm.trim()) {
            const searchLower = searchTerm.toLowerCase().trim();
            filtered = filtered.filter(record =>
                record.employee_name?.toLowerCase().includes(searchLower) ||
                record.employee?.toString().includes(searchTerm.trim())
            );
        }

        return filtered;
    }, [
        rawAttendanceRecords,
        selectedCompany,
        selectedDepartment,
        selectedLocation,
        selectedStatus,
        searchTerm,
        companies,
        departments,
        locations
    ]);

    // Pagination calculations
    const paginationData = useMemo(() => {
        const totalPages = Math.ceil(filteredAndSearchedRecords.length / itemsPerPage);
        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;
        const currentRecords = filteredAndSearchedRecords.slice(startIndex, endIndex);

        return { totalPages, startIndex, endIndex, currentRecords };
    }, [filteredAndSearchedRecords, currentPage, itemsPerPage]);

    // Optimized attendance statistics
    const attendanceStats = useMemo(() => {
        if (!filteredAndSearchedRecords.length) {
            return { totalAttendance: 0, presentCount: 0, lateCount: 0, attendancePercentage: 0 };
        }

        const totalRecords = filteredAndSearchedRecords.length;
        const presentCount = filteredAndSearchedRecords.filter(r => r?.status === 'present').length;
        const lateCount = filteredAndSearchedRecords.filter(r => r?.status === 'late').length;
        const totalAttendance = presentCount + lateCount;
        const attendancePercentage = ((totalAttendance / totalRecords) * 100).toFixed(1);

        return { totalAttendance, presentCount, lateCount, attendancePercentage };
    }, [filteredAndSearchedRecords]);

    // Reset pagination when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [filteredAndSearchedRecords.length]);

    // Optimized sync function
    const syncFromBiotime = useCallback(async () => {
        if (!selectedCompany || !selectedDate) {
            showAlert('Please select company and date', 'warning');
            return;
        }

        try {
            updateLoadingState('sync', true);
            const response = await fetch(
                `${API_BASE_URL}/api/service_attendance/attendance-records/sync-biotime/`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        date: selectedDate,
                        company_id: selectedCompany
                    })
                }
            );

            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    showAlert(
                        `Sync completed! Processed: ${data.processed_count}, Errors: ${data.error_count}`,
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
            console.error('Error syncing from biotime:', error);
            showAlert('Failed to sync from biotime', 'danger');
        } finally {
            updateLoadingState('sync', false);
            setShowSyncModal(false);
        }
    }, [selectedCompany, selectedDate, API_BASE_URL, API_TOKEN, updateLoadingState, showAlert, fetchAttendanceRecords, employeeData]);

    // Employee Monthly Report
    const fetchEmployeeMonthlyReport = useCallback(async (employeeId, month) => {
        try {
            updateLoadingState('report', true);

            // Simulate employee monthly report with enhanced data
            const employee = employeeData.find(emp => emp.employee_id === employeeId);
            const currentMonth = new Date(month + '-01');
            const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();

            // Generate sample attendance data for the month
            const attendanceData = [];
            let presentDays = 0, absentDays = 0, lateDays = 0, totalHours = 0;

            for (let day = 1; day <= daysInMonth; day++) {
                const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
                const isWeekend = date.getDay() === 0 || date.getDay() === 6;

                let status = 'present';
                let hours = 8;
                let notes = '';

                if (!isWeekend) {
                    const random = Math.random();
                    if (random < 0.1) {
                        status = 'absent';
                        hours = 0;
                        absentDays++;
                        notes = 'Absent without notice';
                    } else if (random < 0.2) {
                        status = 'late';
                        hours = 7.5;
                        lateDays++;
                        notes = 'Arrived 30 minutes late';
                    } else {
                        presentDays++;
                        totalHours += hours;
                        notes = 'Regular attendance';
                    }
                } else {
                    status = 'weekend';
                    hours = 0;
                    notes = 'Weekend';
                }

                attendanceData.push({
                    date: date.toISOString().split('T')[0],
                    weekday: date.toLocaleDateString('en-US', { weekday: 'short' }),
                    clock_in: status === 'present' ? '09:00 AM' : status === 'late' ? '09:30 AM' : '--:--',
                    clock_out: status !== 'absent' && !isWeekend ? '05:00 PM' : '--:--',
                    total_worked_hours: hours,
                    status,
                    notes,
                    is_non_working_day: isWeekend
                });
            }

            const mockReportData = {
                employee_info: {
                    employee_id: employeeId,
                    full_name: employee?.employee_full_name || 'Unknown Employee',
                    department: employee?.employee_department_name || 'Unknown Department',
                    company: employee?.employee_company_name || 'Unknown Company',
                    designation: employee?.employee_designation_name || 'Unknown Position'
                },
                report_period: {
                    month: currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
                    working_days: daysInMonth - 8, // Assuming 8 weekends
                    total_days: daysInMonth
                },
                summary: {
                    present_days: presentDays,
                    absent_days: absentDays,
                    late_days: lateDays,
                    total_attendance: presentDays + lateDays,
                    attendance_percentage: `${(((presentDays + lateDays) / (daysInMonth - 8)) * 100).toFixed(1)}%`
                },
                time_summary: {
                    total_worked_hours: totalHours.toFixed(1),
                    average_daily_hours: (totalHours / presentDays).toFixed(1) || '0.0',
                    overtime_hours: Math.max(0, totalHours - (presentDays * 8)).toFixed(1)
                },
                detailed_attendance: attendanceData
            };

            setReportData(mockReportData);
        } catch (error) {
            console.error('Error fetching monthly report:', error);
            showAlert('Failed to fetch monthly report', 'danger');
        } finally {
            updateLoadingState('report', false);
        }
    }, [employeeData, updateLoadingState, showAlert]);

    // Company Monthly Report - BULLETPROOF SAFE
    const fetchCompanyMonthlyReport = useCallback(async () => {
        try {
            console.log('=== Company Report Generation ===');
            updateLoadingState('report', true);

            // Check if we have any records at all
            if (!filteredAndSearchedRecords || !Array.isArray(filteredAndSearchedRecords) || filteredAndSearchedRecords.length === 0) {
                console.log('No filtered records available');
                // Create a minimal report with zero values
                const fallbackReport = {
                    company_info: {
                        name: 'No Data Available',
                        location: 'All Locations',
                        department: 'All Departments',
                        month: new Date(selectedDate || new Date()).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
                        report_date: selectedDate || new Date().toISOString().split('T')[0]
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

                console.log('Using fallback report:', fallbackReport);
                setCompanyReportData(fallbackReport);
                return;
            }

            // Get selected items safely - NO toString() calls that can fail
            let companyName = 'Unknown Company';
            let locationName = 'All Locations';
            let departmentName = 'All Departments';

            // Safe company name lookup
            try {
                if (companies && Array.isArray(companies) && selectedCompany && selectedCompany !== '') {
                    console.log('Looking for company with ID:', selectedCompany);
                    const selectedCompanyObj = companies.find(c => {
                        try {
                            if (!c || c.id === undefined || c.id === null) return false;
                            const companyId = String(c.id);
                            const selectedId = String(selectedCompany);
                            return companyId === selectedId;
                        } catch (e) {
                            console.warn('Error comparing company IDs:', e);
                            return false;
                        }
                    });
                    if (selectedCompanyObj && selectedCompanyObj.name) {
                        companyName = selectedCompanyObj.name;
                        console.log('Found company name:', companyName);
                    }
                }
            } catch (e) {
                console.warn('Error getting company name:', e);
            }

            // Safe location name lookup
            try {
                if (locations && Array.isArray(locations) && selectedLocation && selectedLocation !== '') {
                    console.log('Looking for location with ID:', selectedLocation);
                    const selectedLocationObj = locations.find(l => {
                        try {
                            if (!l || l.id === undefined || l.id === null) return false;
                            const locationId = String(l.id);
                            const selectedId = String(selectedLocation);
                            return locationId === selectedId;
                        } catch (e) {
                            console.warn('Error comparing location IDs:', e);
                            return false;
                        }
                    });
                    if (selectedLocationObj && selectedLocationObj.name) {
                        locationName = selectedLocationObj.name;
                        console.log('Found location name:', locationName);
                    }
                }
            } catch (e) {
                console.warn('Error getting location name:', e);
            }

            // Safe department name lookup
            try {
                if (departments && Array.isArray(departments) && selectedDepartment && selectedDepartment !== '') {
                    console.log('Looking for department with ID:', selectedDepartment);
                    const selectedDepartmentObj = departments.find(d => {
                        try {
                            if (!d || d.id === undefined || d.id === null) return false;
                            const deptId = String(d.id);
                            const selectedId = String(selectedDepartment);
                            return deptId === selectedId;
                        } catch (e) {
                            console.warn('Error comparing department IDs:', e);
                            return false;
                        }
                    });
                    if (selectedDepartmentObj && selectedDepartmentObj.name) {
                        departmentName = selectedDepartmentObj.name;
                        console.log('Found department name:', departmentName);
                    }
                }
            } catch (e) {
                console.warn('Error getting department name:', e);
            }

            // Calculate statistics safely
            let presentCount = 0, absentCount = 0, lateCount = 0, onLeaveCount = 0, halfDayCount = 0;
            let totalHours = 0, totalOvertime = 0;

            console.log('Processing', filteredAndSearchedRecords.length, 'records...');
            filteredAndSearchedRecords.forEach((record, index) => {
                try {
                    if (!record) {
                        console.warn(`Record ${index} is null/undefined`);
                        return;
                    }

                    // Count by status
                    const status = record.status || '';
                    switch (status.toLowerCase()) {
                        case 'present':
                            presentCount++;
                            break;
                        case 'absent':
                            absentCount++;
                            break;
                        case 'late':
                            lateCount++;
                            break;
                        case 'on leave':
                            onLeaveCount++;
                            break;
                        case 'half day':
                            halfDayCount++;
                            break;
                    }

                    // Calculate hours
                    if (record.workhours != null) {
                        const hours = parseFloat(record.workhours);
                        if (!isNaN(hours)) {
                            totalHours += hours;
                        }
                    }

                    if (record.overtime_hours != null) {
                        const overtime = parseFloat(record.overtime_hours);
                        if (!isNaN(overtime)) {
                            totalOvertime += overtime;
                        }
                    }
                } catch (e) {
                    console.warn(`Error processing record ${index}:`, e);
                }
            });

            const totalEmployees = filteredAndSearchedRecords.length;
            const totalAttendance = presentCount + lateCount;
            const attendancePercentage = totalEmployees > 0 ?
                ((totalAttendance / totalEmployees) * 100).toFixed(1) : '0.0';
            const averageHours = totalEmployees > 0 ?
                (totalHours / totalEmployees).toFixed(1) : '0.0';

            console.log('Statistics calculated:', {
                totalEmployees,
                presentCount,
                absentCount,
                lateCount,
                onLeaveCount,
                halfDayCount,
                totalHours,
                totalOvertime,
                attendancePercentage
            });

            // Create the report
            const companyStats = {
                company_info: {
                    name: companyName,
                    location: locationName,
                    department: departmentName,
                    month: new Date(selectedDate || new Date()).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
                    report_date: selectedDate || new Date().toISOString().split('T')[0]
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

            console.log('Company Report Data Generated Successfully:', companyStats);
            console.log('===================================');
            setCompanyReportData(companyStats);
        } catch (error) {
            console.error('ERROR in company report generation:', error);
            showAlert('Failed to fetch company report: ' + error.message, 'danger');

            // Set fallback data even on error
            const errorFallback = {
                company_info: {
                    name: 'Error Loading Data',
                    location: 'Unknown',
                    department: 'Unknown',
                    month: 'Unknown',
                    report_date: selectedDate || new Date().toISOString().split('T')[0]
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
            setCompanyReportData(errorFallback);
        } finally {
            updateLoadingState('report', false);
        }
    }, [filteredAndSearchedRecords, companies, selectedCompany, locations, selectedLocation, departments, selectedDepartment, selectedDate, updateLoadingState, showAlert]);

    // Export functions
    const exportAttendanceData = useCallback(async (format) => {
        try {
            updateLoadingState('export', true);
            const params = new URLSearchParams({
                date: selectedDate,
                company_id: selectedCompany,
                format: format
            });

            if (selectedLocation) params.append('location_id', selectedLocation);
            if (selectedDepartment) params.append('department_id', selectedDepartment);
            if (selectedStatus) params.append('status', selectedStatus);

            const response = await fetch(
                `${API_BASE_URL}/api/service_attendance/attendance-records/export/?${params}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                    },
                }
            );

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.style.display = 'none';
                a.href = url;
                a.download = `attendance_${selectedDate}.${format}`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                showAlert(`${format.toUpperCase()} exported successfully`, 'success');
            } else {
                throw new Error('Export failed');
            }
        } catch (error) {
            console.error('Error exporting data:', error);
            showAlert('Failed to export data', 'danger');
        } finally {
            updateLoadingState('export', false);
        }
    }, [selectedDate, selectedCompany, selectedLocation, selectedDepartment, selectedStatus, API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    const exportCompanyReport = useCallback(async () => {
        try {
            updateLoadingState('export', true);
            const params = new URLSearchParams({
                date: selectedDate,
                company_id: selectedCompany,
            });

            if (selectedLocation) params.append('location_id', selectedLocation);
            if (selectedDepartment) params.append('department_id', selectedDepartment);

            // Use window.open like employee report
            const exportUrl = `${API_BASE_URL}/api/service_attendance/attendance-records/company-monthly-excel/?${params}`;

            // Add authorization header by creating a temporary link with token
            const link = document.createElement('a');
            link.href = exportUrl;
            link.target = '_blank';

            // For APIs that require authorization, we need to handle it differently
            // Option 1: If your API supports token in URL params (not recommended for security)
            // params.append('token', API_TOKEN);
            // link.href = `${API_BASE_URL}/api/service_attendance/attendance-records/company-monthly-excel/?${params}`;

            // Option 2: Use fetch to download with proper headers (recommended)
            const response = await fetch(exportUrl, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.style.display = 'none';
                a.href = url;
                a.download = `company_monthly_report_${selectedDate}.xlsx`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                showAlert('Company monthly report exported successfully', 'success');
            } else {
                throw new Error('Export failed');
            }
        } catch (error) {
            console.error('Error exporting company report:', error);
            showAlert('Failed to export company report', 'danger');
        } finally {
            updateLoadingState('export', false);
            setShowCompanyExportModal(false);
        }
    }, [selectedDate, selectedCompany, selectedLocation, selectedDepartment, API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    // Other optimized functions (keeping the original logic but adding performance improvements)
    const updateAttendanceStatus = useCallback(async () => {
        if (!selectedRecord || !statusFormData.status) {
            showAlert('Please select status', 'warning');
            return;
        }

        try {
            updateLoadingState('export', true);
            const response = await fetch(
                `${API_BASE_URL}/api/service_attendance/attendance-records/${selectedRecord.id}/update-status/`,
                {
                    method: 'PATCH',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(statusFormData)
                }
            );

            if (response.ok) {
                showAlert('Status updated successfully', 'success');
                fetchAttendanceRecords(selectedCompany, selectedDate, employeeData);
                setShowStatusModal(false);
                resetStatusForm();
            } else if (response.status === 423) {
                showAlert('Cannot update status. Attendance record is locked.', 'warning');
            } else {
                throw new Error('Failed to update status');
            }
        } catch (error) {
            console.error('Error updating status:', error);
            showAlert('Failed to update status', 'danger');
        } finally {
            updateLoadingState('export', false);
        }
    }, [selectedRecord, statusFormData, API_BASE_URL, API_TOKEN, updateLoadingState, showAlert, fetchAttendanceRecords, selectedCompany, selectedDate, employeeData]);

    // Utility functions
    const resetStatusForm = useCallback(() => {
        setStatusFormData({ status: '', notes: '' });
        setSelectedRecord(null);
    }, []);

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

    const getStatusColor = useCallback((status) => {
        if (!status) return 'light';
        const colors = {
            'present': 'success',
            'absent': 'danger',
            'late': 'warning',
            'half day': 'info',
            'on leave': 'secondary',
            'holiday': 'primary',
            'weekend': 'dark',
            'no_record': 'light'
        };
        return colors[status.toLowerCase()] || 'light';
    }, []);

    // Event handlers
    const handleStatusUpdate = useCallback((record) => {
        setSelectedRecord(record);
        setStatusFormData({
            status: record.status,
            notes: ''
        });
        setShowStatusModal(true);
    }, []);

    const handleEmployeeReport = useCallback((employeeId) => {
        const currentMonth = selectedDate.slice(0, 7);
        fetchEmployeeMonthlyReport(employeeId, currentMonth);
        setShowEmployeeReportModal(true);
    }, [selectedDate, fetchEmployeeMonthlyReport]);

    const handleCompanyReport = useCallback(() => {
        try {
            console.log('=== Company Report Debug ===');
            console.log('Selected Company:', selectedCompany);
            console.log('Selected Date:', selectedDate);
            console.log('Employee Data Length:', employeeData?.length || 0);
            console.log('Raw Attendance Records:', rawAttendanceRecords?.length || 0);
            console.log('Filtered Records Length:', filteredAndSearchedRecords?.length || 0);
            console.log('Companies Array:', companies?.length || 0);
            console.log('Locations Array:', locations?.length || 0);
            console.log('Departments Array:', departments?.length || 0);
            console.log('============================');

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
            console.log('Generating company report...');
            fetchCompanyMonthlyReport();
            setShowCompanyReportModal(true);
        } catch (error) {
            console.error('Error in handleCompanyReport:', error);
            showAlert('Error opening company report: ' + (error.message || 'Unknown error'), 'danger');
        }
    }, [selectedCompany, selectedDate, employeeData, filteredAndSearchedRecords, rawAttendanceRecords, companies, locations, departments, fetchCompanyMonthlyReport, showAlert]);

    const handleNotesView = useCallback((notes) => {
        setSelectedNotes(notes || 'No notes available');
        setShowNotesModal(true);
    }, []);

    // Status choices
    const statusChoices = useMemo(() => [
        { value: 'present', label: 'Present' },
        { value: 'absent', label: 'Absent' },
        { value: 'late', label: 'Late' },
        { value: 'half day', label: 'Half Day' },
        { value: 'on leave', label: 'On Leave' }
    ], []);

    // CHART.JS DOUGHNUT CHART - Attendance Distribution - REPLACED ApexCharts
    const getAttendanceDistributionChart = useCallback((data) => {
        try {
            console.log('Generating attendance distribution chart with data:', data);

            const summaryData = (data && typeof data === 'object' && data.summary) ? data.summary : {};

            // Sanitize all values with 2 decimal precision
            const presentCount = sanitizeChartValue(summaryData.present_count);
            const lateCount = sanitizeChartValue(summaryData.late_count);
            const absentCount = sanitizeChartValue(summaryData.absent_count);
            const halfDayCount = sanitizeChartValue(summaryData.half_day_count);
            const onLeaveCount = sanitizeChartValue(summaryData.on_leave_count);

            console.log('Sanitized values:', { presentCount, lateCount, absentCount, halfDayCount, onLeaveCount });

            // Check if we have any data to show
            const totalCount = presentCount + lateCount + absentCount + halfDayCount + onLeaveCount;
            if (totalCount === 0) {
                return {
                    data: {
                        labels: ['No Data Available'],
                        datasets: [{
                            data: [1],
                            backgroundColor: ['#e9ecef'],
                            borderColor: ['#dee2e6'],
                            borderWidth: 1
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

            // Valid data - only include non-zero values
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

            console.log('Final chart data:', { chartData, labels, colors });

            return {
                data: {
                    labels: labels,
                    datasets: [{
                        data: chartData,
                        backgroundColor: colors,
                        borderColor: borderColors,
                        borderWidth: 2,
                        hoverOffset: 4
                    }]
                },
                options: {
                    plugins: {
                        legend: {
                            position: 'bottom',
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
                                    const value = context.parsed;
                                    const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                    const percentage = ((value / total) * 100);
                                    return `${label}: ${value.toFixed(0)} employee${value !== 1 ? 's' : ''} (${percentage.toFixed(2)}%)`;
                                }
                            }
                        }
                    },
                    cutout: '60%',
                    animation: {
                        animateScale: true,
                        animateRotate: true
                    }
                }
            };
        } catch (error) {
            console.error('Attendance distribution chart error:', error);
            return {
                data: {
                    labels: ['Error'],
                    datasets: [{
                        data: [1],
                        backgroundColor: ['#dc3545'],
                        borderColor: ['#c82333'],
                        borderWidth: 1
                    }]
                },
                options: {
                    plugins: {
                        legend: { display: false }
                    }
                }
            };
        }
    }, []);

    // CHART.JS BAR CHART - Employee Attendance - REPLACED ApexCharts
    const getEmployeeAttendanceChart = useCallback((data) => {
        try {
            console.log('Generating employee attendance chart with data:', data);

            const summaryData = (data && typeof data === 'object' && data.summary) ? data.summary : {};

            // Sanitize all values with 2 decimal precision
            const presentDays = sanitizeChartValue(summaryData.present_days);
            const lateDays = sanitizeChartValue(summaryData.late_days);
            const absentDays = sanitizeChartValue(summaryData.absent_days);

            console.log('Sanitized values:', { presentDays, lateDays, absentDays });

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
                        legend: {
                            display: false
                        },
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
                                font: {
                                    size: 14,
                                    weight: 'bold'
                                }
                            }
                        },
                        x: {
                            ticks: {
                                font: {
                                    size: 12
                                }
                            }
                        }
                    },
                    animation: {
                        duration: 1000,
                        easing: 'easeInOutQuart'
                    }
                }
            };
        } catch (error) {
            console.error('Employee bar chart error:', error);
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
                    plugins: {
                        legend: { display: false }
                    },
                    scales: {
                        y: { beginAtZero: true }
                    }
                }
            };
        }
    }, []);

    // CHART.JS POLAR AREA CHART - Productivity Metrics - REPLACED ApexCharts
    const getProductivityChart = useCallback((data) => {
        try {
            console.log('Generating productivity chart with data:', data);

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

            console.log('Productivity metrics calculated:', {
                attendancePercentage: `${attendancePercentage}% (${presentCount + lateCount}/${totalEmployees} employees present)`,
                productivityPercentage: `${productivityPercentage}% (${averageHours}h average vs 8h standard)`,
                efficiencyPercentage: `${efficiencyPercentage}% (${totalHours}h total / ${presentEmployees * 8}h expected)`
            });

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
            console.error('Productivity polar chart error:', error);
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
                <Col xl={3} md={6}>
                    <Card className="bg-primary bg-opacity-10 border-primary">
                        <CardBody>
                            <div className="d-flex align-items-center">
                                <div className="avatar-sm bg-primary rounded-circle d-flex align-items-center justify-content-center me-3">
                                    <IconifyIcon icon="solar:users-group-rounded-broken" className="text-white fs-18" />
                                </div>
                                <div>
                                    <h4 className="mb-0">{summaryData.total_records}</h4>
                                    <p className="text-muted mb-0">Total Records</p>
                                </div>
                            </div>
                        </CardBody>
                    </Card>
                </Col>
                <Col xl={3} md={6}>
                    <Card className="bg-info bg-opacity-10 border-info">
                        <CardBody>
                            <div className="d-flex align-items-center">
                                <div className="avatar-sm bg-info rounded-circle d-flex align-items-center justify-content-center me-3">
                                    <IconifyIcon icon="solar:clock-circle-broken" className="text-white fs-18" />
                                </div>
                                <div>
                                    <h4 className="mb-0">{attendanceStats.totalAttendance}</h4>
                                    <p className="text-muted mb-0">Total Attendance</p>
                                    {/* <small className="text-success fw-bold">({attendanceStats.attendancePercentage}% rate)</small> */}
                                </div>
                            </div>
                        </CardBody>
                    </Card>
                </Col>
                <Col xl={3} md={6}>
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
                <Col xl={3} md={6}>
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
                                    <Button
                                        variant="outline-success"
                                        size="sm"
                                        as={Link}
                                        href="/attendance/manual-attendance"
                                    >
                                        <IconifyIcon icon="solar:user-plus-broken" className="me-1" />
                                        Manual Attendance
                                    </Button>
                                    <Button
                                        variant="outline-info"
                                        size="sm"
                                        onClick={() => setShowSyncModal(true)}
                                        disabled={!selectedCompany || !selectedDate || !employeeData.length || loadingStates.sync}
                                    >
                                        {loadingStates.sync ? (
                                            <Spinner animation="border" size="sm" className="me-1" />
                                        ) : (
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                        )}
                                        Sync BioTime
                                    </Button>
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
                                        Company Report
                                    </Button>

                                </div>
                            </div>

                            {/* Filters */}
                            <Row className="g-3">
                                <Col md={2}>
                                    <Form.Group>
                                        <Form.Label className="small">Date</Form.Label>
                                        <Form.Control
                                            type="date"
                                            value={selectedDate}
                                            onChange={(e) => setSelectedDate(e.target.value)}
                                            max={new Date().toISOString().split('T')[0]}
                                            disabled={loadingStates.attendance}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={2}>
                                    <Form.Group>
                                        <Form.Label className="small">
                                            Company <span className="text-danger">*</span>
                                        </Form.Label>
                                        <Form.Select
                                            value={selectedCompany}
                                            onChange={(e) => setSelectedCompany(e.target.value)}
                                            disabled={loadingStates.companies}
                                        >
                                            <option value="">Select Company</option>
                                            {companies.map(company => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={2}>
                                    <Form.Group>
                                        <Form.Label className="small">
                                            Location
                                        </Form.Label>
                                        <Form.Select
                                            value={selectedLocation}
                                            onChange={(e) => setSelectedLocation(e.target.value)}
                                            disabled={!selectedCompany}
                                        >
                                            <option value="">All Locations</option>
                                            {locations
                                                .filter(location => !selectedCompany || location.company.toString() === selectedCompany)
                                                .map(location => (
                                                    <option key={location.id} value={location.id}>
                                                        {location.name}
                                                    </option>
                                                ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={2}>
                                    <Form.Group>
                                        <Form.Label className="small">
                                            Department
                                        </Form.Label>
                                        <Form.Select
                                            value={selectedDepartment}
                                            onChange={(e) => setSelectedDepartment(e.target.value)}
                                            disabled={!selectedCompany}
                                        >
                                            <option value="">All Departments</option>
                                            {departments
                                                .filter(dept => !selectedCompany || dept.company.toString() === selectedCompany)
                                                .map(dept => (
                                                    <option key={dept.id} value={dept.id}>
                                                        {dept.name}
                                                    </option>
                                                ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={2}>
                                    <Form.Group>
                                        <Form.Label className="small">Status</Form.Label>
                                        <Form.Select
                                            value={selectedStatus}
                                            onChange={(e) => setSelectedStatus(e.target.value)}
                                        >
                                            <option value="">All Status</option>
                                            {statusChoices.map(status => (
                                                <option key={status.value} value={status.value}>
                                                    {status.label}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={2}>
                                    <Form.Group>
                                        <Form.Label className="small">Search</Form.Label>
                                        <InputGroup>
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-broken" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Name or ID..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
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
                                                        return c && c.id !== undefined && c.id !== null && String(c.id) === String(selectedCompany);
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
                                                        return l && l.id !== undefined && l.id !== null && String(l.id) === String(selectedLocation);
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
                                                        return d && d.id !== undefined && d.id !== null && String(d.id) === String(selectedDepartment);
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
                                        {searchTerm && searchTerm.trim() !== '' && <span> • Search: "{searchTerm}"</span>}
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
                            ) : !paginationData.currentRecords.length ? (
                                <div className="text-center py-5">
                                    <IconifyIcon icon="solar:document-broken" className="fs-48 text-muted mb-3" />
                                    <h5 className="text-muted">No Attendance Records Found</h5>
                                    <p className="text-muted mb-3">
                                        {filteredAndSearchedRecords.length === 0 && rawAttendanceRecords.length > 0
                                            ? "Try adjusting your search criteria"
                                            : "No records found for the selected date and filters"
                                        }
                                    </p>
                                    {selectedCompany && selectedDate && (
                                        <Button
                                            variant="primary"
                                            onClick={() => setShowSyncModal(true)}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Sync from BioTime
                                        </Button>
                                    )}
                                </div>
                            ) : (
                                <div className="table-responsive">
                                    <Table className="align-middle text-nowrap table-hover mb-0">
                                        <thead className="bg-light-subtle">
                                            <tr>
                                                <th style={{ width: '50px' }}>#</th>
                                                <th>Employee</th>
                                                <th>Department & Location</th>
                                                <th>Check In</th>
                                                <th>Check Out</th>
                                                <th>Work Hours</th>
                                                <th>Overtime Hours</th>
                                                <th>Status</th>
                                                <th>Notes</th>
                                                <th>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {paginationData.currentRecords.map((record, idx) => (
                                                <tr key={record.id || idx}>
                                                    <td>{paginationData.startIndex + idx + 1}</td>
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
                                                                {record.employee_location}
                                                            </small>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        {/* <IconifyIcon icon="solar:login-2-broken" className="text-success me-1" /> */}
                                                        <div className='d-flex flex-column'>
                                                            <span className="fw-medium">{formatTime(record.check_in_time)}</span>
                                                            <span className="fw-small">Location: {record.check_in_location}</span>
                                                            <span className="fw-small">Method: {record.check_in_method}</span>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        {/* <div className="d-flex align-items-center"> */}
                                                        {/* <IconifyIcon icon="solar:logout-2-broken" className="text-danger me-1" /> */}
                                                        <div className='d-flex flex-column'>
                                                            <span className="fw-medium">{formatTime(record.check_out_time)}</span>
                                                            <span className="fw-small">Location: {record.check_out_location}</span>
                                                            <span className="fw-small">Method: {record.check_out_method}</span>
                                                        </div>
                                                        {/* </div> */}
                                                    </td>
                                                    <td>
                                                        <Badge bg="info" className="fs-12">
                                                            {record.workhours ? `${parseFloat(record.workhours).toFixed(1)}h` : '--'}
                                                        </Badge>
                                                    </td>
                                                    <td>
                                                        <Badge bg="warning" className="fs-12">
                                                            {record.overtime_hours ? `${parseFloat(record.overtime_hours).toFixed(1)}h` : '--'}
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
                                                            {record.notes ? (
                                                                <div>
                                                                    <small className="text-muted">
                                                                        {record.notes.length > 10
                                                                            ? `${record.notes.substring(0, 10)}...`
                                                                            : record.notes
                                                                        }
                                                                    </small>
                                                                    {record.notes.length > 10 && (
                                                                        <Button
                                                                            variant="link"
                                                                            size="sm"
                                                                            className="p-0 ms-1 text-decoration-none"
                                                                            onClick={() => handleNotesView(record.notes)}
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
                                                        <div className="d-flex gap-1">
                                                            <OverlayTrigger
                                                                placement="top"
                                                                overlay={<Tooltip>Update Status</Tooltip>}
                                                            >
                                                                <Button
                                                                    variant="soft-primary"
                                                                    size="sm"
                                                                    onClick={() => handleStatusUpdate(record)}
                                                                    disabled={record.is_locked || loadingStates.export}
                                                                >
                                                                    <IconifyIcon icon="solar:pen-2-broken" className="fs-16" />
                                                                </Button>
                                                            </OverlayTrigger>
                                                            <OverlayTrigger
                                                                placement="top"
                                                                overlay={<Tooltip>Employee Report</Tooltip>}
                                                            >
                                                                <Button
                                                                    variant="soft-info"
                                                                    size="sm"
                                                                    onClick={() => handleEmployeeReport(record.employee)}
                                                                    disabled={loadingStates.report}
                                                                >
                                                                    <IconifyIcon icon="solar:document-text-broken" className="fs-16" />
                                                                </Button>
                                                            </OverlayTrigger>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </Table>
                                </div>
                            )}
                        </CardBody>

                        {/* Pagination */}
                        {paginationData.totalPages > 1 && (
                            <CardFooter>
                                <div className="d-flex justify-content-between align-items-center">
                                    <div className="text-muted">
                                        Showing {paginationData.startIndex + 1} to {Math.min(paginationData.endIndex, filteredAndSearchedRecords.length)} of {filteredAndSearchedRecords.length} records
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

                                            {Array.from({ length: Math.min(5, paginationData.totalPages) }, (_, i) => {
                                                let pageNum;
                                                if (paginationData.totalPages <= 5) {
                                                    pageNum = i + 1;
                                                } else if (currentPage <= 3) {
                                                    pageNum = i + 1;
                                                } else if (currentPage >= paginationData.totalPages - 2) {
                                                    pageNum = paginationData.totalPages - 4 + i;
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

                                            <li className={`page-item ${currentPage === paginationData.totalPages ? 'disabled' : ''}`}>
                                                <Button
                                                    className="page-link"
                                                    variant="link"
                                                    onClick={() => setCurrentPage(currentPage + 1)}
                                                    disabled={currentPage === paginationData.totalPages}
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

            {/* Company Report Modal */}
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
                            {/* Company Info */}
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
                                            <h6>Overall Statistics</h6>
                                            <p className="mb-1">Total Employees: {companyReportData.summary.total_employees}</p>
                                            <p className="mb-1">Total Attendance: {companyReportData.summary.present_count + companyReportData.summary.late_count}</p>
                                            <p className="mb-1">Attendance Rate: {companyReportData.summary.attendance_percentage}%</p>
                                            <p className="mb-0">Total Work Hours: {companyReportData.hourly_summary.total_hours}h</p>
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

                            {/* Charts Section - Chart.js REPLACED ApexCharts */}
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

                            {/* Hourly Summary */}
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
                    {companyReportData && (
                        <Button
                            variant="primary"
                            onClick={exportCompanyReport}
                            disabled={loadingStates.export}
                        >
                            {loadingStates.export ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Exporting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:file-excel-broken" className="me-1" />
                                    Export Excel Report
                                </>
                            )}
                        </Button>
                    )}
                </Modal.Footer>
            </Modal>

            {/* Employee Report Modal */}
            <Modal show={showEmployeeReportModal} onHide={() => setShowEmployeeReportModal(false)} size="xl" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                        Employee Monthly Report
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                    {loadingStates.report ? (
                        <div className="text-center py-5">
                            <Spinner animation="border" variant="primary" />
                            <p className="mt-2">Loading report...</p>
                        </div>
                    ) : reportData ? (
                        <div>
                            {/* Employee Info */}
                            <div className="mb-4">
                                <div className="row">
                                    <div className="col-md-6">
                                        <h5>{reportData.employee_info.full_name}</h5>
                                        <p className="text-muted mb-1">ID: {reportData.employee_info.employee_id}</p>
                                        <p className="text-muted mb-1">Department: {reportData.employee_info.department}</p>
                                        <p className="text-muted mb-1">Position: {reportData.employee_info.designation}</p>
                                        <p className="text-muted">Company: {reportData.employee_info.company}</p>
                                    </div>
                                    <div className="col-md-6">
                                        <div className="bg-light rounded p-3">
                                            <h6>Report Period</h6>
                                            <p className="mb-1">Month: {reportData.report_period.month}</p>
                                            <p className="mb-1">Working Days: {reportData.report_period.working_days}</p>
                                            <p className="mb-1">Total Attendance: {reportData.summary.total_attendance}</p>
                                            <p className="mb-0">Attendance Rate: {reportData.summary.attendance_percentage}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Summary Stats */}
                            <div className="row mb-4">
                                <div className="col-md-3">
                                    <div className="text-center p-3 bg-success bg-opacity-10 rounded">
                                        <h4 className="text-success mb-1">{reportData.summary.present_days}</h4>
                                        <small className="text-muted">Present Days</small>
                                    </div>
                                </div>
                                <div className="col-md-3">
                                    <div className="text-center p-3 bg-warning bg-opacity-10 rounded">
                                        <h4 className="text-warning mb-1">{reportData.summary.late_days}</h4>
                                        <small className="text-muted">Late Days</small>
                                    </div>
                                </div>
                                <div className="col-md-3">
                                    <div className="text-center p-3 bg-danger bg-opacity-10 rounded">
                                        <h4 className="text-danger mb-1">{reportData.summary.absent_days}</h4>
                                        <small className="text-muted">Absent Days</small>
                                    </div>
                                </div>
                                <div className="col-md-3">
                                    <div className="text-center p-3 bg-info bg-opacity-10 rounded">
                                        <h4 className="text-info mb-1">{reportData.time_summary.total_worked_hours}h</h4>
                                        <small className="text-muted">Total Hours</small>
                                    </div>
                                </div>
                            </div>

                            {/* Charts Section - Chart.js REPLACED ApexCharts */}
                            <div className="row mb-4">
                                <div className="col-md-12">
                                    <Card>
                                        <CardHeader>
                                            <h6 className="mb-0">Monthly Attendance Overview</h6>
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

                            {/* Time Summary Cards */}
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
                                            <h4 className="text-warning">{reportData.time_summary.overtime_hours}h</h4>
                                            <p className="mb-0">Overtime Hours</p>
                                        </CardBody>
                                    </Card>
                                </div>
                            </div>

                            {/* Detailed Records Table */}
                            <div className="table-responsive">
                                <h6>Daily Attendance Details</h6>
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
                                        {reportData.detailed_attendance.map((record, idx) => (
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
                                                </td>
                                                <td>
                                                    {record.notes.length > 30 ? (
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
                                                        <small className="text-muted">{record.notes}</small>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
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
                        setShowEmployeeReportModal(false);
                        setReportData(null);
                    }}>
                        Close
                    </Button>
                    {reportData && (
                        <Button
                            variant="primary"
                            onClick={() => {
                                window.open(`${API_BASE_URL}/api/service_attendance/attendance-records/employee-monthly-excel/?employee_id=${reportData.employee_info.employee_id}&date=${selectedDate}&company_id=${selectedCompany}`, '_blank');
                            }}
                        >
                            <IconifyIcon icon="solar:file-excel-broken" className="me-1" />
                            Export Excel Report
                        </Button>
                    )}
                </Modal.Footer>
            </Modal>

            {/* Company Export Modal */}
            <Modal show={showCompanyExportModal} onHide={() => setShowCompanyExportModal(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:building-broken" className="me-2" />
                        Export Company Report
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <div className="text-center">
                        <IconifyIcon icon="solar:document-text-broken" className="fs-48 text-success mb-3" />
                        <h5>Company Monthly Report</h5>
                        <p className="text-muted mb-4">
                            Export monthly attendance report for <strong>{companies.find(c => c && c.id && c.id.toString() === selectedCompany)?.name || 'Selected Company'}</strong>
                        </p>
                        <div className="bg-light rounded p-3 mb-3">
                            <div className="row text-start">
                                <div className="col-6"><strong>Company:</strong></div>
                                <div className="col-6">{companies.find(c => c && c.id && c.id.toString() === selectedCompany)?.name || 'Unknown'}</div>
                                <div className="col-6"><strong>Month:</strong></div>
                                <div className="col-6">{new Date(selectedDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</div>
                                <div className="col-6"><strong>Location:</strong></div>
                                <div className="col-6">{selectedLocation ? (locations.find(l => l && l.id && l.id.toString() === selectedLocation)?.name || 'Unknown') : 'All Locations'}</div>
                                <div className="col-6"><strong>Department:</strong></div>
                                <div className="col-6">{selectedDepartment ? (departments.find(d => d && d.id && d.id.toString() === selectedDepartment)?.name || 'Unknown') : 'All Departments'}</div>
                            </div>
                        </div>
                        <Button
                            variant="success"
                            size="lg"
                            onClick={() => exportCompanyReport('xlsx')}
                            disabled={loadingStates.export}
                            className="d-flex align-items-center justify-content-center w-100"
                        >
                            <IconifyIcon icon="solar:file-excel-broken" className="me-2 fs-20" />
                            {loadingStates.export ? 'Generating Report...' : 'Export Company Monthly Report'}
                        </Button>
                    </div>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowCompanyExportModal(false)}>
                        Cancel
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Sync BioTime Modal */}
            <Modal show={showSyncModal} onHide={() => setShowSyncModal(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:refresh-broken" className="me-2" />
                        Sync from BioTime
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <div className="text-center">
                        <IconifyIcon icon="solar:server-broken" className="fs-48 text-primary mb-3" />
                        <h5>Sync Attendance Data</h5>
                        <p className="text-muted mb-3">
                            This will fetch and process attendance data from BioTime for:
                        </p>
                        <div className="bg-light rounded p-3 mb-3">
                            <div className="row text-start">
                                <div className="col-6">
                                    <strong>Date:</strong>
                                </div>
                                <div className="col-6">
                                    {new Date(selectedDate).toLocaleDateString('en-US', {
                                        weekday: 'long',
                                        year: 'numeric',
                                        month: 'long',
                                        day: 'numeric'
                                    })}
                                </div>
                                <div className="col-6">
                                    <strong>Company:</strong>
                                </div>
                                <div className="col-6">
                                    {companies.find(c => c?.id?.toString() === selectedCompany)?.name || 'Unknown Company'}
                                </div>
                            </div>
                        </div>
                        <Alert variant="info" className="text-start">
                            <small>
                                <strong>Note:</strong> This process may take a few moments depending on the amount of data.
                                Existing records will be updated with new information from BioTime.
                            </small>
                        </Alert>
                    </div>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowSyncModal(false)}>
                        Cancel
                    </Button>
                    <Button
                        variant="primary"
                        onClick={syncFromBiotime}
                        disabled={loadingStates.sync}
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

            {/* Update Status Modal */}
            <Modal show={showStatusModal} onHide={() => setShowStatusModal(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                        Update Attendance Status
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedRecord && (
                        <div>
                            <div className="mb-3">
                                <h6>Employee Information</h6>
                                <div className="bg-light rounded p-3">
                                    <div className="row">
                                        <div className="col-6">
                                            <strong>Name:</strong>
                                        </div>
                                        <div className="col-6">
                                            {selectedRecord.employee_name}
                                        </div>
                                        <div className="col-6">
                                            <strong>Employee ID:</strong>
                                        </div>
                                        <div className="col-6">
                                            {selectedRecord.employee}
                                        </div>
                                        <div className="col-6">
                                            <strong>Date:</strong>
                                        </div>
                                        <div className="col-6">
                                            {selectedDate}
                                        </div>
                                        <div className="col-6">
                                            <strong>Current Status:</strong>
                                        </div>
                                        <div className="col-6">
                                            <Badge bg={getStatusColor(selectedRecord.status)}>
                                                {selectedRecord.status}
                                            </Badge>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <Form>
                                <Form.Group className="mb-3">
                                    <Form.Label>New Status</Form.Label>
                                    <Form.Select
                                        value={statusFormData.status}
                                        onChange={(e) => setStatusFormData(prev => ({
                                            ...prev,
                                            status: e.target.value
                                        }))}
                                    >
                                        <option value="">Select Status</option>
                                        {statusChoices.map(status => (
                                            <option key={status.value} value={status.value}>
                                                {status.label}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>

                                <Form.Group className="mb-3">
                                    <Form.Label>Notes (Optional)</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={3}
                                        placeholder="Add notes for this status update..."
                                        value={statusFormData.notes}
                                        onChange={(e) => setStatusFormData(prev => ({
                                            ...prev,
                                            notes: e.target.value
                                        }))}
                                    />
                                </Form.Group>
                            </Form>
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => {
                        setShowStatusModal(false);
                        resetStatusForm();
                    }}>
                        Cancel
                    </Button>
                    <Button
                        variant="primary"
                        onClick={updateAttendanceStatus}
                        disabled={loadingStates.export || !statusFormData.status}
                    >
                        {loadingStates.export ? (
                            <>
                                <Spinner animation="border" size="sm" className="me-2" />
                                Updating...
                            </>
                        ) : (
                            <>
                                <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                Update Status
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>
        </>
    );
};

export default AttendanceRecordPage;