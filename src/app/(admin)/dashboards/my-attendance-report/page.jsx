'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Card, CardBody, CardHeader, CardTitle, Col, Row, Alert, Button, Badge, Form, Modal, Table, Spinner, Dropdown } from 'react-bootstrap';
import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import BaseURL from '@/components/BaseURL';
import { useProfileDetails } from '@/hooks/useProfileDetails';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement,
} from 'chart.js';
import { secureTokenManager } from '@/utils/secureTokenManager';

// Register Chart.js components
ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement
);

const EmployeeAttendanceReportPage = () => {
    // Use profile details hook
    const {
        userData: profileData,
        userLoading,
        userError,
        hasError
    } = useProfileDetails();

    // ✅ PERMISSIONS: Hook for employee attendance report permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('my-attendance-report', ['view', 'export']);

    // ✅ PERMISSIONS: UI permissions object
    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canExport: hasPermission('export'),
        canManage: hasAnyPermission(),
        isReadOnly: hasPermission('view') && !hasPermission('export'),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // State management
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [attendanceData, setAttendanceData] = useState(null);
    const [currentDayData, setCurrentDayData] = useState(null);
    const [downloadLoading, setDownloadLoading] = useState(false);
    const [showDownloadModal, setShowDownloadModal] = useState(false);

    // Individual loading states for better UX
    const [sectionLoading, setSectionLoading] = useState({
        currentDay: false,
        summary: false,
        charts: false,
        records: false,
        initial: true
    });

    // Filter states
    const [selectedPeriod, setSelectedPeriod] = useState('monthly');
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [downloadFormat, setDownloadFormat] = useState('excel');
    const [downloadPeriod, setDownloadPeriod] = useState('monthly');

    const [recordsFilter, setRecordsFilter] = useState({
        search: '',
        status: '',
        method: '',
        location: '',
        regularized: ''
    });
    const [showNotesModal, setShowNotesModal] = useState(false);
    const [selectedNotes, setSelectedNotes] = useState('');

    // Current report period (only updates when report is actually fetched)
    const [currentReportPeriod, setCurrentReportPeriod] = useState('monthly');

    // Helper function to update section loading states
    const updateSectionLoading = useCallback((section, isLoading) => {
        setSectionLoading(prev => ({ ...prev, [section]: isLoading }));
    }, []);

    // Helper function to check if any section is loading
    const isAnySectionLoading = useMemo(() => {
        return Object.values(sectionLoading).some(loading => loading);
    }, [sectionLoading]);

    // API Configuration
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // Period options
    const periodOptions = [
        { value: 'daily', label: 'Daily', icon: 'solar:calendar-broken' },
        { value: 'weekly', label: 'Weekly', icon: 'solar:calendar-linear' },
        { value: 'monthly', label: 'Monthly', icon: 'solar:document-text-broken' },
        { value: 'yearly', label: 'Yearly', icon: 'solar:archive-broken' }
    ];

    // Format options for download
    const formatOptions = [
        { value: 'excel', label: 'Excel (.xlsx)', icon: 'solar:file-excel-broken' },
        { value: 'pdf', label: 'PDF (.pdf)', icon: 'solar:file-broken' }
    ];

    const formatDateTime = (dateTimeString) => {
        if (!dateTimeString) return '--:--';
        try {
            const date = new Date(dateTimeString);
            return date.toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: true
            });
        } catch {
            return dateTimeString;
        }
    };

    const filteredRecords = useMemo(() => {
        if (!attendanceData?.records) return [];

        return attendanceData.records.filter(record => {
            const searchLower = recordsFilter.search.toLowerCase();
            const matchesSearch = !recordsFilter.search ||
                record.date.toLowerCase().includes(searchLower) ||
                (record.employee_name && record.employee_name.toLowerCase().includes(searchLower)) ||
                record.status.toLowerCase().includes(searchLower) ||
                (record.notes && record.notes.toLowerCase().includes(searchLower));

            const matchesStatus = !recordsFilter.status || record.status === recordsFilter.status;
            const matchesMethod = !recordsFilter.method ||
                record.check_in_method === recordsFilter.method ||
                record.check_out_method === recordsFilter.method;
            const matchesLocation = !recordsFilter.location ||
                record.check_in_location === recordsFilter.location ||
                record.check_out_location === recordsFilter.location;
            const matchesRegularized = !recordsFilter.regularized ||
                (recordsFilter.regularized === 'yes' && record.is_regularized) ||
                (recordsFilter.regularized === 'no' && !record.is_regularized);

            return matchesSearch && matchesStatus && matchesMethod && matchesLocation && matchesRegularized;
        });
    }, [attendanceData?.records, recordsFilter]);

    // Function to handle filter changes:
    const handleFilterChange = (key, value) => {
        setRecordsFilter(prev => ({ ...prev, [key]: value }));
    };

    // Function to clear all filters:
    const clearAllFilters = () => {
        setRecordsFilter({
            search: '',
            status: '',
            method: '',
            location: '',
            regularized: ''
        });
    };

    // Function to show notes modal:
    const showFullNotes = (notes, date) => {
        setSelectedNotes(notes || 'No notes available');
        setSelectedDate(date);
        setShowNotesModal(true);
    };

    // Get unique values for filter dropdowns:
    const filterOptions = useMemo(() => {
        if (!attendanceData?.records) return { statuses: [], methods: [], locations: [] };

        const statuses = [...new Set(attendanceData.records.map(r => r.status))].filter(Boolean);
        const methods = [...new Set([
            ...attendanceData.records.map(r => r.check_in_method),
            ...attendanceData.records.map(r => r.check_out_method)
        ])].filter(Boolean);
        const locations = [...new Set([
            ...attendanceData.records.map(r => r.check_in_location),
            ...attendanceData.records.map(r => r.check_out_location)
        ])].filter(Boolean);

        return { statuses, methods, locations };
    }, [attendanceData?.records]);

    // Fetch current day data with section-specific loading
    const fetchCurrentDayData = useCallback(async () => {
        try {
            updateSectionLoading('currentDay', true);

            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`
            };

            if (!profileData?.employee_id) {
                return;
            }

            const today = new Date().toISOString().split('T')[0];
            const params = new URLSearchParams({
                period: 'daily',
                date: today
            });

            const response = await fetch(`${API_BASE_URL}/api/employee/employees/my-attendance-record/?${params}`, {
                method: 'GET',
                headers: headers
            });

            if (response.ok) {
                const data = await response.json();
                if (data.records && data.records.length > 0) {
                    setCurrentDayData(data.records[0]);
                }
            }
        } catch (error) {
            console.error('Error fetching current day data:', error);
        } finally {
            updateSectionLoading('currentDay', false);
        }
    }, [API_BASE_URL, API_TOKEN, profileData?.employee_id, updateSectionLoading]);

    // Fetch attendance data with section-specific loading
    const fetchAttendanceData = useCallback(async (period, date) => {
        try {
            // Start loading for all sections
            updateSectionLoading('summary', true);
            updateSectionLoading('charts', true);
            updateSectionLoading('records', true);
            setError(null);

            // Update current report period when actually fetching data
            setCurrentReportPeriod(period);

            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`
            };

            if (!profileData?.employee_id) {
                console.warn('No employee ID available for attendance fetch');
                updateSectionLoading('summary', false);
                updateSectionLoading('charts', false);
                updateSectionLoading('records', false);
                return;
            }

            const params = new URLSearchParams({
                period: period,
                date: date
            });

            const response = await fetch(`${API_BASE_URL}/api/employee/employees/my-attendance-record/?${params}`, {
                method: 'GET',
                headers: headers
            });

            if (!response.ok) {
                throw new Error(`Failed to fetch attendance data: ${response.status}`);
            }

            const data = await response.json();
            setAttendanceData(data);

        } catch (error) {
            console.error('Error fetching attendance data:', error);
            setError(error.message);
        } finally {
            // Stop loading for all sections
            updateSectionLoading('summary', false);
            updateSectionLoading('charts', false);
            updateSectionLoading('records', false);
        }
    }, [API_BASE_URL, API_TOKEN, profileData?.employee_id, updateSectionLoading]);

    // ✅ PERMISSIONS: Protected download function
    const downloadAttendanceReport = useCallback(async () => {
        if (!uiPermissions.canExport) {
            setError('You do not have permission to export attendance reports');
            return;
        }

        try {
            setDownloadLoading(true);

            const headers = {
                'Authorization': `Bearer ${API_TOKEN}`
            };

            if (!profileData?.employee_id) {
                throw new Error('No employee ID available');
            }

            const params = new URLSearchParams({
                period: downloadPeriod,
                date: selectedDate,
                format: downloadFormat
            });

            const response = await fetch(`${API_BASE_URL}/api/employee/employees/download-attendance-report/?${params}`, {
                method: 'GET',
                headers: headers
            });

            if (!response.ok) {
                // Try to parse error response as JSON
                let errorMessage = `Download failed with status: ${response.status}`;
                try {
                    const errorData = await response.json();
                    if (errorData.detail) {
                        errorMessage = errorData.detail;
                    } else if (errorData.error) {
                        errorMessage = errorData.error;
                    } else if (typeof errorData === 'string') {
                        errorMessage = errorData;
                    }
                } catch (jsonError) {
                    // If not JSON, use status text or default message
                    errorMessage = response.statusText || errorMessage;
                }
                throw new Error(errorMessage);
            }

            // Check if response is JSON (error) or file (success)
            const contentType = response.headers.get('Content-Type');
            if (contentType && contentType.includes('application/json')) {
                // This is likely an error response in JSON format
                const errorData = await response.json();
                let errorMessage = 'Download failed';
                if (errorData.detail) {
                    errorMessage = errorData.detail;
                } else if (errorData.error) {
                    errorMessage = errorData.error;
                } else if (typeof errorData === 'string') {
                    errorMessage = errorData;
                }
                throw new Error(errorMessage);
            }

            // Extract filename from Content-Disposition header (only for file responses)
            let filename = null;
            const contentDisposition = response.headers.get('Content-Disposition');

            if (contentDisposition) {
                // Handle both quoted and unquoted filenames
                // Pattern matches: filename="example.xlsx" or filename=example.xlsx
                const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
                if (filenameMatch && filenameMatch[1]) {
                    // Remove quotes if present
                    filename = filenameMatch[1].replace(/['"]/g, '');
                }
            }

            // Fallback filename if extraction fails (this should rarely happen)
            if (!filename) {
                const fileExtensions = {
                    'excel': 'xlsx',
                    'pdf': 'pdf'
                };
                filename = `attendance_report_${downloadPeriod}_${selectedDate}.${fileExtensions[downloadFormat]}`;
                console.warn('Could not extract filename from response, using fallback:', filename);
            }

            console.log('Using filename from backend:', filename);

            // Download file (only proceed if we have a valid file response)
            const blob = await response.blob();

            // Additional check: ensure we have actual file content
            if (blob.size === 0) {
                throw new Error('Downloaded file is empty. No data available for the selected period.');
            }

            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();

            // Cleanup
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);

            setShowDownloadModal(false);

            // Optional: Show success message
            console.log(`Successfully downloaded: ${filename}`);

        } catch (error) {
            console.error('Error downloading report:', error);
            setError(`Download failed: ${error.message}`);
        } finally {
            setDownloadLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, profileData?.employee_id, downloadPeriod, downloadFormat, selectedDate, uiPermissions.canExport]);

    // Create a separate function for initial data loading:
    const loadInitialData = useCallback(async () => {
        if (!userLoading && !permissionsLoading && uiPermissions.canView && profileData?.employee_id) {
            updateSectionLoading('initial', true);
            await fetchCurrentDayData();
            updateSectionLoading('initial', false);
        } else if (!userLoading && !permissionsLoading && !uiPermissions.canView) {
            console.log('❌ User does not have view permission for attendance reports');
            updateSectionLoading('initial', false);
        }
    }, [userLoading, permissionsLoading, uiPermissions.canView, profileData?.employee_id, fetchCurrentDayData, updateSectionLoading]);

    useEffect(() => {
        loadInitialData();
    }, [loadInitialData]);

    // Manual update function for button click
    const handleUpdateReport = useCallback(async () => {
        if (!profileData?.employee_id) {
            setError('Employee ID not available');
            return;
        }

        // Call APIs with current filter values
        await fetchAttendanceData(selectedPeriod, selectedDate);

        // Also refresh current day data if it's not a daily report for today
        const today = new Date().toISOString().split('T')[0];
        if (selectedPeriod !== 'daily' || selectedDate !== today) {
            await fetchCurrentDayData();
        }
    }, [profileData?.employee_id, selectedPeriod, selectedDate, fetchAttendanceData, fetchCurrentDayData]);

    // Handle filter changes
    const handlePeriodChange = (period) => {
        setSelectedPeriod(period);
    };

    const handleDateChange = (date) => {
        setSelectedDate(date);
    };

    // Format time for display
    const formatTime = (timeString) => {
        if (!timeString) return '--:--';
        try {
            // Check if it's a full ISO datetime string (contains 'T' and possibly timezone)
            if (timeString.includes('T')) {
                // It's a full datetime, parse it directly
                return new Date(timeString).toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true
                });
            } else {
                // It's just a time string, use the original logic
                return new Date(`2000-01-01T${timeString}`).toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true
                });
            }
        } catch {
            return timeString;
        }
    };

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

    // Format date for display
    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    // Get status badge variant
    const getStatusBadgeVariant = (status) => {
        switch (status?.toLowerCase()) {
            case 'present':
                return 'success';
            case 'absent':
                return 'danger';
            case 'late':
                return 'warning';
            case 'half day':
                return 'info';
            case 'on leave':
                return 'secondary';
            default:
                return 'light';
        }
    };

    // Generate chart data for attendance trends
    const generateChartData = useMemo(() => {
        if (!attendanceData?.records) return null;

        const records = attendanceData.records;

        if (currentReportPeriod === 'yearly') {
            // Group by months for yearly view
            const monthlyData = {};
            records.forEach(record => {
                const month = new Date(record.date).toLocaleDateString('en-US', { month: 'short' });
                if (!monthlyData[month]) {
                    monthlyData[month] = { present: 0, absent: 0, late: 0, total: 0 };
                }
                monthlyData[month][record.status] = (monthlyData[month][record.status] || 0) + 1;
                monthlyData[month].total += 1;
            });

            const labels = Object.keys(monthlyData);
            const presentData = labels.map(label => monthlyData[label].present || 0);
            const absentData = labels.map(label => monthlyData[label].absent || 0);
            const lateData = labels.map(label => monthlyData[label].late || 0);

            return {
                labels,
                datasets: [
                    {
                        label: 'Present',
                        data: presentData,
                        backgroundColor: 'rgba(40, 167, 69, 0.8)',
                        borderColor: '#28a745',
                        borderWidth: 2
                    },
                    {
                        label: 'Late',
                        data: lateData,
                        backgroundColor: 'rgba(255, 193, 7, 0.8)',
                        borderColor: '#ffc107',
                        borderWidth: 2
                    },
                    {
                        label: 'Absent',
                        data: absentData,
                        backgroundColor: 'rgba(220, 53, 69, 0.8)',
                        borderColor: '#dc3545',
                        borderWidth: 2
                    }
                ]
            };
        } else {
            // Daily data for monthly/weekly view
            const labels = records.map(record =>
                new Date(record.date).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric'
                })
            );

            const workHours = records.map(record => parseFloat(record.workhours) || 0);
            const statusColors = records.map(record => {
                switch (record.status) {
                    case 'present': return 'rgba(40, 167, 69, 0.8)';
                    case 'late': return 'rgba(255, 193, 7, 0.8)';
                    case 'absent': return 'rgba(220, 53, 69, 0.8)';
                    default: return 'rgba(108, 117, 125, 0.8)';
                }
            });

            return {
                labels,
                datasets: [
                    {
                        label: 'Work Hours',
                        data: workHours,
                        backgroundColor: statusColors,
                        borderColor: '#007bff',
                        borderWidth: 2,
                        type: 'bar'
                    }
                ]
            };
        }
    }, [attendanceData, currentReportPeriod]);

    // Generate status distribution chart
    const generateStatusChart = useMemo(() => {
        if (!attendanceData?.summary) return null;

        const summary = attendanceData.summary;
        const data = [
            summary.present_days || 0,
            summary.late_days || 0,
            summary.absent_days || 0,
            summary.leave_days || 0
        ];

        const labels = ['Present', 'Late', 'Absent', 'On Leave'];
        const colors = [
            '#28a745',
            '#ffc107',
            '#dc3545',
            '#6c757d'
        ];

        return {
            labels,
            datasets: [{
                data,
                backgroundColor: colors,
                borderColor: colors,
                borderWidth: 2
            }]
        };
    }, [attendanceData]);

    // Auto-fetch data when filters change
    useEffect(() => {
        if (!userLoading && !permissionsLoading && uiPermissions.canView && profileData?.employee_id && selectedPeriod && selectedDate) {
            fetchAttendanceData(selectedPeriod, selectedDate);
        }
    }, [selectedPeriod, selectedDate, userLoading, permissionsLoading, uiPermissions.canView, profileData?.employee_id, fetchAttendanceData]);

    // Stat Card Component
    const StatCard = ({ title, value, icon, iconColor, bgColor, subtitle, trend }) => (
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
                    <div className="flex-grow-1">
                        <h3 className="text-dark fw-bold mb-0">{value}</h3>
                        <p className="text-muted mb-0">{title}</p>
                        {subtitle && (
                            <small className="text-muted">{subtitle}</small>
                        )}
                        {trend && (
                            <div className="mt-1">
                                <small className={`text-${trend.color || 'muted'}`}>
                                    <IconifyIcon icon={trend.icon} className="me-1" />
                                    {trend.text}
                                </small>
                            </div>
                        )}
                    </div>
                </div>
            </CardBody>
        </Card>
    );

    if (userLoading || permissionsLoading || sectionLoading.initial) {
        return (
            <>
                <PageTitle subName="Employee" title="My Attendance Report" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">
                                        {permissionsLoading ? 'Checking permissions...' :
                                            sectionLoading.initial ? 'Loading initial data...' :
                                                'Loading attendance report...'}
                                    </span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    if (profileData && !profileData.employee_id) {
        return (
            <>
                <PageTitle subName="Employee" title="My Attendance Report" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="mb-4">
                                    <IconifyIcon
                                        icon="solar:user-block-broken"
                                        className="text-warning mb-3"
                                        style={{ fontSize: '4rem' }}
                                    />
                                    <h4 className="text-warning mb-3">Access Restricted</h4>
                                    <p className="text-muted mb-4">
                                        Attendance reports are only available for employee accounts.
                                    </p>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    if (hasError || userError || error) {
        return (
            <>
                <PageTitle subName="Employee" title="My Attendance Report" />
                <Alert variant="danger" className="m-4">
                    <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                    {error || userError || 'Error loading attendance data'}
                    <Button
                        variant="outline-danger"
                        size="sm"
                        className="ms-2"
                        onClick={handleUpdateReport}
                    >
                        <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                        Try Again
                    </Button>
                </Alert>
            </>
        );
    }

    return (
        // PERMISSIONS: PageAccessGuard wrapper
        <PageAccessGuard featureName="my-attendance-report" requiredAction="view">
            <>
                <PageTitle subName="Employee" title="My Attendance Report" />

                {/* Header with Employee Info */}
                <Card className="mb-4">
                    <CardBody>
                        <Row className="align-items-center">
                            <Col md={8}>
                                <h4 className="mb-1">
                                    <IconifyIcon icon="solar:chart-square-broken" className="me-2" />
                                    Attendance Report - {profileData?.employee_first_name} {profileData?.employee_middle_name} {profileData?.employee_last_name}
                                </h4>
                                <p className="text-muted mb-2">
                                    <IconifyIcon icon="solar:id-card-broken" className="me-1" />
                                    Employee ID: {profileData?.employee_id}
                                    <span className="mx-2">•</span>
                                    <IconifyIcon icon="solar:calendar-broken" className="me-1" />
                                    Period: {periodOptions.find(p => p.value === currentReportPeriod)?.label}
                                    {attendanceData?.period && (
                                        <>
                                            <span className="mx-2">•</span>
                                            <IconifyIcon icon="solar:calendar-date-broken" className="me-1" />
                                            {formatDate(attendanceData.period.start_date)} to {formatDate(attendanceData.period.end_date)}
                                        </>
                                    )}
                                </p>
                            </Col>
                            <Col md={4} className="text-end">
                                {uiPermissions.canExport && (
                                    <Button
                                        variant="success"
                                        onClick={() => setShowDownloadModal(true)}
                                        disabled={!attendanceData}
                                    >
                                        <IconifyIcon icon="solar:download-broken" className="me-1" />
                                        Download Report
                                    </Button>
                                )}
                            </Col>
                        </Row>
                    </CardBody>
                </Card>

                {/* Filters */}
                <Card className="mb-4">
                    <CardBody>
                        <Row className="g-3 align-items-end">
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="fw-semibold">
                                        <IconifyIcon icon="solar:calendar-broken" className="me-1" />
                                        Report Period
                                    </Form.Label>
                                    <Form.Select
                                        value={selectedPeriod}
                                        onChange={(e) => handlePeriodChange(e.target.value)}
                                    >
                                        {periodOptions.map(option => (
                                            <option key={option.value} value={option.value}>
                                                {option.label}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="fw-semibold">
                                        <IconifyIcon icon="solar:calendar-date-broken" className="me-1" />
                                        Reference Date
                                    </Form.Label>
                                    <Form.Control
                                        type="date"
                                        value={selectedDate}
                                        onChange={(e) => handleDateChange(e.target.value)}
                                        max={new Date().toISOString().split('T')[0]}
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                    </CardBody>
                </Card>

                {attendanceData && (
                    <>
                        {/* Current Day Highlight */}
                        {(currentDayData || sectionLoading.currentDay) && (
                            <Card className="mb-4 border-primary">
                                <CardHeader className="bg-primary bg-opacity-10">
                                    <CardTitle className="text-primary mb-0">
                                        <IconifyIcon icon="solar:calendar-mark-broken" className="me-2" />
                                        Today&apos;s Attendance - {currentDayData ? formatDate(currentDayData.date) : 'Loading...'}
                                        {sectionLoading.currentDay && (
                                            <Spinner animation="border" size="sm" className="ms-2" />
                                        )}
                                    </CardTitle>
                                </CardHeader>
                                <CardBody>
                                    {sectionLoading.currentDay ? (
                                        <div className="text-center py-4">
                                            <Spinner animation="border" variant="primary" />
                                            <p className="mt-2 text-muted">Loading today&apos;s attendance...</p>
                                        </div>
                                    ) : currentDayData ? (
                                        <Row className="g-3">
                                            <Col md={3}>
                                                <div className="text-center">
                                                    <IconifyIcon icon="solar:login-broken" className="fs-1 text-success mb-2" />
                                                    <h5 className="text-success mb-1">{formatTime(currentDayData.check_in_time)}</h5>
                                                    <small className="text-muted">Check In</small>
                                                </div>
                                            </Col>
                                            <Col md={3}>
                                                <div className="text-center">
                                                    <IconifyIcon icon="solar:logout-broken" className="fs-1 text-info mb-2" />
                                                    <h5 className="text-info mb-1">{formatTime(currentDayData.check_out_time)}</h5>
                                                    <small className="text-muted">Check Out</small>
                                                </div>
                                            </Col>
                                            <Col md={3}>
                                                <div className="text-center">
                                                    <IconifyIcon icon="solar:clock-circle-broken" className="fs-1 text-warning mb-2" />
                                                    <h5 className="text-warning mb-1">{currentDayData.workhours || '0'}h</h5>
                                                    <small className="text-muted">Work Hours</small>
                                                </div>
                                            </Col>
                                            <Col md={3}>
                                                <div className="text-center">
                                                    <Badge
                                                        bg={getStatusBadgeVariant(currentDayData.status)}
                                                        className="fs-6 px-3 py-2"
                                                    >
                                                        <IconifyIcon icon="solar:user-check-broken" className="me-1" />
                                                        {currentDayData.status || 'No Status'}
                                                    </Badge>
                                                    <div><small className="text-muted">Status</small></div>
                                                </div>
                                            </Col>
                                        </Row>
                                    ) : null}
                                </CardBody>
                            </Card>
                        )}

                        {/* Summary Statistics */}
                        <Row className="mb-4">
                            <Col lg={3} md={6}>
                                <Card className="h-100">
                                    <CardBody>
                                        <div className="d-flex align-items-center gap-3">
                                            <div className="avatar bg-primary bg-opacity-10 rounded flex-centered">
                                                <IconifyIcon
                                                    icon="solar:calendar-linear"
                                                    width={28}
                                                    height={28}
                                                    className="fs-28 text-primary"
                                                />
                                            </div>
                                            <div className="flex-grow-1">
                                                {sectionLoading.summary ? (
                                                    <div className="d-flex align-items-center">
                                                        <Spinner animation="border" size="sm" className="me-2" />
                                                        <div>
                                                            <div className="placeholder-glow">
                                                                <span className="placeholder col-6"></span>
                                                            </div>
                                                            <p className="text-muted mb-0">Total Days</p>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <>
                                                        <h3 className="text-dark fw-bold mb-0">{attendanceData?.summary?.total_days || 0}</h3>
                                                        <p className="text-muted mb-0">Total Days</p>
                                                        <small className="text-muted">in {currentReportPeriod} period</small>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </CardBody>
                                </Card>
                            </Col>
                            <Col lg={3} md={6}>
                                <Card className="h-100">
                                    <CardBody>
                                        <div className="d-flex align-items-center gap-3">
                                            <div className="avatar bg-success bg-opacity-10 rounded flex-centered">
                                                <IconifyIcon
                                                    icon="solar:user-check-broken"
                                                    width={28}
                                                    height={28}
                                                    className="fs-28 text-success"
                                                />
                                            </div>
                                            <div className="flex-grow-1">
                                                {sectionLoading.summary ? (
                                                    <div className="d-flex align-items-center">
                                                        <Spinner animation="border" size="sm" className="me-2" />
                                                        <div>
                                                            <div className="placeholder-glow">
                                                                <span className="placeholder col-6"></span>
                                                            </div>
                                                            <p className="text-muted mb-0">Present Days</p>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <>
                                                        <h3 className="text-dark fw-bold mb-0">{attendanceData?.summary?.present_days || 0}</h3>
                                                        <p className="text-muted mb-0">Present Days</p>
                                                        <small className="text-muted">attended work</small>
                                                        <div className="mt-1">
                                                            <small className="text-success">
                                                                <IconifyIcon icon="solar:chart-square-broken" className="me-1" />
                                                                {((attendanceData?.summary?.present_days || 0) / (attendanceData?.summary?.total_days || 1) * 100).toFixed(1)}% attendance
                                                            </small>
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </CardBody>
                                </Card>
                            </Col>
                            <Col lg={3} md={6}>
                                <Card className="h-100">
                                    <CardBody>
                                        <div className="d-flex align-items-center gap-3">
                                            <div className="avatar bg-info bg-opacity-10 rounded flex-centered">
                                                <IconifyIcon
                                                    icon="solar:clock-circle-broken"
                                                    width={28}
                                                    height={28}
                                                    className="fs-28 text-info"
                                                />
                                            </div>
                                            <div className="flex-grow-1">
                                                {sectionLoading.summary ? (
                                                    <div className="d-flex align-items-center">
                                                        <Spinner animation="border" size="sm" className="me-2" />
                                                        <div>
                                                            <div className="placeholder-glow">
                                                                <span className="placeholder col-6"></span>
                                                            </div>
                                                            <p className="text-muted mb-0">Total Work Hours</p>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <>
                                                        <h3 className="text-dark fw-bold mb-0">{formatTimeHours(attendanceData?.summary?.total_work_hours || 0)}</h3>
                                                        <p className="text-muted mb-0">Total Work Hours</p>
                                                        <small className="text-muted">logged hours</small>
                                                        <div className="mt-1">
                                                            <small className="text-info">
                                                                <IconifyIcon icon="solar:chart-broken" className="me-1" />
                                                                {formatTimeHours(attendanceData?.summary?.average_work_hours || 0)} avg/day
                                                            </small>
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </CardBody>
                                </Card>
                            </Col>
                            <Col lg={3} md={6}>
                                <Card className="h-100">
                                    <CardBody>
                                        <div className="d-flex align-items-center gap-3">
                                            <div className="avatar bg-warning bg-opacity-10 rounded flex-centered">
                                                <IconifyIcon
                                                    icon="solar:clock-square-broken"
                                                    width={28}
                                                    height={28}
                                                    className="fs-28 text-warning"
                                                />
                                            </div>
                                            <div className="flex-grow-1">
                                                {sectionLoading.summary ? (
                                                    <div className="d-flex align-items-center">
                                                        <Spinner animation="border" size="sm" className="me-2" />
                                                        <div>
                                                            <div className="placeholder-glow">
                                                                <span className="placeholder col-6"></span>
                                                            </div>
                                                            <p className="text-muted mb-0">Overtime Hours</p>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <>
                                                        <h3 className="text-dark fw-bold mb-0">{formatTimeHours(attendanceData?.summary?.total_overtime_hours || 0)}</h3>
                                                        <p className="text-muted mb-0">Overtime Hours</p>
                                                        <small className="text-muted">extra hours</small>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </CardBody>
                                </Card>
                            </Col>
                        </Row>

                        {/* Charts Section */}
                        <Row className="mb-4">
                            <Col lg={8}>
                                <Card>
                                    <CardHeader>
                                        <CardTitle>
                                            <IconifyIcon icon="solar:chart-2-broken" className="me-2" />
                                            Attendance Trends
                                            {sectionLoading.charts && (
                                                <Spinner animation="border" size="sm" className="ms-2" />
                                            )}
                                        </CardTitle>
                                    </CardHeader>
                                    <CardBody>
                                        {sectionLoading.charts ? (
                                            <div className="text-center py-5" style={{ height: '350px' }}>
                                                <div className="d-flex flex-column justify-content-center align-items-center h-100">
                                                    <Spinner animation="border" variant="primary" />
                                                    <p className="mt-3 text-muted">Loading chart data...</p>
                                                </div>
                                            </div>
                                        ) : generateChartData ? (
                                            <div style={{ height: '350px' }}>
                                                {currentReportPeriod === 'yearly' ? (
                                                    <Bar
                                                        data={generateChartData}
                                                        options={{
                                                            responsive: true,
                                                            maintainAspectRatio: false,
                                                            plugins: {
                                                                title: {
                                                                    display: true,
                                                                    text: 'Monthly Attendance Distribution'
                                                                },
                                                                legend: {
                                                                    position: 'top'
                                                                }
                                                            },
                                                            scales: {
                                                                x: {
                                                                    stacked: true
                                                                },
                                                                y: {
                                                                    stacked: true,
                                                                    beginAtZero: true
                                                                }
                                                            }
                                                        }}
                                                    />
                                                ) : (
                                                    <Bar
                                                        data={generateChartData}
                                                        options={{
                                                            responsive: true,
                                                            maintainAspectRatio: false,
                                                            plugins: {
                                                                title: {
                                                                    display: true,
                                                                    text: 'Daily Work Hours'
                                                                },
                                                                legend: {
                                                                    display: false
                                                                }
                                                            },
                                                            scales: {
                                                                y: {
                                                                    beginAtZero: true,
                                                                    title: {
                                                                        display: true,
                                                                        text: 'Hours'
                                                                    }
                                                                }
                                                            }
                                                        }}
                                                    />
                                                )}
                                            </div>
                                        ) : (
                                            <div className="text-center py-5">
                                                <IconifyIcon icon="solar:chart-broken" className="fs-1 text-muted mb-3" />
                                                <p className="text-muted">No chart data available</p>
                                            </div>
                                        )}
                                    </CardBody>
                                </Card>
                            </Col>
                            <Col lg={4}>
                                <Card>
                                    <CardHeader>
                                        <CardTitle>
                                            <IconifyIcon icon="solar:pie-chart-broken" className="me-2" />
                                            Status Distribution
                                            {sectionLoading.charts && (
                                                <Spinner animation="border" size="sm" className="ms-2" />
                                            )}
                                        </CardTitle>
                                    </CardHeader>
                                    <CardBody>
                                        {sectionLoading.charts ? (
                                            <div className="text-center py-5" style={{ height: '350px' }}>
                                                <div className="d-flex flex-column justify-content-center align-items-center h-100">
                                                    <Spinner animation="border" variant="primary" />
                                                    <p className="mt-3 text-muted">Loading status chart...</p>
                                                </div>
                                            </div>
                                        ) : generateStatusChart ? (
                                            <div style={{ height: '350px' }}>
                                                <Doughnut
                                                    data={generateStatusChart}
                                                    options={{
                                                        responsive: true,
                                                        maintainAspectRatio: false,
                                                        plugins: {
                                                            legend: {
                                                                position: 'bottom'
                                                            }
                                                        }
                                                    }}
                                                />
                                            </div>
                                        ) : (
                                            <div className="text-center py-5">
                                                <IconifyIcon icon="solar:chart-broken" className="fs-1 text-muted mb-3" />
                                                <p className="text-muted">No status data available</p>
                                            </div>
                                        )}
                                    </CardBody>
                                </Card>
                            </Col>
                        </Row>

                        {/* Detailed Records */}
                        <Card>
                            <CardHeader>
                                <div className="d-flex justify-content-between align-items-center flex-wrap">
                                    <CardTitle className="mb-0">
                                        <IconifyIcon icon="solar:list-check-broken" className="me-2" />
                                        Detailed Attendance Records
                                        {sectionLoading.records ? (
                                            <Spinner animation="border" size="sm" className="ms-2" />
                                        ) : (
                                            <Badge bg="primary" className="ms-2">
                                                {filteredRecords.length} of {attendanceData?.records?.length || 0} records
                                            </Badge>
                                        )}
                                    </CardTitle>
                                    {filteredRecords.length !== (attendanceData?.records?.length || 0) && (
                                        <Button
                                            variant="outline-secondary"
                                            size="sm"
                                            onClick={clearAllFilters}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear Filters
                                        </Button>
                                    )}
                                </div>
                            </CardHeader>
                            <CardBody>
                                {/* Filters Section */}
                                {attendanceData?.records && attendanceData.records.length > 0 && (
                                    <div className="mb-4">
                                        <Row className="g-3">
                                            {/* <Col md={4}>
                                                <Form.Group>
                                                    <Form.Label className="fw-semibold">
                                                        <IconifyIcon icon="solar:magnifier-broken" className="me-1" />
                                                        Search
                                                    </Form.Label>
                                                    <Form.Control
                                                        type="text"
                                                        placeholder="Search by date, name, status, or notes..."
                                                        value={recordsFilter.search}
                                                        onChange={(e) => handleFilterChange('search', e.target.value)}
                                                    />
                                                </Form.Group>
                                            </Col> */}
                                            <Col md={3}>
                                                <Form.Group>
                                                    <Form.Label className="fw-semibold">Status</Form.Label>
                                                    <Form.Select
                                                        value={recordsFilter.status}
                                                        onChange={(e) => handleFilterChange('status', e.target.value)}
                                                    >
                                                        <option value="">All Statuses</option>
                                                        {filterOptions.statuses.map(status => (
                                                            <option key={status} value={status}>
                                                                {status.charAt(0).toUpperCase() + status.slice(1)}
                                                            </option>
                                                        ))}
                                                    </Form.Select>
                                                </Form.Group>
                                            </Col>
                                            <Col md={3}>
                                                <Form.Group>
                                                    <Form.Label className="fw-semibold">Method</Form.Label>
                                                    <Form.Select
                                                        value={recordsFilter.method}
                                                        onChange={(e) => handleFilterChange('method', e.target.value)}
                                                    >
                                                        <option value="">All Methods</option>
                                                        {filterOptions.methods.map(method => (
                                                            <option key={method} value={method}>
                                                                {method.charAt(0).toUpperCase() + method.slice(1)}
                                                            </option>
                                                        ))}
                                                    </Form.Select>
                                                </Form.Group>
                                            </Col>
                                            <Col md={3}>
                                                <Form.Group>
                                                    <Form.Label className="fw-semibold">Location</Form.Label>
                                                    <Form.Select
                                                        value={recordsFilter.location}
                                                        onChange={(e) => handleFilterChange('location', e.target.value)}
                                                    >
                                                        <option value="">All Locations</option>
                                                        {filterOptions.locations.map(location => (
                                                            <option key={location} value={location}>
                                                                {location}
                                                            </option>
                                                        ))}
                                                    </Form.Select>
                                                </Form.Group>
                                            </Col>
                                            <Col md={3}>
                                                <Form.Group>
                                                    <Form.Label className="fw-semibold">Regularized</Form.Label>
                                                    <Form.Select
                                                        value={recordsFilter.regularized}
                                                        onChange={(e) => handleFilterChange('regularized', e.target.value)}
                                                    >
                                                        <option value="">All</option>
                                                        <option value="yes">Yes</option>
                                                        <option value="no">No</option>
                                                    </Form.Select>
                                                </Form.Group>
                                            </Col>
                                        </Row>
                                    </div>
                                )}

                                {sectionLoading.records ? (
                                    <div className="text-center py-5">
                                        <Spinner animation="border" variant="primary" />
                                        <p className="mt-3 text-muted">Loading attendance records...</p>
                                    </div>
                                ) : filteredRecords && filteredRecords.length > 0 ? (
                                    <div className="table-responsive">
                                        <Table striped hover className="align-middle">
                                            <thead className="table-dark">
                                                <tr>
                                                    <th>Date</th>
                                                    <th>Day</th>
                                                    <th>Check In</th>
                                                    <th>Check Out</th>
                                                    <th>Work Hours</th>
                                                    <th>Overtime</th>
                                                    <th>Status</th>
                                                    <th>Method</th>
                                                    <th>Location</th>
                                                    <th>Regularized</th>
                                                    <th>Notes</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {filteredRecords.map((record, index) => {
                                                    const isToday = record.date === new Date().toISOString().split('T')[0];
                                                    const hasNotes = record.notes && record.notes.trim() !== '';
                                                    return (
                                                        <tr key={record.id || index} className={isToday ? 'table-warning' : ''}>
                                                            <td>
                                                                <div>
                                                                    <strong>{formatDate(record.date)}</strong>
                                                                    {isToday && (
                                                                        <div><Badge bg="warning" size="sm">Today</Badge></div>
                                                                    )}
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <Badge bg="light" text="dark">
                                                                    {new Date(record.date).toLocaleDateString('en-US', { weekday: 'short' })}
                                                                </Badge>
                                                            </td>
                                                            <td>
                                                                <div className="">
                                                                    <div className="fw-semibold text-success">
                                                                        {formatDateTime(record.check_in_time)}
                                                                    </div>
                                                                    <small className="text-muted">
                                                                        {record.check_in_method && (
                                                                            <Badge bg="success" size="sm" className="opacity-75">
                                                                                {record.check_in_method}
                                                                            </Badge>
                                                                        )}
                                                                    </small>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div className="">
                                                                    <div className="fw-semibold text-info">
                                                                        {formatDateTime(record.check_out_time)}
                                                                    </div>
                                                                    <small className="text-muted">
                                                                        {record.check_out_method && (
                                                                            <Badge bg="info" size="sm" className="opacity-75">
                                                                                {record.check_out_method}
                                                                            </Badge>
                                                                        )}
                                                                    </small>
                                                                </div>
                                                            </td>
                                                            <td className="">
                                                                <Badge bg="primary" className="fs-12 px-2 py-1">
                                                                    <IconifyIcon icon="solar:clock-circle-broken" className="me-1" />
                                                                    {formatTimeHours(record.workhours || 0)}
                                                                </Badge>
                                                            </td>
                                                            <td className="">
                                                                <Badge
                                                                    bg={parseFloat(record.overtime_hours || 0) > 0 ? "warning" : "secondary"}
                                                                    className="fs-12 px-2 py-1"
                                                                >
                                                                    <IconifyIcon icon="solar:clock-square-broken" className="me-1" />
                                                                    {formatTimeHours(record.overtime_hours || 0)}
                                                                </Badge>
                                                            </td>
                                                            <td className="">
                                                                <Badge bg={getStatusBadgeVariant(record.status)} className="px-2 py-1">
                                                                    <IconifyIcon
                                                                        icon={
                                                                            record.status === 'present' ? 'solar:user-check-broken' :
                                                                                record.status === 'late' ? 'solar:clock-circle-broken' :
                                                                                    record.status === 'absent' ? 'solar:user-cross-broken' :
                                                                                        'solar:user-broken'
                                                                        }
                                                                        className="me-1"
                                                                    />
                                                                    {record.status ? record.status.charAt(0).toUpperCase() + record.status.slice(1) : 'No Status'}
                                                                </Badge>
                                                            </td>
                                                            <td className="">
                                                                <div className="d-flex flex-column gap-1">
                                                                    <small className="text-muted">
                                                                        <IconifyIcon icon="solar:login-broken" className="me-1 text-success" />
                                                                        {record.check_in_method || 'N/A'}
                                                                    </small>
                                                                    <small className="text-muted">
                                                                        <IconifyIcon icon="solar:logout-broken" className="me-1 text-info" />
                                                                        {record.check_out_method || 'N/A'}
                                                                    </small>
                                                                </div>
                                                            </td>
                                                            <td className="">
                                                                <div className="d-flex flex-column gap-1">
                                                                    <small className="text-muted">
                                                                        <IconifyIcon icon="solar:map-point-broken" className="me-1 text-success" />
                                                                        {record.check_in_location || 'N/A'}
                                                                    </small>
                                                                    <small className="text-muted">
                                                                        <IconifyIcon icon="solar:map-point-broken" className="me-1 text-info" />
                                                                        {record.check_out_location || 'N/A'}
                                                                    </small>
                                                                </div>
                                                            </td>
                                                            <td className="">
                                                                <Badge
                                                                    bg={record.is_regularized ? "success" : "secondary"}
                                                                    className="px-2 py-1"
                                                                >
                                                                    <IconifyIcon
                                                                        icon={record.is_regularized ? 'solar:check-circle-broken' : 'solar:close-circle-broken'}
                                                                        className="me-1"
                                                                    />
                                                                    {record.is_regularized ? 'Yes' : 'No'}
                                                                </Badge>
                                                            </td>
                                                            <td className="">
                                                                {hasNotes ? (
                                                                    <Button
                                                                        variant="outline-primary"
                                                                        size="sm"
                                                                        onClick={() => showFullNotes(record.notes, record.date)}
                                                                        title="Click to view full notes"
                                                                    >
                                                                        <IconifyIcon icon="solar:document-text-broken" className="me-1" />
                                                                        View Notes
                                                                    </Button>
                                                                ) : (
                                                                    <span className="text-muted">
                                                                        <IconifyIcon icon="solar:document-broken" className="me-1" />
                                                                        No notes
                                                                    </span>
                                                                )}
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </Table>
                                    </div>
                                ) : attendanceData?.records && attendanceData.records.length > 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:magnifier-broken" className="fs-1 text-muted mb-3" />
                                        <h5 className="text-muted">No Records Match Your Filters</h5>
                                        <p className="text-muted">Try adjusting your search criteria or clearing the filters.</p>
                                        <Button variant="outline-primary" onClick={clearAllFilters}>
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear All Filters
                                        </Button>
                                    </div>
                                ) : (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:document-broken" className="fs-1 text-muted mb-3" />
                                        <h5 className="text-muted">No Records Found</h5>
                                        <p className="text-muted">No attendance records found for the selected period.</p>
                                    </div>
                                )}
                            </CardBody>
                        </Card>
                    </>
                )}

                {/* ✅ PERMISSIONS: Protected Download Modal */}
                <Modal show={showDownloadModal} onHide={() => setShowDownloadModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:download-broken" className="me-2" />
                            Download Attendance Report
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label className="fw-semibold">
                                        <IconifyIcon icon="solar:calendar-broken" className="me-1" />
                                        Report Period
                                    </Form.Label>
                                    <Form.Select
                                        value={downloadPeriod}
                                        onChange={(e) => setDownloadPeriod(e.target.value)}
                                    >
                                        {periodOptions.map(option => (
                                            <option key={option.value} value={option.value}>
                                                {option.label}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label className="fw-semibold">
                                        <IconifyIcon icon="solar:file-broken" className="me-1" />
                                        File Format
                                    </Form.Label>
                                    <Form.Select
                                        value={downloadFormat}
                                        onChange={(e) => setDownloadFormat(e.target.value)}
                                    >
                                        {formatOptions.map(option => (
                                            <option key={option.value} value={option.value}>
                                                {option.label}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                        </Row>

                        <div className="bg-light p-3 rounded mb-3">
                            <h6 className="text-primary mb-2">
                                <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                Download Summary
                            </h6>
                            <p className="mb-1">
                                <strong>Employee:</strong> {profileData?.employee_first_name} {profileData?.employee_middle_name} {profileData?.employee_last_name}
                            </p>
                            <p className="mb-1">
                                <strong>Period:</strong> {periodOptions.find(p => p.value === downloadPeriod)?.label}
                            </p>
                            <p className="mb-1">
                                <strong>Reference Date:</strong> {formatDate(selectedDate)}
                            </p>
                            <p className="mb-0">
                                <strong>Format:</strong> {formatOptions.find(f => f.value === downloadFormat)?.label}
                            </p>
                        </div>

                        {error && (
                            <Alert variant="danger" className="py-2">
                                <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                {error}
                            </Alert>
                        )}

                        {!uiPermissions.canExport && (
                            <Alert variant="warning" className="py-2">
                                <IconifyIcon icon="solar:shield-warning-broken" className="me-2" />
                                You do not have permission to export attendance reports.
                            </Alert>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button
                            variant="secondary"
                            onClick={() => setShowDownloadModal(false)}
                            disabled={downloadLoading}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={downloadAttendanceReport}
                            disabled={downloadLoading || !uiPermissions.canExport}
                        >
                            <IconifyIcon
                                icon={downloadLoading ? "solar:refresh-broken" : "solar:download-broken"}
                                className="me-1"
                            />
                            {downloadLoading ? 'Downloading...' : 'Download Report'}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Notes Modal */}
                <Modal show={showNotesModal} onHide={() => setShowNotesModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                            Attendance Notes - {formatDate(selectedDate)}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="bg-light p-3 rounded">
                            <h6 className="text-primary mb-3">
                                <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                Complete Notes
                            </h6>
                            <div style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6' }}>
                                {selectedNotes}
                            </div>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowNotesModal(false)}>
                            Close
                        </Button>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default EmployeeAttendanceReportPage;