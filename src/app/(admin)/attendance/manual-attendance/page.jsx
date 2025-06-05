'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import Link from 'next/link';
import {
    Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form,
    Modal, InputGroup, Alert, Badge, Table, Spinner, OverlayTrigger, Tooltip
} from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';

const ManualAttendancePage = () => {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000';
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // State Management
    const [companies, setCompanies] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [locations, setLocations] = useState([]);
    const [allEmployees, setAllEmployees] = useState([]);

    // Loading states
    const [loading, setLoading] = useState(true);
    const [employeesLoading, setEmployeesLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    // Form States
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [selectedCompany, setSelectedCompany] = useState('');
    const [selectedDepartment, setSelectedDepartment] = useState('');
    const [selectedLocation, setSelectedLocation] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    // Attendance Data
    const [attendanceData, setAttendanceData] = useState([]);
    const [selectAll, setSelectAll] = useState(false);

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(15);

    // Modal States
    const [showBulkModal, setShowBulkModal] = useState(false);

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Auto-refresh states
    const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(true);
    const [autoRefreshing, setAutoRefreshing] = useState(false);
    const [lastUpdated, setLastUpdated] = useState(null);
    const [refreshCountdown, setRefreshCountdown] = useState(30);
    const refreshIntervalRef = useRef(null);
    const countdownIntervalRef = useRef(null);

    // Bulk Action State
    const [bulkAction, setBulkAction] = useState({
        status: 'absent',
        check_in_time: '',
        check_out_time: '',
        notes: '',
        check_in_location: '',
        check_out_location: ''
    });

    // Check if selected date is today
    const isToday = selectedDate === new Date().toISOString().split('T')[0];

    // Helper function to convert HH:MM to HH:MM:SS format
    const formatTimeForAPI = (timeString) => {
        if (!timeString || timeString === '') return '';

        // If already in HH:MM:SS format, return as is
        if (timeString.includes(':') && timeString.split(':').length === 3) {
            return timeString;
        }

        // If in HH:MM format, add :00 seconds
        if (timeString.includes(':') && timeString.split(':').length === 2) {
            return `${timeString}:00`;
        }

        return timeString;
    };

    // Auto-refresh helper functions
    const formatCountdownTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const startAutoRefresh = useCallback(() => {
        if (!autoRefreshEnabled) return;

        // Clear existing intervals
        if (refreshIntervalRef.current) {
            clearInterval(refreshIntervalRef.current);
        }
        if (countdownIntervalRef.current) {
            clearInterval(countdownIntervalRef.current);
        }

        // Reset countdown
        setRefreshCountdown(30);

        // Start countdown timer
        countdownIntervalRef.current = setInterval(() => {
            setRefreshCountdown(prev => {
                if (prev <= 1) {
                    return 30; // Reset for next cycle
                }
                return prev - 1;
            });
        }, 1000);

        // Start refresh interval (30 seconds)
        refreshIntervalRef.current = setInterval(() => {
            if (selectedCompany && selectedLocation && selectedDate && !submitting && !employeesLoading) {
                setAutoRefreshing(true);
                fetchEmployeesWithAttendance().finally(() => {
                    setAutoRefreshing(false);
                });
            }
        }, 30000);
    }, [autoRefreshEnabled, selectedCompany, selectedLocation, selectedDate, submitting, employeesLoading]);

    const stopAutoRefresh = useCallback(() => {
        if (refreshIntervalRef.current) {
            clearInterval(refreshIntervalRef.current);
            refreshIntervalRef.current = null;
        }
        if (countdownIntervalRef.current) {
            clearInterval(countdownIntervalRef.current);
            countdownIntervalRef.current = null;
        }
        setAutoRefreshing(false);
    }, []);

    const resetRefreshTimer = useCallback(() => {
        if (autoRefreshEnabled) {
            stopAutoRefresh();
            startAutoRefresh();
        }
    }, [autoRefreshEnabled, stopAutoRefresh, startAutoRefresh]);

    // API Functions
    const fetchInitialData = async () => {
        try {
            setLoading(true);
            // First fetch companies
            await fetchCompanies();
            // Then fetch all locations and departments for dropdowns
            await Promise.all([
                fetchAllLocations(),
                fetchAllDepartments()
            ]);
        } catch (error) {
            console.error('Error fetching initial data:', error);
            showAlert('Failed to load initial data', 'danger');
        } finally {
            setLoading(false);
        }
    };

    const fetchCompanies = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setCompanies(data);
                if (data.length > 0) {
                    setSelectedCompany(data[0].id.toString());
                }
            }
        } catch (error) {
            console.error('Error fetching companies:', error);
        }
    };

    const fetchAllDepartments = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-department/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setDepartments(data);
            }
        } catch (error) {
            console.error('Error fetching departments:', error);
            setDepartments([]);
        }
    };

    const fetchAllLocations = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setLocations(data);
            }
        } catch (error) {
            console.error('Error fetching locations:', error);
            setLocations([]);
        }
    };

    const fetchDepartmentsByCompany = async (companyId) => {
        // This is kept for backward compatibility but we use all departments for filtering
        return departments.filter(dept => dept && dept.company && dept.company.toString() === companyId);
    };

    const fetchLocationsByCompany = async (companyId) => {
        // This is kept for backward compatibility but we use all locations for filtering
        return locations.filter(location => location && location.company && location.company.toString() === companyId);
    };

    // Fetch employees and their attendance data using list_employees endpoint
    const fetchEmployeesWithAttendance = useCallback(async () => {
        if (!selectedCompany || !selectedLocation || !selectedDate) return;

        try {
            setEmployeesLoading(true);
            const params = new URLSearchParams({
                company_id: selectedCompany,
                location_id: selectedLocation, // Required by backend
                date: selectedDate,
            });

            // Add department filter if selected
            if (selectedDepartment) {
                params.append('department_id', selectedDepartment);
            }

            const response = await fetch(
                `${API_BASE_URL}/api/service_attendance/attendance-records/list-employees/?${params}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                }
            );

            if (response.ok) {
                const data = await response.json();
                const employees = data.employees || [];
                setAllEmployees(employees);

                // Transform employee data with attendance records
                const attendanceData = employees.map(employee => {
                    // Get department name
                    let departmentName = 'Not Assigned';
                    let departmentId = null;
                    if (employee.department?.id && departments.length > 0) {
                        const dept = departments.find(d => d.id === employee.department.id);
                        if (dept) {
                            departmentName = dept.name;
                            departmentId = dept.id;
                        }
                    }

                    // Get location name from API response
                    let locationName = 'Not Assigned';
                    let locationId = null;
                    if (data.location) {
                        locationName = data.location.name;
                        locationId = data.location.id;
                    }

                    // Check if employee has existing attendance record
                    const attendanceRecord = employee.attendance_record;
                    const hasExistingRecord = attendanceRecord && attendanceRecord.id;

                    let status = 'absent';
                    let checkInTime = '';
                    let checkOutTime = '';
                    let notes = '';
                    let checkInLocation = '';
                    let checkOutLocation = '';
                    let workhours = 0;
                    let overtimeHours = 0;
                    let recordId = null;

                    if (hasExistingRecord) {
                        status = attendanceRecord.status || 'absent';
                        checkInTime = attendanceRecord.check_in_time ?
                            new Date(attendanceRecord.check_in_time).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }) : '';
                        checkOutTime = attendanceRecord.check_out_time ?
                            new Date(attendanceRecord.check_out_time).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }) : '';
                        notes = attendanceRecord.notes || '';
                        checkInLocation = attendanceRecord.check_in_location || '';
                        checkOutLocation = attendanceRecord.check_out_location || '';
                        workhours = parseFloat(attendanceRecord.workhours || 0);
                        overtimeHours = parseFloat(attendanceRecord.overtime_hours || 0);
                        recordId = attendanceRecord.id;
                    }

                    return {
                        id: recordId,
                        employee_id: employee.employee_id,
                        employee_name: employee.full_name,
                        department: departmentName,
                        department_id: departmentId,
                        location: locationName,
                        location_id: locationId,
                        designation: employee.designation?.title || 'Not Assigned',
                        company: data.company?.name || 'Not Assigned',
                        selected: false,
                        status: status,
                        check_in_time: checkInTime,
                        check_out_time: checkOutTime,
                        notes: notes,
                        check_in_location: checkInLocation,
                        check_out_location: checkOutLocation,
                        workhours: workhours,
                        overtime_hours: overtimeHours,
                        existing_record: hasExistingRecord
                    };
                });

                setAttendanceData(attendanceData);
                setLastUpdated(new Date());
            } else {
                throw new Error('Failed to fetch employees and attendance data');
            }
        } catch (error) {
            console.error('Error fetching employees with attendance:', error);
            if (!autoRefreshing) { // Don't show error alerts during auto-refresh
                showAlert('Failed to fetch employees and attendance data', 'danger');
            }
        } finally {
            setEmployeesLoading(false);
        }
    }, [selectedCompany, selectedLocation, selectedDate, selectedDepartment, departments, autoRefreshing, API_BASE_URL, API_TOKEN]);

    const createManualAttendance = async () => {
        if (!selectedCompany || !selectedLocation || !selectedDate) {
            showAlert('Please select company, location and date', 'warning');
            return;
        }

        const selectedEmployees = filteredAttendanceData.filter(emp => emp.selected);
        if (selectedEmployees.length === 0) {
            showAlert('Please select at least one employee', 'warning');
            return;
        }

        try {
            setSubmitting(true);

            // Separate employees into those with existing records and those without
            const newRecords = selectedEmployees.filter(emp => !emp.existing_record);
            const existingRecords = selectedEmployees.filter(emp => emp.existing_record);

            let successCount = 0;
            let errorCount = 0;
            const allErrors = [];

            // Handle new records with bulk create
            if (newRecords.length > 0) {
                try {
                    const createRequestData = {
                        date: selectedDate,
                        company_id: selectedCompany,
                        location_id: selectedLocation,
                        department_id: selectedDepartment || null,
                        employees: newRecords.map(emp => ({
                            employee_id: emp.employee_id,
                            status: emp.status,
                            check_in_time: formatTimeForAPI(emp.check_in_time),
                            check_out_time: formatTimeForAPI(emp.check_out_time),
                            notes: emp.notes,
                            check_in_location: emp.check_in_location,
                            check_out_location: emp.check_out_location
                        }))
                    };

                    const createResponse = await fetch(
                        `${API_BASE_URL}/api/service_attendance/attendance-records/create-manual-attendance/`,
                        {
                            method: 'POST',
                            headers: {
                                'Authorization': `Bearer ${API_TOKEN}`,
                                'Content-Type': 'application/json',
                            },
                            body: JSON.stringify(createRequestData)
                        }
                    );

                    if (createResponse.ok) {
                        const createResult = await createResponse.json();
                        successCount += createResult.summary?.successful_creations || 0;
                        if (createResult.errors) {
                            allErrors.push(...createResult.errors);
                            errorCount += createResult.errors.length;
                        }
                    } else {
                        const error = await createResponse.json();
                        allErrors.push({ error: `Bulk create failed: ${error.detail}` });
                        errorCount += newRecords.length;
                    }
                } catch (error) {
                    console.error('Error creating new records:', error);
                    allErrors.push({ error: `Bulk create failed: ${error.message}` });
                    errorCount += newRecords.length;
                }
            }

            // Handle existing records with individual updates
            if (existingRecords.length > 0) {
                for (const emp of existingRecords) {
                    try {
                        const updateRequestData = {
                            employee_id: emp.employee_id,
                            date: selectedDate,
                            status: emp.status,
                            check_in_time: formatTimeForAPI(emp.check_in_time),
                            check_out_time: formatTimeForAPI(emp.check_out_time),
                            notes: emp.notes,
                            check_in_location: emp.check_in_location,
                            check_out_location: emp.check_out_location
                        };

                        const updateResponse = await fetch(
                            `${API_BASE_URL}/api/service_attendance/attendance-records/edit-manual-attendance/`,
                            {
                                method: 'PATCH',
                                headers: {
                                    'Authorization': `Bearer ${API_TOKEN}`,
                                    'Content-Type': 'application/json',
                                },
                                body: JSON.stringify(updateRequestData)
                            }
                        );

                        if (updateResponse.ok) {
                            successCount++;
                        } else {
                            const error = await updateResponse.json();
                            allErrors.push({
                                employee_id: emp.employee_id,
                                error: error.detail || 'Update failed'
                            });
                            errorCount++;
                        }
                    } catch (error) {
                        console.error(`Error updating record for employee ${emp.employee_id}:`, error);
                        allErrors.push({
                            employee_id: emp.employee_id,
                            error: error.message
                        });
                        errorCount++;
                    }
                }
            }

            // Show results
            const totalAttempted = selectedEmployees.length;

            if (successCount > 0) {
                const actionText = newRecords.length > 0 && existingRecords.length > 0
                    ? 'processed'
                    : newRecords.length > 0
                        ? 'created'
                        : 'updated';

                showAlert(
                    `Successfully ${actionText} ${successCount} attendance records${errorCount > 0 ? `, ${errorCount} errors occurred` : ''}`,
                    errorCount > 0 ? 'warning' : 'success'
                );

                // Reset selections and refresh data
                setAttendanceData(prev => prev.map(emp => ({ ...emp, selected: false })));
                setSelectAll(false);

                // Refresh the data to show updates
                fetchEmployeesWithAttendance();

                if (allErrors.length > 0) {
                    console.warn('Some records had errors:', allErrors);
                }
            } else {
                showAlert('No records were processed successfully. Check for errors.', 'danger');
                if (allErrors.length > 0) {
                    console.error('All operations failed:', allErrors);
                }
            }

        } catch (error) {
            console.error('Error processing attendance:', error);
            showAlert(`Failed to process attendance records: ${error.message}`, 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Helper Functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    // Initialize data loading
    useEffect(() => {
        fetchInitialData();
    }, []);

    // Company change handler
    useEffect(() => {
        if (selectedCompany) {
            fetchLocationsByCompany(selectedCompany);
            fetchDepartmentsByCompany(selectedCompany);
            setSelectedDepartment('');
            setAttendanceData([]);

            // Auto-select first location when company changes
            const companyLocations = locations.filter(location =>
                location && location.company && location.company.toString() === selectedCompany
            );
            if (companyLocations.length > 0) {
                setSelectedLocation(companyLocations[0].id.toString());
            } else {
                setSelectedLocation('');
            }
        } else {
            // Clear everything when no company is selected
            setSelectedLocation('');
            setSelectedDepartment('');
            setAttendanceData([]);
        }
    }, [selectedCompany, locations]);

    // Location change handler
    useEffect(() => {
        if (selectedLocation) {
            // Clear attendance data when location changes to prevent showing wrong data
            setAttendanceData([]);
        }
    }, [selectedLocation]);

    // Load employees and attendance data when all required filters are selected
    useEffect(() => {
        if (selectedCompany && selectedLocation && selectedDate) {
            fetchEmployeesWithAttendance();
            // Reset auto-refresh timer when filters change
            resetRefreshTimer();
        } else {
            // Clear data when required filters are not selected
            setAttendanceData([]);
            stopAutoRefresh();
        }
    }, [selectedCompany, selectedLocation, selectedDepartment, selectedDate]);

    // Start auto-refresh when component mounts and data is loaded
    useEffect(() => {
        if (!loading && selectedCompany && selectedLocation && selectedDate) {
            startAutoRefresh();
        }

        // Cleanup on unmount
        return () => {
            stopAutoRefresh();
        };
    }, [loading, selectedCompany, selectedLocation, selectedDate, startAutoRefresh, stopAutoRefresh]);

    // Pause auto-refresh during user actions
    useEffect(() => {
        if (submitting || employeesLoading) {
            stopAutoRefresh();
        } else if (autoRefreshEnabled && selectedCompany && selectedLocation && selectedDate) {
            startAutoRefresh();
        }
    }, [submitting, employeesLoading, autoRefreshEnabled, selectedCompany, selectedLocation, selectedDate, startAutoRefresh, stopAutoRefresh]);

    // Reset pagination when search or filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, selectedDepartment]);

    // Filter and search employees
    const filteredAttendanceData = useMemo(() => {
        let filtered = attendanceData;

        // Filter by department (employees are already filtered by location in backend)
        if (selectedDepartment) {
            filtered = filtered.filter(emp =>
                emp.department_id && emp.department_id.toString() === selectedDepartment
            );
        }

        // Filter by search term
        if (searchTerm.trim()) {
            const searchLower = searchTerm.toLowerCase().trim();
            filtered = filtered.filter(emp =>
                emp.employee_name?.toLowerCase().includes(searchLower) ||
                emp.employee_id?.toString().includes(searchTerm.trim())
            );
        }

        return filtered;
    }, [attendanceData, selectedDepartment, searchTerm]);

    // Pagination calculations
    const paginationData = useMemo(() => {
        const totalPages = Math.ceil(filteredAttendanceData.length / itemsPerPage);
        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;
        const currentRecords = filteredAttendanceData.slice(startIndex, endIndex);

        return { totalPages, startIndex, endIndex, currentRecords };
    }, [filteredAttendanceData, currentPage, itemsPerPage]);

    const handleSelectAll = (checked) => {
        setSelectAll(checked);
        setAttendanceData(prev => prev.map(emp => ({ ...emp, selected: checked })));
    };

    const handleEmployeeSelect = (employeeId, checked) => {
        setAttendanceData(prev =>
            prev.map(emp =>
                emp.employee_id === employeeId ? { ...emp, selected: checked } : emp
            )
        );

        // Update select all state
        const updatedData = attendanceData.map(emp =>
            emp.employee_id === employeeId ? { ...emp, selected: checked } : emp
        );
        setSelectAll(updatedData.every(emp => emp.selected));
    };

    const handleAttendanceUpdate = (employeeId, field, value) => {
        setAttendanceData(prev =>
            prev.map(emp => {
                if (emp.employee_id === employeeId) {
                    const updated = { ...emp, [field]: value };

                    // Calculate overtime when work hours are updated
                    if (field === 'check_in_time' || field === 'check_out_time') {
                        if (updated.check_in_time && updated.check_out_time) {
                            const checkIn = new Date(`2000-01-01T${updated.check_in_time}`);
                            const checkOut = new Date(`2000-01-01T${updated.check_out_time}`);
                            const diffMs = checkOut - checkIn;
                            const diffHours = diffMs / (1000 * 60 * 60);

                            if (diffHours > 0) {
                                updated.workhours = diffHours;
                                updated.overtime_hours = Math.max(0, diffHours - 8);
                            }
                        }
                    }

                    return updated;
                }
                return emp;
            })
        );
    };

    const handleBulkApply = () => {
        const selectedEmployees = attendanceData.filter(emp => emp.selected);
        if (selectedEmployees.length === 0) {
            showAlert('No employees selected for bulk action', 'warning');
            return;
        }

        setAttendanceData(prev =>
            prev.map(emp =>
                emp.selected ? {
                    ...emp,
                    status: bulkAction.status,
                    check_in_time: bulkAction.check_in_time,
                    check_out_time: bulkAction.check_out_time,
                    notes: bulkAction.notes,
                    check_in_location: bulkAction.check_in_location,
                    check_out_location: bulkAction.check_out_location
                } : emp
            )
        );

        // Reset bulk action form
        setBulkAction({
            status: 'absent',
            check_in_time: '',
            check_out_time: '',
            notes: '',
            check_in_location: '',
            check_out_location: ''
        });

        setShowBulkModal(false);
        showAlert(`Bulk changes applied to ${selectedEmployees.length} employee${selectedEmployees.length !== 1 ? 's' : ''}`, 'success');
    };

    const statusChoices = [
        { value: 'present', label: 'Present', color: 'success' },
        { value: 'absent', label: 'Absent', color: 'danger' },
        { value: 'late', label: 'Late', color: 'warning' },
        { value: 'half day', label: 'Half Day', color: 'info' },
        { value: 'on leave', label: 'On Leave', color: 'secondary' }
    ];

    const getStatusColor = (status) => {
        const statusObj = statusChoices.find(s => s.value === status);
        return statusObj ? statusObj.color : 'light';
    };

    // Get current operation mode
    const hasAnyExistingRecords = attendanceData.some(emp => emp.existing_record);
    const operationMode = hasAnyExistingRecords ? 'update' : 'create';
    const selectedEmployeesCount = filteredAttendanceData.filter(emp => emp.selected).length;

    if (loading) {
        return (
            <>
                <PageTitle subName="Attendance Management" title="Manual Attendance" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading system data...</p>
                                <div className="d-flex justify-content-center gap-3 mt-3">
                                    <Badge bg="primary">Companies</Badge>
                                    <Badge bg="primary">Locations</Badge>
                                    <Badge bg="primary">Departments</Badge>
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
            <PageTitle subName="Attendance Management" title="Manual Attendance" />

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

            {/* Main Content */}
            <Row>
                <Col xl={12}>
                    <Card>
                        <CardHeader className="border-bottom">
                            <div className="d-flex justify-content-between align-items-center mb-3">
                                <CardTitle as={'h4'} className="mb-0">
                                    Manual Attendance Management
                                    {selectedEmployeesCount > 0 && (
                                        <Badge bg="primary" className="ms-2">
                                            {selectedEmployeesCount} Selected
                                        </Badge>
                                    )}
                                    {hasAnyExistingRecords && (
                                        <Badge bg="warning" className="ms-2">
                                            Update Mode
                                        </Badge>
                                    )}
                                </CardTitle>
                                <div className="d-flex gap-2">
                                    <Button
                                        variant="outline-secondary"
                                        size="sm"
                                        as={Link}
                                        href="/attendance/record-attendance"
                                    >
                                        <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                                        Back to Records
                                    </Button>

                                    {/* Auto-refresh toggle */}
                                    {/* <Button
                                        variant={autoRefreshEnabled ? "outline-success" : "outline-secondary"}
                                        size="sm"
                                        onClick={() => setAutoRefreshEnabled(!autoRefreshEnabled)}
                                        title={autoRefreshEnabled ? "Disable auto-refresh" : "Enable auto-refresh"}
                                    >
                                        <IconifyIcon
                                            icon={autoRefreshEnabled ? "solar:refresh-broken" : "solar:pause-broken"}
                                            className="me-1"
                                        />
                                        Auto-refresh
                                    </Button> */}

                                    {/* Manual refresh button */}
                                    {selectedCompany && selectedLocation && selectedDate && (
                                        <Button
                                            variant="outline-primary"
                                            size="sm"
                                            onClick={() => {
                                                fetchEmployeesWithAttendance();
                                                resetRefreshTimer();
                                            }}
                                            disabled={employeesLoading || submitting}
                                            title="Refresh now"
                                        >
                                            {employeesLoading ? (
                                                <Spinner animation="border" size="sm" />
                                            ) : (
                                                <IconifyIcon icon="solar:refresh-broken" />
                                            )} Refresh now
                                        </Button>
                                    )}

                                    {selectedEmployeesCount > 1 && (
                                        <Button
                                            variant="outline-info"
                                            size="sm"
                                            onClick={() => setShowBulkModal(true)}
                                            disabled={submitting}
                                        >
                                            <IconifyIcon icon="solar:layers-broken" className="me-1" />
                                            Bulk Actions
                                        </Button>
                                    )}
                                    {selectedEmployeesCount > 0 && (
                                        <Button
                                            variant="primary"
                                            size="sm"
                                            onClick={createManualAttendance}
                                            disabled={submitting}
                                        >
                                            {submitting ? (
                                                <>
                                                    <Spinner animation="border" size="sm" className="me-1" />
                                                    {operationMode === 'create' ? 'Creating...' : 'Updating...'}
                                                </>
                                            ) : (
                                                <>
                                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                                    {operationMode === 'create' ? 'Create Attendance' : 'Update Attendance'}
                                                </>
                                            )}
                                        </Button>
                                    )}
                                </div>
                            </div>

                            {/* Filters */}
                            <Row className="g-3">
                                <Col md={2}>
                                    <Form.Group>
                                        <Form.Label className="small">Date <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="date"
                                            value={selectedDate}
                                            onChange={(e) => setSelectedDate(e.target.value)}
                                            max={new Date().toISOString().split('T')[0]}
                                        />
                                        {hasAnyExistingRecords && (
                                            <small className="text-warning">
                                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                                Update mode: Modifying existing records
                                            </small>
                                        )}
                                    </Form.Group>
                                </Col>
                                <Col md={2}>
                                    <Form.Group>
                                        <Form.Label className="small">Company <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            value={selectedCompany}
                                            onChange={(e) => setSelectedCompany(e.target.value)}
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
                                        <Form.Label className="small">Location <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            value={selectedLocation}
                                            onChange={(e) => setSelectedLocation(e.target.value)}
                                            disabled={!selectedCompany}
                                        >
                                            <option value="">
                                                {selectedCompany ? 'Select Location' : 'Select Company First'}
                                            </option>
                                            {locations
                                                .filter(location => !selectedCompany || location.company.toString() === selectedCompany)
                                                .map(location => (
                                                    <option key={location.id} value={location.id}>
                                                        {location.name}
                                                    </option>
                                                ))}
                                        </Form.Select>
                                        {selectedCompany && !selectedLocation && (
                                            <small className="text-primary">
                                                <IconifyIcon icon="solar:arrow-up-broken" className="me-1" />
                                                Please select a location to continue
                                            </small>
                                        )}
                                    </Form.Group>
                                </Col>
                                <Col md={2}>
                                    <Form.Group>
                                        <Form.Label className="small">Department</Form.Label>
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
                                <Col md={4}>
                                    <Form.Group>
                                        <Form.Label className="small">Search</Form.Label>
                                        <InputGroup>
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-broken" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search by name or employee ID..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Form.Group>
                                </Col>
                            </Row>

                            {/* Filter Summary */}
                            {selectedCompany && selectedLocation && (
                                <div className="mt-3">
                                    <div className="d-flex justify-content-between align-items-center">
                                        <small className="text-muted">
                                            <strong>Selected:</strong> Company: {companies.find(c => c.id.toString() === selectedCompany)?.name || 'Unknown'}
                                            {' • Location: '}{locations.find(l => l.id.toString() === selectedLocation)?.name || 'Unknown'}
                                            {selectedDepartment && (
                                                <span> • Department Filter: {departments.find(d => d.id.toString() === selectedDepartment)?.name || 'Unknown'}</span>
                                            )}
                                            {searchTerm && <span> • Search: "{searchTerm}"</span>}
                                            <span> • Showing {filteredAttendanceData.length} employee{filteredAttendanceData.length !== 1 ? 's' : ''}</span>
                                            {lastUpdated && (
                                                <span> • Last updated: {lastUpdated.toLocaleTimeString('en-US', { hour12: true, hour: '2-digit', minute: '2-digit' })}</span>
                                            )}
                                        </small>

                                        {/* Auto-refresh status */}
                                        <div className="d-flex align-items-center gap-2">
                                            {autoRefreshEnabled && selectedCompany && selectedLocation && selectedDate && (
                                                <>
                                                    {autoRefreshing && (
                                                        <small className="text-primary d-flex align-items-center">
                                                            <Spinner animation="border" size="sm" className="me-2" style={{ width: '12px', height: '12px' }} />
                                                            Auto-refreshing...
                                                        </small>
                                                    )}
                                                    {!autoRefreshing && (
                                                        <small className="text-success d-flex align-items-center">
                                                            <IconifyIcon icon="solar:clock-circle-broken" className="me-1" />
                                                            Next refresh: {formatCountdownTime(refreshCountdown)}
                                                        </small>
                                                    )}
                                                </>
                                            )}

                                            {!autoRefreshEnabled && (
                                                <small className="text-muted">
                                                    <IconifyIcon icon="solar:pause-broken" className="me-1" />
                                                    Auto-refresh disabled
                                                </small>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Instructions */}
                            {selectedCompany && selectedLocation && (
                                <div className="mt-3">
                                    <div className="bg-light rounded p-3">
                                        <h6 className="mb-2">
                                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                            Instructions
                                        </h6>
                                        <small className="text-muted">
                                            1. Use department filter and search to find specific employees<br />
                                            2. Select employees by checking the boxes<br />
                                            3. Edit attendance details directly in the table or use bulk actions<br />
                                            4. Review all entries before clicking "{operationMode === 'create' ? 'Create' : 'Update'} Attendance"<br />
                                            {operationMode === 'create' ?
                                                '5. Default status is "Absent" - update as needed' :
                                                '5. You are modifying existing attendance records'
                                            }
                                        </small>
                                    </div>
                                </div>
                            )}
                        </CardHeader>

                        <CardBody className="p-0">
                            {!selectedCompany || !selectedLocation ? (
                                <div className="text-center py-5">
                                    <IconifyIcon icon="solar:buildings-broken" className="fs-48 text-primary mb-3" />
                                    <h5 className="text-primary">Setup Required</h5>
                                    <p className="text-muted mb-3">
                                        Please select both company and location to load employees.
                                    </p>
                                    <div className="d-flex justify-content-center gap-3">
                                        <Badge bg={selectedCompany ? 'success' : 'secondary'}>
                                            Company {selectedCompany ? '✓' : 'Required'}
                                        </Badge>
                                        <Badge bg={selectedLocation ? 'success' : 'secondary'}>
                                            Location {selectedLocation ? '✓' : 'Required'}
                                        </Badge>
                                    </div>
                                </div>
                            ) : employeesLoading ? (
                                <div className="text-center py-5">
                                    <Spinner animation="border" variant="primary" />
                                    <p className="mt-2">
                                        {autoRefreshing ? 'Auto-refreshing data...' : 'Loading employees and attendance data...'}
                                    </p>
                                    {autoRefreshing && (
                                        <small className="text-muted">
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Scheduled refresh in progress
                                        </small>
                                    )}
                                </div>
                            ) : filteredAttendanceData.length === 0 ? (
                                <div className="text-center py-5">
                                    <IconifyIcon icon="solar:users-group-broken" className="fs-48 text-muted mb-3" />
                                    <h5 className="text-muted">
                                        {attendanceData.length === 0 ?
                                            'No Employees Found' :
                                            'No Matching Results'
                                        }
                                    </h5>
                                    <p className="text-muted mb-3">
                                        {attendanceData.length === 0 ?
                                            'No employees found for the selected company and filters.' :
                                            'No employees match your current filters. Try adjusting your search criteria.'
                                        }
                                    </p>
                                </div>
                            ) : (
                                <div className="table-responsive">
                                    <Table className="align-middle text-nowrap table-hover mb-0">
                                        <thead className="bg-light-subtle">
                                            <tr>
                                                <th style={{ width: '40px' }}>
                                                    <Form.Check
                                                        type="checkbox"
                                                        checked={selectAll}
                                                        onChange={(e) => handleSelectAll(e.target.checked)}
                                                    />
                                                </th>
                                                <th style={{ width: '50px' }}>#</th>
                                                <th>Employee</th>
                                                <th>Department & Location</th>
                                                <th style={{ width: '120px' }}>Status</th>
                                                <th style={{ width: '100px' }}>Check In</th>
                                                <th style={{ width: '100px' }}>Check Out</th>
                                                <th style={{ width: '120px' }}>Check In Location</th>
                                                <th style={{ width: '120px' }}>Check Out Location</th>
                                                <th style={{ width: '80px' }}>Hours</th>
                                                <th style={{ width: '80px' }}>Overtime</th>
                                                <th style={{ width: '150px' }}>Notes</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {paginationData.currentRecords.map((employee, idx) => (
                                                <tr key={employee.employee_id}>
                                                    <td>
                                                        <Form.Check
                                                            type="checkbox"
                                                            checked={employee.selected}
                                                            onChange={(e) => handleEmployeeSelect(employee.employee_id, e.target.checked)}
                                                        />
                                                    </td>
                                                    <td>{paginationData.startIndex + idx + 1}</td>
                                                    <td>
                                                        <div className="d-flex align-items-center">
                                                            <div className="avatar-sm bg-light rounded-circle d-flex align-items-center justify-content-center me-2">
                                                                <IconifyIcon icon="solar:user-broken" className="text-muted" />
                                                            </div>
                                                            <div>
                                                                <span className="fw-medium">{employee.employee_name}</span>
                                                                <br />
                                                                <small className="text-muted">ID: {employee.employee_id}</small>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <div>
                                                            <div className="fw-medium text-primary">{employee.department}</div>
                                                            <small className="text-muted">{employee.location}</small>
                                                            <br />
                                                            <small className="text-muted">{employee.designation}</small>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <Form.Select
                                                            size="sm"
                                                            value={employee.status}
                                                            onChange={(e) => handleAttendanceUpdate(employee.employee_id, 'status', e.target.value)}
                                                        >
                                                            {statusChoices.map(status => (
                                                                <option key={status.value} value={status.value}>
                                                                    {status.label}
                                                                </option>
                                                            ))}
                                                        </Form.Select>
                                                    </td>
                                                    <td>
                                                        <Form.Control
                                                            type="time"
                                                            size="sm"
                                                            value={employee.check_in_time}
                                                            onChange={(e) => handleAttendanceUpdate(employee.employee_id, 'check_in_time', e.target.value)}
                                                        />
                                                    </td>
                                                    <td>
                                                        <Form.Control
                                                            type="time"
                                                            size="sm"
                                                            value={employee.check_out_time}
                                                            onChange={(e) => handleAttendanceUpdate(employee.employee_id, 'check_out_time', e.target.value)}
                                                        />
                                                    </td>
                                                    <td>
                                                        <Form.Control
                                                            type="text"
                                                            size="sm"
                                                            placeholder="Location..."
                                                            value={employee.check_in_location}
                                                            onChange={(e) => handleAttendanceUpdate(employee.employee_id, 'check_in_location', e.target.value)}
                                                        />
                                                    </td>
                                                    <td>
                                                        <Form.Control
                                                            type="text"
                                                            size="sm"
                                                            placeholder="Location..."
                                                            value={employee.check_out_location}
                                                            onChange={(e) => handleAttendanceUpdate(employee.employee_id, 'check_out_location', e.target.value)}
                                                        />
                                                    </td>
                                                    <td>
                                                        <Badge bg="info" className="fs-12">
                                                            {employee.workhours ? `${employee.workhours.toFixed(1)}h` : '--'}
                                                        </Badge>
                                                    </td>
                                                    <td>
                                                        <Badge bg={employee.overtime_hours > 0 ? "warning" : "secondary"} className="fs-12">
                                                            {employee.overtime_hours ? `${employee.overtime_hours.toFixed(1)}h` : '0h'}
                                                        </Badge>
                                                    </td>
                                                    <td>
                                                        <Form.Control
                                                            type="text"
                                                            size="sm"
                                                            placeholder="Notes..."
                                                            value={employee.notes}
                                                            onChange={(e) => handleAttendanceUpdate(employee.employee_id, 'notes', e.target.value)}
                                                        />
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
                                        Showing {paginationData.startIndex + 1} to {Math.min(paginationData.endIndex, filteredAttendanceData.length)} of {filteredAttendanceData.length} employees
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

            {/* Bulk Actions Modal */}
            <Modal
                show={showBulkModal}
                onHide={() => !submitting && setShowBulkModal(false)}
                centered
                backdrop={submitting ? 'static' : true}
                keyboard={!submitting}
            >
                <Modal.Header closeButton={!submitting}>
                    <Modal.Title>
                        <IconifyIcon icon="solar:layers-broken" className="me-2" />
                        Bulk Actions
                        {submitting && (
                            <Badge bg="primary" className="ms-2">
                                Processing...
                            </Badge>
                        )}
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <p className="mb-3">
                        Apply the following changes to <strong>{selectedEmployeesCount} selected employees</strong>:
                    </p>

                    <Alert variant="info" className="mb-3">
                        <small>
                            <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                            These changes will be saved to the database immediately. New attendance records will be created and existing records will be updated.
                        </small>
                    </Alert>

                    <Form>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Status</Form.Label>
                                    <Form.Select
                                        value={bulkAction.status}
                                        onChange={(e) => setBulkAction(prev => ({ ...prev, status: e.target.value }))}
                                        disabled={submitting}
                                    >
                                        {statusChoices.map(status => (
                                            <option key={status.value} value={status.value}>
                                                {status.label}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Notes</Form.Label>
                                    <Form.Control
                                        type="text"
                                        placeholder="Bulk attendance notes..."
                                        value={bulkAction.notes}
                                        onChange={(e) => setBulkAction(prev => ({ ...prev, notes: e.target.value }))}
                                        disabled={submitting}
                                    />
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Check In Time</Form.Label>
                                    <Form.Control
                                        type="time"
                                        value={bulkAction.check_in_time}
                                        onChange={(e) => setBulkAction(prev => ({ ...prev, check_in_time: e.target.value }))}
                                        disabled={submitting}
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Check Out Time</Form.Label>
                                    <Form.Control
                                        type="time"
                                        value={bulkAction.check_out_time}
                                        onChange={(e) => setBulkAction(prev => ({ ...prev, check_out_time: e.target.value }))}
                                        disabled={submitting}
                                    />
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Check In Location</Form.Label>
                                    <Form.Control
                                        type="text"
                                        placeholder="Check in location..."
                                        value={bulkAction.check_in_location}
                                        onChange={(e) => setBulkAction(prev => ({ ...prev, check_in_location: e.target.value }))}
                                        disabled={submitting}
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Check Out Location</Form.Label>
                                    <Form.Control
                                        type="text"
                                        placeholder="Check out location..."
                                        value={bulkAction.check_out_location}
                                        onChange={(e) => setBulkAction(prev => ({ ...prev, check_out_location: e.target.value }))}
                                        disabled={submitting}
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                    </Form>
                </Modal.Body>
                <Modal.Footer>
                    <Button
                        variant="secondary"
                        onClick={() => setShowBulkModal(false)}
                        disabled={submitting}
                    >
                        Cancel
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleBulkApply}
                        disabled={submitting || selectedEmployeesCount === 0}
                    >
                        {submitting ? (
                            <>
                                <Spinner animation="border" size="sm" className="me-1" />
                                Processing...
                            </>
                        ) : (
                            <>
                                <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                Apply to {selectedEmployeesCount} Employees
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>
        </>
    );
};

export default ManualAttendancePage;