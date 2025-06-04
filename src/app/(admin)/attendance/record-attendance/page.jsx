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

// Dynamic import for ApexCharts to avoid SSR issues
const Chart = dynamic(() => import('react-apexcharts'), { ssr: false });

const AttendanceRecordPage = () => {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000';
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // Cache refs for API data
    const employeeDataCache = useRef(null);
    const companiesCache = useRef(null);
    const locationsCache = useRef({});
    const departmentsCache = useRef({});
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

    // Filter States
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
    const [showExportModal, setShowExportModal] = useState(false);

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

    // Abort previous requests
    const abortPreviousRequest = useCallback(() => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }
        abortControllerRef.current = new AbortController();
        return abortControllerRef.current;
    }, []);

    // Optimized employee data fetching with caching
    const fetchEmployeeData = useCallback(async () => {
        if (employeeDataCache.current) {
            setEmployeeData(employeeDataCache.current);
            return employeeDataCache.current;
        }

        try {
            updateLoadingState('employees', true);
            const employees = await getAllEmployees();
            employeeDataCache.current = employees;
            setEmployeeData(employees);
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
        if (companiesCache.current) {
            setCompanies(companiesCache.current);
            return companiesCache.current;
        }

        try {
            updateLoadingState('companies', true);
            const controller = abortPreviousRequest();

            const response = await fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                signal: controller.signal
            });

            if (response.ok) {
                const data = await response.json();
                companiesCache.current = data;
                setCompanies(data);

                // Auto-select first company if none selected
                if (data.length > 0 && !selectedCompany) {
                    setSelectedCompany(data[0].id.toString());
                }
                return data;
            }
            throw new Error('Failed to fetch companies');
        } catch (error) {
            if (error.name !== 'AbortError') {
                console.error('Error fetching companies:', error);
                showAlert('Failed to load companies', 'danger');
            }
            return [];
        } finally {
            updateLoadingState('companies', false);
        }
    }, [API_BASE_URL, API_TOKEN, selectedCompany, updateLoadingState, showAlert, abortPreviousRequest]);

    // Optimized locations fetching with caching
    const fetchLocationsByCompany = useCallback(async (companyId) => {
        const cacheKey = companyId.toString();
        if (locationsCache.current[cacheKey]) {
            setLocations(locationsCache.current[cacheKey]);
            return;
        }

        try {
            updateLoadingState('locations', true);
            const controller = abortPreviousRequest();

            const response = await fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                signal: controller.signal
            });

            if (response.ok) {
                const data = await response.json();
                const companyLocations = data.filter(location =>
                    location.company.toString() === companyId.toString()
                );

                locationsCache.current[cacheKey] = companyLocations;
                setLocations(companyLocations);
            }
        } catch (error) {
            if (error.name !== 'AbortError') {
                console.error('Error fetching locations:', error);
                setLocations([]);
            }
        } finally {
            updateLoadingState('locations', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, abortPreviousRequest]);

    // Optimized departments fetching with caching
    const fetchDepartmentsByCompany = useCallback(async (companyId) => {
        const cacheKey = companyId.toString();
        if (departmentsCache.current[cacheKey]) {
            setDepartments(departmentsCache.current[cacheKey]);
            return;
        }

        try {
            updateLoadingState('departments', true);
            const controller = abortPreviousRequest();

            const response = await fetch(`${API_BASE_URL}/api/business_company/company-department/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                signal: controller.signal
            });

            if (response.ok) {
                const data = await response.json();
                const companyDepartments = data.filter(dept =>
                    dept.company.toString() === companyId.toString()
                );

                departmentsCache.current[cacheKey] = companyDepartments;
                setDepartments(companyDepartments);
            }
        } catch (error) {
            if (error.name !== 'AbortError') {
                console.error('Error fetching departments:', error);
                setDepartments([]);
            }
        } finally {
            updateLoadingState('departments', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, abortPreviousRequest]);

    // Optimized initial data fetching
    const fetchInitialData = useCallback(async () => {
        try {
            updateLoadingState('initial', true);

            // Fetch companies and employees in parallel
            const [companiesData, employeesData] = await Promise.all([
                fetchCompanies(),
                fetchEmployeeData()
            ]);

            // If we have a company selected and employee data, fetch locations and departments
            if (companiesData.length > 0 && employeesData.length > 0) {
                const firstCompanyId = selectedCompany || companiesData[0].id.toString();
                await Promise.all([
                    fetchLocationsByCompany(firstCompanyId),
                    fetchDepartmentsByCompany(firstCompanyId)
                ]);
            }
        } catch (error) {
            console.error('Error fetching initial data:', error);
            showAlert('Failed to load initial data', 'danger');
        } finally {
            updateLoadingState('initial', false);
        }
    }, [selectedCompany, fetchCompanies, fetchEmployeeData, fetchLocationsByCompany, fetchDepartmentsByCompany, updateLoadingState, showAlert]);

    // Optimized attendance records fetching with debouncing
    const fetchAttendanceRecords = useCallback(async (companyId, date, employees) => {
        if (!companyId || !date || !employees?.length) return;

        try {
            updateLoadingState('attendance', true);
            const controller = abortPreviousRequest();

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

                // Optimized employee data mapping
                const employeeMap = new Map(employees.map(emp => [emp.employee_id, emp]));

                const enhancedRecords = (data.attendance_records || []).map(record => {
                    const employee = employeeMap.get(record.employee);

                    return {
                        ...record,
                        employee_info: employee || {},
                        employee_name: employee?.employee_full_name || record.employee_name || 'Unknown Employee',
                        employee_department: employee?.employee_department_name || 'Not Assigned',
                        employee_company: employee?.employee_company_name || 'Not Assigned',
                        employee_location: employee?.employee_working_location_name || 'Not Assigned',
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
            }
        } finally {
            updateLoadingState('attendance', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert, abortPreviousRequest]);

    // Debounced attendance fetching
    const debouncedFetchAttendance = useMemo(() => {
        let timeoutId;
        return (companyId, date, employees) => {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(() => {
                fetchAttendanceRecords(companyId, date, employees);
            }, 300); // 300ms debounce
        };
    }, [fetchAttendanceRecords]);

    // Initial data loading
    useEffect(() => {
        fetchInitialData();

        // Cleanup function
        return () => {
            if (abortControllerRef.current) {
                abortControllerRef.current.abort();
            }
        };
    }, []);

    // Company change handler
    useEffect(() => {
        if (selectedCompany && !loadingStates.initial) {
            // Reset dependent filters
            setSelectedLocation('');
            setSelectedDepartment('');

            // Fetch company-specific data in parallel
            Promise.all([
                fetchLocationsByCompany(selectedCompany),
                fetchDepartmentsByCompany(selectedCompany)
            ]);
        }
    }, [selectedCompany, loadingStates.initial, fetchLocationsByCompany, fetchDepartmentsByCompany]);

    // Attendance data fetching with debouncing
    useEffect(() => {
        if (selectedCompany && selectedDate && employeeData.length > 0 && !loadingStates.initial) {
            debouncedFetchAttendance(selectedCompany, selectedDate, employeeData);
        }
    }, [selectedCompany, selectedDate, employeeData, loadingStates.initial, debouncedFetchAttendance]);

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

        // Filter by department
        if (selectedDepartment && departments.length > 0) {
            const selectedDepartmentObj = departments.find(d => d?.id?.toString() === selectedDepartment);
            if (selectedDepartmentObj?.name) {
                filtered = filtered.filter(record =>
                    record.employee_info?.employee_department_name === selectedDepartmentObj.name
                );
            }
        }

        // Filter by location
        if (selectedLocation && locations.length > 0) {
            const selectedLocationObj = locations.find(l => l?.id?.toString() === selectedLocation);
            if (selectedLocationObj?.name) {
                filtered = filtered.filter(record =>
                    record.employee_info?.employee_working_location_name === selectedLocationObj.name
                );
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
                                    <small className="text-success fw-bold">({attendanceStats.attendancePercentage}% rate)</small>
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
                                    <IconifyIcon icon="solar:clock-broken" className="text-white fs-18" />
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
                                        variant="outline-secondary"
                                        size="sm"
                                        onClick={() => setShowExportModal(true)}
                                        disabled={!selectedCompany || !selectedDate || !employeeData.length || !filteredAndSearchedRecords.length}
                                    >
                                        <IconifyIcon icon="solar:document-text-broken" className="me-1" />
                                        Export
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
                                            {loadingStates.companies && <Spinner animation="border" size="sm" className="ms-1" />}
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
                                            {loadingStates.locations && <Spinner animation="border" size="sm" className="ms-1" />}
                                        </Form.Label>
                                        <Form.Select
                                            value={selectedLocation}
                                            onChange={(e) => setSelectedLocation(e.target.value)}
                                            disabled={!selectedCompany || loadingStates.locations}
                                        >
                                            <option value="">All Locations</option>
                                            {locations.map(location => (
                                                <option key={location.id} value={location.id}>
                                                    {location.name} - {location.address_line1}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={2}>
                                    <Form.Group>
                                        <Form.Label className="small">
                                            Department
                                            {loadingStates.departments && <Spinner animation="border" size="sm" className="ms-1" />}
                                        </Form.Label>
                                        <Form.Select
                                            value={selectedDepartment}
                                            onChange={(e) => setSelectedDepartment(e.target.value)}
                                            disabled={!selectedCompany || loadingStates.departments}
                                        >
                                            <option value="">All Departments</option>
                                            {departments.map(dept => (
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

                            {/* Filter Summary */}
                            {selectedCompany && (
                                <div className="mt-3">
                                    <small className="text-muted">
                                        <strong>Active Filters:</strong> Company: {companies.find(c => c?.id?.toString() === selectedCompany)?.name || 'Unknown'}
                                        {selectedLocation && <span> • Location: {locations.find(l => l?.id?.toString() === selectedLocation)?.name || 'Unknown'}</span>}
                                        {selectedDepartment && <span> • Department: {departments.find(d => d?.id?.toString() === selectedDepartment)?.name || 'Unknown'}</span>}
                                        {selectedStatus && <span> • Status: {statusChoices.find(s => s?.value === selectedStatus)?.label || selectedStatus}</span>}
                                        {searchTerm && <span> • Search: "{searchTerm}"</span>}
                                        <span> • Showing {filteredAndSearchedRecords.length} record{filteredAndSearchedRecords.length !== 1 ? 's' : ''}</span>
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
                                                        <div className="d-flex align-items-center">
                                                            <IconifyIcon icon="solar:login-2-broken" className="text-success me-1" />
                                                            <span className="fw-medium">{formatTime(record.check_in_time)}</span>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <div className="d-flex align-items-center">
                                                            <IconifyIcon icon="solar:logout-2-broken" className="text-danger me-1" />
                                                            <span className="fw-medium">{formatTime(record.check_out_time)}</span>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <Badge bg="info" className="fs-12">
                                                            {record.workhours ? `${parseFloat(record.workhours).toFixed(1)}h` : '--'}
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
                                                        <div style={{ maxWidth: '150px' }}>
                                                            {record.notes ? (
                                                                <div>
                                                                    <small className="text-muted">
                                                                        {record.notes.length > 30
                                                                            ? `${record.notes.substring(0, 30)}...`
                                                                            : record.notes
                                                                        }
                                                                    </small>
                                                                    {record.notes.length > 30 && (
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

            {/* Export Modal */}
            <Modal show={showExportModal} onHide={() => setShowExportModal(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:download-broken" className="me-2" />
                        Export Attendance Data
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <div className="text-center">
                        <IconifyIcon icon="solar:file-export-broken" className="fs-48 text-primary mb-3" />
                        <h5>Choose Export Format</h5>
                        <p className="text-muted mb-4">
                            Export {filteredAndSearchedRecords.length} attendance records for {new Date(selectedDate).toLocaleDateString('en-US', {
                                weekday: 'long',
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric'
                            })}
                        </p>
                        <div className="d-grid gap-3">
                            <Button
                                variant="outline-danger"
                                size="lg"
                                disabled={loadingStates.export}
                                className="d-flex align-items-center justify-content-center"
                            >
                                <IconifyIcon icon="solar:file-pdf-broken" className="me-2 fs-20" />
                                {loadingStates.export ? 'Generating PDF...' : 'Export as PDF'}
                            </Button>
                            <Button
                                variant="outline-success"
                                size="lg"
                                disabled={loadingStates.export}
                                className="d-flex align-items-center justify-content-center"
                            >
                                <IconifyIcon icon="solar:file-excel-broken" className="me-2 fs-20" />
                                {loadingStates.export ? 'Generating Excel...' : 'Export as Excel'}
                            </Button>
                        </div>
                    </div>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowExportModal(false)}>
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