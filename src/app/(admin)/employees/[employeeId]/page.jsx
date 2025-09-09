'use client';

import PageTitle from '@/components/PageTitle';
import {
    getEmployeeDetailById,
    getEmployeeWorkSchedule,
    getEmployeeCurrentSalaryStructure,
    deleteEmployeeSalaryStructureAssignment
} from '@/helpers/employeeData';
import EmployeeProfileCard from './components/EmployeeProfileCard';
import EmployeeStatsCards from './components/EmployeeStatsCards';
import EmployeeInformationTabs from './components/EmployeeInformationTabs';
import EmployeeWorkSchedule from './components/EmployeeWorkSchedule';
import EmployeeDocuments from './components/EmployeeDocuments';
import DeleteConfirmationModal from './components/DeleteConfirmationModal';
import { Card, CardBody, Col, Row, Alert, Button, Modal, Form, Spinner, CardHeader, Badge } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import BaseURL from '@/components/BaseURL';
import dynamic from 'next/dynamic';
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

// Dynamic import for Chart.js
const Bar = dynamic(() => import('react-chartjs-2').then((mod) => mod.Bar), { ssr: false });
const Doughnut = dynamic(() => import('react-chartjs-2').then((mod) => mod.Doughnut), { ssr: false });
const PolarArea = dynamic(() => import('react-chartjs-2').then((mod) => mod.PolarArea), { ssr: false });

// ADD THESE HELPER FUNCTIONS AFTER THE IMPORTS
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

const EmployeeDetailsPage = () => {
    const params = useParams();
    const router = useRouter();
    const employeeId = params.employeeId;

    // ✅ PERMISSIONS: Hook for employee-list permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('employee-list', ['view', 'update', 'delete', 'export', 'excel_export']);

    // ✅ PERMISSIONS: UI permissions object
    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canExport: hasPermission('export'), // Add this line
        canExportExcel: hasPermission('excel_export'),
        isReadOnly: hasPermission('view') && !hasPermission('update') && !hasPermission('delete'),
        isSuperUser: isSuperUser
    }), [hasPermission, isSuperUser]);

    // Main state
    const [employeeData, setEmployeeData] = useState(null);
    const [workScheduleData, setWorkScheduleData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [payrollExportFormat, setPayrollExportFormat] = useState('pdf'); // Add this line

    const [salaryStructureData, setSalaryStructureData] = useState(null);
    const [salaryStructureLoading, setSalaryStructureLoading] = useState(false);
    const [showSalaryDeleteModal, setShowSalaryDeleteModal] = useState(false);
    const [salaryToDelete, setSalaryToDelete] = useState(null);

    const [showPayrollExportModal, setShowPayrollExportModal] = useState(false);
    const [payrollExportLoading, setPayrollExportLoading] = useState(false);
    const [payrollExportConfig, setPayrollExportConfig] = useState({
        month: new Date().getMonth() + 1, // Current month
        year: new Date().getFullYear()    // Current year
    });
    const [payrollExportError, setPayrollExportError] = useState('');

    // ✅ MODAL: State for delete confirmation modal (for sidebar button)
    const [showDeleteModal, setShowDeleteModal] = useState(false);

    // Lookup data states
    const [companies, setCompanies] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [designations, setDesignations] = useState([]);
    const [locations, setLocations] = useState([]);

    const [showAttendanceReportSelectionModal, setShowAttendanceReportSelectionModal] = useState(false);
    const [showEmployeeAttendanceReportModal, setShowEmployeeAttendanceReportModal] = useState(false);
    const [showAttendanceCustomRangeModal, setShowAttendanceCustomRangeModal] = useState(false);
    const [attendanceReportData, setAttendanceReportData] = useState(null);
    const [attendanceReportLoading, setAttendanceReportLoading] = useState(false);
    const [attendanceExportLoading, setAttendanceExportLoading] = useState(false);
    const [customRangeStartDate, setCustomRangeStartDate] = useState('');
    const [customRangeEndDate, setCustomRangeEndDate] = useState('');
    const [selectedAttendanceExportFormat, setSelectedAttendanceExportFormat] = useState('pdf');

    // Data availability states
    const [dataAvailability, setDataAvailability] = useState({
        basic: false,
        personal: false,
        contact: false,
        educational: false,
        work_experience: false,
        nationality: false,
        medical: false,
        police_case: false,
        bank: false,
        work_schedule: false,
        salary_structure: false
    });

    // API Configuration
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    const fetchEmployeeDetails = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);

            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`
            };

            // Fetch comprehensive employee data and lookup data concurrently
            const [
                employeeResponse,
                companiesRes,
                departmentsRes,
                designationsRes,
                locationsRes
            ] = await Promise.all([
                getEmployeeDetailById(employeeId),
                fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, { headers }),
                fetch(`${API_BASE_URL}/api/business_company/company-department/fetch-all/`, { headers }),
                fetch(`${API_BASE_URL}/api/business_company/company-designation/fetch-all/`, { headers }),
                fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, { headers })
            ]);

            setEmployeeData(employeeResponse);

            // Process companies, departments, designations, locations (existing code remains same)
            if (companiesRes.ok) {
                const companiesData = await companiesRes.json();
                setCompanies(Array.isArray(companiesData) ? companiesData : []);
            }

            if (departmentsRes.ok) {
                const departmentsData = await departmentsRes.json();
                setDepartments(Array.isArray(departmentsData) ? departmentsData : []);
            }

            if (designationsRes.ok) {
                const designationsData = await designationsRes.json();
                setDesignations(Array.isArray(designationsData) ? designationsData : []);
            }

            if (locationsRes.ok) {
                const locationsData = await locationsRes.json();
                setLocations(Array.isArray(locationsData) ? locationsData : []);
            }

            // Check data availability (existing code)
            const availability = {
                basic: !!employeeResponse,
                personal: !!employeeResponse.personal_information,
                contact: !!employeeResponse.contact_information,
                educational: !!employeeResponse.educational_information,
                work_experience: !!employeeResponse.work_experience,
                nationality: !!employeeResponse.nationality_information,
                medical: !!employeeResponse.medical_history,
                police_case: !!employeeResponse.police_case_information,
                bank: !!employeeResponse.bank_information,
                work_schedule: false, // Will be updated separately
                salary_structure: false // Will be updated separately
            };

            // Fetch work schedule separately (existing code)
            try {
                const scheduleResponse = await getEmployeeWorkSchedule(employeeId);
                setWorkScheduleData(scheduleResponse);
                availability.work_schedule = !!scheduleResponse;
            } catch (scheduleError) {
                setWorkScheduleData(null);
            }

            // Fetch salary structure separately
            try {
                setSalaryStructureLoading(true);
                const salaryResponse = await getEmployeeCurrentSalaryStructure(employeeId);
                setSalaryStructureData(salaryResponse);
                availability.salary_structure = !!salaryResponse;
            } catch (salaryError) {
                console.log('No salary structure found for employee:', salaryError.message);
                setSalaryStructureData(null);
            } finally {
                setSalaryStructureLoading(false);
            }

            setDataAvailability(availability);

        } catch (error) {
            console.error('Error fetching employee details:', error);
            setError(error.message);
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, employeeId]);

    const handlePayrollExportModalOpen = () => {
        if (!uiPermissions.canExport) {
            setError('You do not have permission to export payroll statements');
            setTimeout(() => setError(''), 3000);
            return;
        }
        setShowPayrollExportModal(true);
        setPayrollExportError('');
        setPayrollExportFormat('pdf'); // Add this line
        setPayrollExportConfig({
            month: new Date().getMonth() + 1,
            year: new Date().getFullYear()
        });
    };

    const handlePayrollExportModalClose = () => {
        setShowPayrollExportModal(false);
        setPayrollExportError('');
        setPayrollExportFormat('pdf'); // Add this line
        setPayrollExportConfig({
            month: new Date().getMonth() + 1,
            year: new Date().getFullYear()
        });
    };

    const handlePayrollExportDownload = async () => {
        if (!payrollExportConfig.month || !payrollExportConfig.year) {
            setPayrollExportError('Please select both month and year');
            return;
        }

        // For Employee List
        // if (!selectedEmployeeForPayroll) {
        //     setPayrollExportError('No employee selected for export');
        //     return;
        // }

        // For Employee Details
        if (!employeeData?.employee_company) {
            setPayrollExportError('Employee company information is required for export');
            return;
        }

        try {
            setPayrollExportLoading(true);
            setPayrollExportError('');

            const queryParams = new URLSearchParams();
            queryParams.append('month', payrollExportConfig.month);
            queryParams.append('year', payrollExportConfig.year);
            queryParams.append('file_format', payrollExportFormat); // Add this line

            // For Employee List:
            // queryParams.append('company', selectedEmployeeForPayroll.employee_company);
            // queryParams.append('employee_id', selectedEmployeeForPayroll.employee_id);
            // if (selectedEmployeeForPayroll.employee_working_location) {
            //     queryParams.append('location', selectedEmployeeForPayroll.employee_working_location);
            // }
            // if (selectedEmployeeForPayroll.employee_department) {
            //     queryParams.append('department', selectedEmployeeForPayroll.employee_department);
            // }

            // For Employee Details:
            queryParams.append('company', employeeData.employee_company);
            queryParams.append('employee_id', employeeId);

            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/payroll-runs/export-payroll-doc/?${queryParams.toString()}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`
                    }
                }
            );

            if (response.ok) {
                const contentDisposition = response.headers.get('content-disposition');
                const fileExt = payrollExportFormat === 'excel' ? 'xlsx' : 'pdf';

                // For Employee List:
                // let filename = `payroll_statement_${selectedEmployeeForPayroll.employee_id}_${payrollExportConfig.month}_${payrollExportConfig.year}.${fileExt}`;

                // For Employee Details:
                let filename = `payroll_statement_${employeeId}_${payrollExportConfig.month}_${payrollExportConfig.year}.${fileExt}`;

                if (contentDisposition) {
                    const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
                    if (filenameMatch && filenameMatch[1]) {
                        filename = filenameMatch[1].replace(/['"]/g, '');
                    }
                }

                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = filename;
                document.body.appendChild(link);
                link.click();
                link.remove();
                window.URL.revokeObjectURL(url);

                setShowPayrollExportModal(false);
            } else {
                const errorData = await response.json().catch(() => ({}));
                setPayrollExportError(errorData.error || 'Failed to export payroll statement');
            }
        } catch (error) {
            console.error('Error exporting payroll statement:', error);
            setPayrollExportError('Failed to export payroll statement. Please try again.');
        } finally {
            setPayrollExportLoading(false);
        }
    };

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
            return (
                <div className="d-flex align-items-center justify-content-center flex-column" style={{ height: `${height}px` }}>
                    <IconifyIcon icon="solar:chart-broken" className="fs-48 text-muted mb-2" />
                    <p className="text-muted mb-1">Rendering Error</p>
                    <small className="text-muted">{error.message}</small>
                </div>
            );
        }
    };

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
            const presentDays = sanitizeChartValue(summary.present_days);
            const lateDays = sanitizeChartValue(summary.late_days);
            const absentDays = sanitizeChartValue(summary.absent_days);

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

    // ADD THESE API FUNCTIONS
    const fetchEmployeeMonthlyReport = useCallback(async (employeeId, month) => {
        if (!uiPermissions.canView) {
            setError('You do not have permission to generate reports');
            setTimeout(() => setError(''), 3000);
            return;
        }

        if (!employeeData?.employee_company || !employeeId) {
            setError('Company and employee information required');
            setTimeout(() => setError(''), 3000);
            return;
        }

        try {
            setAttendanceReportLoading(true);

            const params = new URLSearchParams({
                employee_id: employeeId,
                month: month,
                company_id: employeeData.employee_company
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
            setAttendanceReportData({
                ...data,
                report_type: 'monthly'
            });

        } catch (error) {
            console.error('Error fetching employee monthly report:', error);
            setError('Failed to fetch employee monthly report: ' + error.message);
            setTimeout(() => setError(''), 3000);
        } finally {
            setAttendanceReportLoading(false);
        }
    }, [uiPermissions.canView, employeeData, API_BASE_URL, API_TOKEN]);

    const fetchEmployeeDailyReport = useCallback(async (employeeId, date) => {
        if (!uiPermissions.canView) {
            setError('You do not have permission to generate reports');
            setTimeout(() => setError(''), 3000);
            return;
        }

        if (!employeeData?.employee_company || !employeeId || !date) {
            setError('Company, employee, and date information required');
            setTimeout(() => setError(''), 3000);
            return;
        }

        try {
            setAttendanceReportLoading(true);

            const params = new URLSearchParams({
                employee_id: employeeId,
                date: date,
                company_id: employeeData.employee_company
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
            setAttendanceReportData({
                ...data,
                report_type: 'daily'
            });

        } catch (error) {
            console.error('Error fetching employee daily report:', error);
            setError('Failed to fetch employee daily report: ' + error.message);
            setTimeout(() => setError(''), 3000);
        } finally {
            setAttendanceReportLoading(false);
        }
    }, [uiPermissions.canView, employeeData, API_BASE_URL, API_TOKEN]);

    const fetchEmployeeWeeklyReport = useCallback(async (employeeId, date) => {
        if (!uiPermissions.canView) {
            setError('You do not have permission to generate reports');
            setTimeout(() => setError(''), 3000);
            return;
        }

        if (!employeeData?.employee_company || !employeeId || !date) {
            setError('Company, employee, and date information required');
            setTimeout(() => setError(''), 3000);
            return;
        }

        try {
            setAttendanceReportLoading(true);

            const params = new URLSearchParams({
                employee_id: employeeId,
                date: date,
                company_id: employeeData.employee_company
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
            setAttendanceReportData({
                ...data,
                report_type: 'weekly'
            });

        } catch (error) {
            console.error('Error fetching employee weekly report:', error);
            setError('Failed to fetch employee weekly report: ' + error.message);
            setTimeout(() => setError(''), 3000);
        } finally {
            setAttendanceReportLoading(false);
        }
    }, [uiPermissions.canView, employeeData, API_BASE_URL, API_TOKEN]);

    // ADD EXPORT FUNCTIONS
    const exportEmployeePDF = useCallback(async (reportType, employeeId, date) => {
        if (!uiPermissions.canExport) {
            setError('You do not have permission to export reports');
            setTimeout(() => setError(''), 3000);
            return;
        }

        try {
            setAttendanceExportLoading(true);
            const params = new URLSearchParams({
                employee_id: employeeId,
                date: date,
                company_id: employeeData.employee_company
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
            } else {
                throw new Error('Export failed');
            }
        } catch (error) {
            console.error(`Error exporting ${reportType} PDF:`, error);
            setError(`Failed to export ${reportType} PDF report`);
            setTimeout(() => setError(''), 3000);
        } finally {
            setAttendanceExportLoading(false);
        }
    }, [uiPermissions.canExport, employeeData, API_BASE_URL, API_TOKEN]);

    const exportEmployeeExcel = useCallback(async (reportType, employeeId, date) => {
        if (!uiPermissions.canExportExcel) {
            setError('You do not have permission to export Excel reports');
            setTimeout(() => setError(''), 3000);
            return;
        }

        try {
            setAttendanceExportLoading(true);
            const params = new URLSearchParams({
                employee_id: employeeId,
                date: date,
                company_id: employeeData.employee_company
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
            } else {
                throw new Error('Export failed');
            }
        } catch (error) {
            console.error(`Error exporting ${reportType} Excel:`, error);
            setError(`Failed to export ${reportType} Excel report`);
            setTimeout(() => setError(''), 3000);
        } finally {
            setAttendanceExportLoading(false);
        }
    }, [uiPermissions.canExportExcel, employeeData, API_BASE_URL, API_TOKEN]);

    const exportCustomRangeAttendance = useCallback(async (employeeId, format, startDate, endDate) => {
        const canExport = format === 'pdf' ? uiPermissions.canExport : uiPermissions.canExportExcel;

        if (!canExport) {
            setError(`You do not have permission to export ${format.toUpperCase()} reports`);
            setTimeout(() => setError(''), 3000);
            return;
        }

        try {
            setAttendanceExportLoading(true);

            const params = new URLSearchParams({
                employee_id: employeeId,
                company_id: employeeData.employee_company,
                start_date: startDate,
                end_date: endDate
            });

            const endpoint = `employee-custom-range-${format}`;
            const response = await fetch(`${API_BASE_URL}/api/service_attendance/attendance-records/${endpoint}/?${params}`, {
                headers: { 'Authorization': `Bearer ${API_TOKEN}` }
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;

                const contentDisposition = response.headers.get('content-disposition');
                const extension = format === 'pdf' ? 'pdf' : 'xlsx';
                let filename = `attendance_${employeeId}_${startDate}_to_${endDate}.${extension}`;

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

                setShowAttendanceCustomRangeModal(false);
            } else {
                throw new Error('Export failed');
            }
        } catch (error) {
            console.error(`Error exporting custom range ${format}:`, error);
            setError(`Failed to export custom range ${format.toUpperCase()} report`);
            setTimeout(() => setError(''), 3000);
        } finally {
            setAttendanceExportLoading(false);
        }
    }, [uiPermissions.canExport, uiPermissions.canExportExcel, employeeData, API_BASE_URL, API_TOKEN]);

    // ADD HANDLER FUNCTIONS
    const handleAttendanceReportClick = useCallback(() => {
        if (!uiPermissions.canView) {
            setError('You do not have permission to view attendance reports');
            setTimeout(() => setError(''), 3000);
            return;
        }
        setShowAttendanceReportSelectionModal(true);
    }, [uiPermissions.canView]);

    const handleAttendanceReportTypeSelection = useCallback((reportType) => {
        setShowAttendanceReportSelectionModal(false);

        if (reportType === 'custom_range') {
            setCustomRangeStartDate('');
            setCustomRangeEndDate('');
            setSelectedAttendanceExportFormat('pdf');
            setShowAttendanceCustomRangeModal(true);
            return;
        }

        const today = new Date().toISOString().split('T')[0];

        if (reportType === 'monthly') {
            const month = today.slice(0, 7);
            fetchEmployeeMonthlyReport(employeeData.employee_id, month);
        } else if (reportType === 'weekly') {
            fetchEmployeeWeeklyReport(employeeData.employee_id, today);
        } else {
            fetchEmployeeDailyReport(employeeData.employee_id, today);
        }

        setShowEmployeeAttendanceReportModal(true);
    }, [employeeData, fetchEmployeeMonthlyReport, fetchEmployeeWeeklyReport, fetchEmployeeDailyReport]);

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

    // ✅ DELETE: Handle delete employee functionality
    const handleDeleteEmployee = async (employeeId, employeeName) => {
        try {
            setDeleteLoading(true);
            setError(null);

            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`
            };

            const response = await fetch(`${API_BASE_URL}/api/employee/employees/${employeeId}/delete/`, {
                method: 'DELETE',
                headers
            });

            if (response.ok) {
                // Show success message
                alert(`Employee "${employeeName}" has been successfully deleted.`);

                // Redirect to employee list
                router.push('/employees/employee-list');
            } else {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || `Failed to delete employee. Status: ${response.status}`);
            }
        } catch (error) {
            console.error('Error deleting employee:', error);
            setError(`Failed to delete employee: ${error.message}`);

            // Clear error after 5 seconds
            setTimeout(() => setError(null), 5000);
        } finally {
            setDeleteLoading(false);
        }
    };

    // ✅ MODAL: Handle sidebar delete button click
    const handleSidebarDeleteClick = () => {
        if (!uiPermissions.canDelete) {
            setError('You do not have permission to delete employees');
            setTimeout(() => setError(''), 3000);
            return;
        }
        setShowDeleteModal(true);
    };

    // ✅ MODAL: Handle modal confirmation
    const handleConfirmDelete = () => {
        const employeeName = `${employeeData.employee_first_name} ${employeeData.employee_last_name}`.trim();
        setShowDeleteModal(false);
        handleDeleteEmployee(employeeData.employee_id, employeeName);
    };

    // ✅ MODAL: Handle modal cancellation
    const handleCancelDelete = () => {
        setShowDeleteModal(false);
    };

    useEffect(() => {
        // ✅ PERMISSIONS: Only fetch data if user has view permission
        if (employeeId && !permissionsLoading && uiPermissions.canView) {
            fetchEmployeeDetails();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [employeeId, permissionsLoading, uiPermissions.canView, fetchEmployeeDetails]);

    const handleRetry = () => {
        fetchEmployeeDetails();
    };

    // ✅ PERMISSIONS: Handle edit employee with permission check
    const handleEditEmployee = () => {
        if (!uiPermissions.canUpdate) {
            setError('You do not have permission to edit employees');
            setTimeout(() => setError(''), 3000);
            return;
        }
        router.push(`/employees/${employeeId}/edit`);
    };

    const handleBackToList = () => {
        router.push('/employees/employee-list');
    };

    // Calculate completion statistics
    const calculateCompletionStats = () => {
        const totalSections = 11; // Updated to include salary_structure
        const completedSections = Object.values(dataAvailability).filter(Boolean).length;
        const completionPercentage = Math.round((completedSections / totalSections) * 100);

        return {
            totalSections,
            completedSections,
            completionPercentage,
            missingSections: Object.entries(dataAvailability)
                .filter(([key, value]) => !value && key !== 'work_schedule') // work_schedule is optional
                .map(([key]) => key.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()))
        };
    };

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

    // Helper function to get employee name
    const getEmployeeName = () => {
        if (!employeeData) return 'Employee';
        const nameParts = [
            employeeData.employee_first_name,
            employeeData.employee_middle_name,
            employeeData.employee_last_name
        ].filter(Boolean);
        return nameParts.length > 0 ? nameParts.join(' ') : 'Employee';
    };

    // ✅ PERMISSIONS: Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Employee Management" title="Employee Details" />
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
            <>
                <PageTitle subName="Employee Management" title="Employee Details" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading employee details...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    if (error) {
        return (
            // ✅ PERMISSIONS: Still wrap with PageAccessGuard for consistent behavior
            <PageAccessGuard featureName="employee-list" requiredAction="view">
                <>
                    <PageTitle subName="Employee Management" title="Employee Details" />
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardBody className="text-center py-5">
                                    <IconifyIcon icon="solar:danger-circle-broken" className="fs-48 text-danger mb-3" />
                                    <h5 className="text-danger">Error Loading Employee</h5>
                                    <p className="text-muted mb-3">{error}</p>
                                    <div className="d-flex gap-2 justify-content-center">
                                        {uiPermissions.canView && (
                                            <Button variant="primary" onClick={handleRetry}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Try Again
                                            </Button>
                                        )}
                                        <Button variant="outline-secondary" onClick={handleBackToList}>
                                            <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                                            Back to List
                                        </Button>
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                </>
            </PageAccessGuard>
        );
    }

    if (!employeeData) {
        return (
            <PageAccessGuard featureName="employee-list" requiredAction="view">
                <>
                    <PageTitle subName="Employee Management" title="Employee Details" />
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardBody className="text-center py-5">
                                    <IconifyIcon icon="solar:user-broken" className="fs-48 text-muted mb-3" />
                                    <h5 className="text-muted">Employee Not Found</h5>
                                    <p className="text-muted mb-3">The employee with ID &quot;{employeeId}&quot; could not be found.</p>
                                    <Button variant="outline-secondary" onClick={handleBackToList}>
                                        <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                                        Back to List
                                    </Button>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                </>
            </PageAccessGuard>
        );
    }

    const completionStats = calculateCompletionStats();

    return (
        // ✅ PERMISSIONS: PageAccessGuard wrapper
        <PageAccessGuard featureName="employee-list" requiredAction="view">
            <>
                <PageTitle subName="Employee Management" title="Employee Details" />

                {/* ✅ DELETE: Delete loading overlay */}
                {deleteLoading && (
                    <Row>
                        <Col xl={12}>
                            <Alert variant="warning" className="d-flex align-items-center justify-content-center">
                                <div className="spinner-border spinner-border-sm me-2" role="status" />
                                Deleting employee... Please wait.
                            </Alert>
                        </Col>
                    </Row>
                )}

                {/* Data Completion Alert - Enhanced with permission context */}
                {completionStats.completionPercentage < 100 && (
                    <Row>
                        <Col xl={12}>
                            <Alert variant="warning" className="d-flex justify-content-between align-items-center">
                                <div>
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    <strong>Profile Incomplete:</strong> This employee&apos;s profile is {completionStats.completionPercentage}% complete.
                                    {completionStats.missingSections.length > 0 && (
                                        <span> Missing: {completionStats.missingSections.join(', ')}</span>
                                    )}
                                </div>
                                {/* ✅ PERMISSIONS: Complete Profile button with permission check */}
                                {uiPermissions.canUpdate && (
                                    <Button variant="outline-warning" size="sm" onClick={handleEditEmployee}>
                                        <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                        Complete Profile
                                    </Button>
                                )}
                            </Alert>
                        </Col>
                    </Row>
                )}

                <Row>
                    <Col xl={8} lg={12}>
                        {/* Employee Profile Section with lookup data - Pass permissions, delete handler and loading */}
                        <EmployeeProfileCard
                            employee={employeeData}
                            companies={companies}
                            departments={departments}
                            designations={designations}
                            locations={locations}
                            uiPermissions={uiPermissions}
                            onDeleteEmployee={handleDeleteEmployee}
                            deleteLoading={deleteLoading}
                            onPayrollExport={handlePayrollExportModalOpen}
                            onAttendanceReport={handleAttendanceReportClick} // ADD THIS LINE
                        />

                        {/* Stats Cards - Pass completion stats */}
                        <EmployeeStatsCards
                            employee={employeeData}
                            completionStats={completionStats}
                        />

                        {/* Salary Structure Information Card */}
                        <Card className="mb-3">
                            <CardBody>
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <h5 className="mb-0">
                                        <IconifyIcon icon="solar:dollar-broken" className="me-2" />
                                        Salary Structure Assignment
                                    </h5>
                                </div>

                                {salaryStructureLoading ? (
                                    <div className="text-center py-3">
                                        <div className="spinner-border spinner-border-sm me-2" />
                                        Loading salary structure...
                                    </div>
                                ) : salaryStructureData ? (
                                    <div>
                                        <Row>
                                            <Col lg={6}>
                                                <p className="text-dark fw-semibold fs-16 mb-1">Structure Name:</p>
                                                <p className="mb-2">{salaryStructureData.structure_name || 'N/A'}</p>
                                            </Col>
                                            <Col lg={6}>
                                                <p className="text-dark fw-semibold fs-16 mb-1">Company:</p>
                                                <p className="mb-2">{salaryStructureData.company_name || 'N/A'}</p>
                                            </Col>
                                            <Col lg={6}>
                                                <p className="text-dark fw-semibold fs-16 mb-1">Base Salary:</p>
                                                <p className="mb-2">
                                                    {salaryStructureData.base_salary ?
                                                        `৳${parseFloat(salaryStructureData.base_salary).toLocaleString()}` : 'N/A'}
                                                </p>
                                            </Col>
                                            <Col lg={6}>
                                                <p className="text-dark fw-semibold fs-16 mb-1">Salary Type:</p>
                                                <p className="mb-2">
                                                    <span className="badge bg-info text-white fs-12 px-2 py-1">
                                                        {salaryStructureData.salary_type || 'N/A'}
                                                    </span>
                                                </p>
                                            </Col>
                                            <Col lg={6}>
                                                <p className="text-dark fw-semibold fs-16 mb-1">Effective From:</p>
                                                <p className="mb-2">
                                                    {salaryStructureData.effective_from
                                                        ? new Date(salaryStructureData.effective_from).toLocaleDateString()
                                                        : 'N/A'
                                                    }
                                                </p>
                                            </Col>
                                            <Col lg={6}>
                                                <p className="text-dark fw-semibold fs-16 mb-1">Effective To:</p>
                                                <p className="mb-2">
                                                    {salaryStructureData.effective_to
                                                        ? new Date(salaryStructureData.effective_to).toLocaleDateString()
                                                        : 'Active'
                                                    }
                                                </p>
                                            </Col>
                                            {salaryStructureData.custom_base_salary && (
                                                <Col lg={6}>
                                                    <p className="text-dark fw-semibold fs-16 mb-1">Custom Base Salary:</p>
                                                    <p className="mb-2">
                                                        <span className="badge bg-warning text-dark fs-12 px-2 py-1">
                                                            ৳{parseFloat(salaryStructureData.custom_base_salary).toLocaleString()}
                                                        </span>
                                                    </p>
                                                </Col>
                                            )}
                                            {salaryStructureData.custom_hourly_rate && (
                                                <Col lg={6}>
                                                    <p className="text-dark fw-semibold fs-16 mb-1">Custom Hourly Rate:</p>
                                                    <p className="mb-2">
                                                        <span className="badge bg-primary text-white fs-12 px-2 py-1">
                                                            ৳{parseFloat(salaryStructureData.custom_hourly_rate).toLocaleString()}/hr
                                                        </span>
                                                    </p>
                                                </Col>
                                            )}
                                            <Col lg={6}>
                                                <p className="text-dark fw-semibold fs-16 mb-1">Status:</p>
                                                <p className="mb-2">
                                                    <span className={`badge fs-12 px-2 py-1 ${salaryStructureData.is_active
                                                        ? 'bg-success text-white'
                                                        : 'bg-secondary text-white'
                                                        }`}>
                                                        {salaryStructureData.is_active ? 'Active' : 'Inactive'}
                                                    </span>
                                                </p>
                                            </Col>
                                            {salaryStructureData.remarks && (
                                                <Col lg={12}>
                                                    <p className="text-dark fw-semibold fs-16 mb-1">Remarks:</p>
                                                    <p className="mb-2">{salaryStructureData.remarks}</p>
                                                </Col>
                                            )}
                                        </Row>
                                    </div>
                                ) : (
                                    <Alert variant="info">
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                        No salary structure has been assigned to this employee.
                                    </Alert>
                                )}
                            </CardBody>
                        </Card>

                        {/* Detailed Information Tabs */}
                        <EmployeeInformationTabs employee={employeeData} />
                    </Col>

                    <Col xl={4} lg={12}>
                        {/* Work Schedule Widget - Only show if we have data or if it's expected */}
                        <EmployeeWorkSchedule
                            employeeId={employeeId}
                            scheduleData={workScheduleData}
                            hasSchedule={dataAvailability.work_schedule}
                        />

                        {/* Documents */}
                        <EmployeeDocuments employee={employeeData} />

                        {/* Data Summary Card - Enhanced with permissions */}
                        <Card>
                            <CardBody>
                                <h5 className="mb-3">
                                    <IconifyIcon icon="solar:database-broken" className="me-2" />
                                    Data Summary
                                </h5>

                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <span>Total Profile Completion</span>
                                    <span className="badge bg-primary">{completionStats.completionPercentage}%</span>
                                </div>

                                {/* <div className="d-flex justify-content-between align-items-center mb-3">
                                    <span>Completed Sections</span>
                                    <span>{completionStats.completedSections}/{completionStats.totalSections}</span>
                                </div> */}

                                <h6 className="mt-4 mb-2">Available Information:</h6>
                                <div className="d-flex flex-wrap gap-2">
                                    {Object.entries(dataAvailability).map(([key, available]) => {
                                        const label = key.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
                                        return (
                                            <span
                                                key={key}
                                                className={`badge fs-11 ${available ? 'bg-success' : 'bg-secondary'} ${key === 'work_schedule' ? 'opacity-75' : ''
                                                    }`}
                                            >
                                                {label} {key === 'work_schedule' && !available ? '(Optional)' : ''}
                                            </span>
                                        );
                                    })}
                                </div>

                                {/* Action buttons remain the same */}
                                <div className="mt-4 d-grid gap-2">
                                    {uiPermissions.canUpdate && (
                                        <Button variant="outline-primary" onClick={handleEditEmployee}>
                                            <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                            Edit Employee
                                        </Button>
                                    )}

                                    {uiPermissions.canDelete && (
                                        <Button
                                            variant="outline-danger"
                                            onClick={handleSidebarDeleteClick}
                                            disabled={deleteLoading}
                                        >
                                            <IconifyIcon icon="solar:trash-bin-broken" className="me-1" />
                                            {deleteLoading ? 'Deleting...' : 'Delete Employee'}
                                        </Button>
                                    )}

                                    {uiPermissions.canExport && (
                                        <Button
                                            variant="outline-info"
                                            onClick={handlePayrollExportModalOpen}
                                            disabled={payrollExportLoading}
                                        >
                                            <IconifyIcon icon="solar:document-broken" className="me-1" />
                                            {payrollExportLoading ? 'Exporting...' : 'Export Payroll Statement'}
                                        </Button>
                                    )}

                                    <Button variant="outline-secondary" onClick={handleBackToList}>
                                        <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                                        Back to List
                                    </Button>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* ✅ MODAL: Delete Confirmation Modal for sidebar button */}
                <DeleteConfirmationModal
                    show={showDeleteModal}
                    onHide={handleCancelDelete}
                    onConfirm={handleConfirmDelete}
                    loading={deleteLoading}
                    employeeName={getEmployeeName()}
                    employeeId={employeeData?.employee_id}
                />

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
                            <h5>Employee: {getEmployeeName()}</h5>
                            <p className="text-muted">Choose the type of attendance report you want to view</p>
                        </div>

                        <div className="row g-3">
                            <div className="col-md-3">
                                <Card
                                    className="h-100 cursor-pointer border-2 hover-card"
                                    onClick={() => handleAttendanceReportTypeSelection('daily')}
                                    style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                                >
                                    <CardBody className="text-center p-3">
                                        <IconifyIcon icon="solar:calendar-broken" className="fs-40 text-primary mb-3" />
                                        <h6 className="mb-2">Daily Report</h6>
                                        <p className="text-muted small mb-0">View today&apos;s attendance details</p>
                                    </CardBody>
                                </Card>
                            </div>

                            <div className="col-md-3">
                                <Card
                                    className="h-100 cursor-pointer border-2 hover-card"
                                    onClick={() => handleAttendanceReportTypeSelection('weekly')}
                                    style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                                >
                                    <CardBody className="text-center p-3">
                                        <IconifyIcon icon="solar:calendar-linear" className="fs-40 text-success mb-3" />
                                        <h6 className="mb-2">Weekly Report</h6>
                                        <p className="text-muted small mb-0">View current week summary</p>
                                    </CardBody>
                                </Card>
                            </div>

                            <div className="col-md-3">
                                <Card
                                    className="h-100 cursor-pointer border-2 hover-card"
                                    onClick={() => handleAttendanceReportTypeSelection('monthly')}
                                    style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                                >
                                    <CardBody className="text-center p-3">
                                        <IconifyIcon icon="solar:document-text-broken" className="fs-40 text-warning mb-3" />
                                        <h6 className="mb-2">Monthly Report</h6>
                                        <p className="text-muted small mb-0">View current month report</p>
                                    </CardBody>
                                </Card>
                            </div>

                            <div className="col-md-3">
                                <Card
                                    className="h-100 cursor-pointer border-2 hover-card"
                                    onClick={() => handleAttendanceReportTypeSelection('custom_range')}
                                    style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                                >
                                    <CardBody className="text-center p-3">
                                        <IconifyIcon icon="solar:calendar-search-broken" className="fs-40 text-info mb-3" />
                                        <h6 className="mb-2">Custom Range</h6>
                                        <p className="text-muted small mb-0">Export custom date range</p>
                                    </CardBody>
                                </Card>
                            </div>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowAttendanceReportSelectionModal(false)}>
                            Cancel
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Employee Attendance Report Display Modal */}
                <Modal show={showEmployeeAttendanceReportModal} onHide={() => setShowEmployeeAttendanceReportModal(false)} size="xl" centered>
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
                                                        <p className="mb-1">Date: {new Date(attendanceReportData.report_date.date).toLocaleDateString('en-US', {
                                                            weekday: 'long',
                                                            year: 'numeric',
                                                            month: 'long',
                                                            day: 'numeric'
                                                        })}</p>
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
                                                        <p className="mb-1">Week: {attendanceReportData.report_period.week_start} to {attendanceReportData.report_period.week_end}</p>
                                                        <p className="mb-1">Working Days: {attendanceReportData.report_period.working_days}</p>
                                                        <p className="mb-0">Attendance: {attendanceReportData.summary?.attendance_percentage || '0%'}</p>
                                                    </>
                                                )}
                                                {attendanceReportData.report_type === 'monthly' && attendanceReportData.report_period && (
                                                    <>
                                                        <p className="mb-1">Period: {attendanceReportData.report_period.start_date} to {attendanceReportData.report_period.end_date}</p>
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
                                                                <div className="fw-medium">{attendanceReportData.attendance_data.clock_in}</div>
                                                                <small className="text-muted">
                                                                    Location: {attendanceReportData.attendance_data.check_in_location}
                                                                </small>
                                                            </div>
                                                        </div>
                                                        <div className="col-md-4">
                                                            <div className="mb-3">
                                                                <label className="form-label text-muted small">Check Out</label>
                                                                <div className="fw-medium">{attendanceReportData.attendance_data.clock_out}</div>
                                                                <small className="text-muted">
                                                                    Location: {attendanceReportData.attendance_data.check_out_location}
                                                                </small>
                                                            </div>
                                                        </div>
                                                        <div className="col-md-4">
                                                            <div className="mb-3">
                                                                <label className="form-label text-muted small">Work Summary</label>
                                                                <div className="fw-medium">{attendanceReportData.attendance_data.total_worked_hours}h</div>
                                                                <small className="text-muted">
                                                                    Regular: {attendanceReportData.attendance_data.regular_hours}h<br />
                                                                    Overtime: {attendanceReportData.attendance_data.overtime_hours}h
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
                                        <div className="col-md-2">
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
                                        <div className="col-md-2">
                                            <div className="text-center p-3 bg-secondary bg-opacity-10 rounded">
                                                <h4 className="text-secondary mb-1">{attendanceReportData.summary.on_leave_days || 0}</h4>
                                                <small className="text-muted">On Leave</small>
                                            </div>
                                        </div>
                                        <div className="col-md-2">
                                            <div className="text-center p-3 bg-primary bg-opacity-10 rounded">
                                                <h4 className="text-primary mb-1">{attendanceReportData.time_summary?.total_worked_hours || '0.0'}h</h4>
                                                <small className="text-muted">Total Hours</small>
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
                                                    <h4 className="text-primary">{attendanceReportData.time_summary.total_worked_hours}h</h4>
                                                    <p className="mb-0">Total Work Hours</p>
                                                </CardBody>
                                            </Card>
                                        </div>
                                        <div className="col-md-4">
                                            <Card className="bg-success bg-opacity-10 border-success">
                                                <CardBody className="text-center">
                                                    <h4 className="text-success">{attendanceReportData.time_summary.average_daily_hours}h</h4>
                                                    <p className="mb-0">Average Daily Hours</p>
                                                </CardBody>
                                            </Card>
                                        </div>
                                        <div className="col-md-4">
                                            <Card className="bg-warning bg-opacity-10 border-warning">
                                                <CardBody className="text-center">
                                                    <h4 className="text-warning">{attendanceReportData.time_summary.total_overtime_hours}h</h4>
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
                                                    <th>Notes</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {/* Use different field names based on report type */}
                                                {(attendanceReportData.report_type === 'weekly' ? attendanceReportData.daily_attendance : attendanceReportData.detailed_attendance)?.map((record, idx) => (
                                                    <tr key={idx} className={record.is_non_working_day ? 'table-secondary' : ''}>
                                                        <td>{record.date}</td>
                                                        <td>{record.weekday}</td>
                                                        <td>{record.clock_in}</td>
                                                        <td>{record.clock_out}</td>
                                                        <td>{record.total_worked_hours}h</td>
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
                                                            {record.notes && record.notes.length > 30 ? (
                                                                <div>
                                                                    <small className="text-muted">
                                                                        {record.notes.substring(0, 30)}...
                                                                    </small>
                                                                    <Button
                                                                        variant="link"
                                                                        size="sm"
                                                                        className="p-0 ms-1 text-decoration-none"
                                                                        onClick={() => {
                                                                            // Add notes modal functionality here
                                                                            alert(record.notes);
                                                                        }}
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
                        <Button variant="secondary" onClick={() => {
                            setShowAttendanceReportModal(false);
                            setAttendanceReportData(null);
                        }}>
                            Close
                        </Button>

                        {/* Export Buttons */}
                        {attendanceReportData && uiPermissions.canExportAttendance && (
                            <>
                                {/* PDF Export */}
                                <Button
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
                                </Button>

                                {/* Excel Export */}
                                {uiPermissions.canExcelExport && (
                                    <Button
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
                                    </Button>
                                )}
                            </>
                        )}

                        {/* Refresh Button */}
                        {attendanceReportData && uiPermissions.canViewAttendance && (
                            <Button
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
                            </Button>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Custom Range Export Modal */}
                <Modal show={showAttendanceCustomRangeModal} onHide={() => setShowAttendanceCustomRangeModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:calendar-search-broken" className="me-2" />
                            Custom Range Export
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="text-center mb-4">
                            <h5>Employee: {getEmployeeName()}</h5>
                        </div>

                        <Row className="mb-3">
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label>Start Date</Form.Label>
                                    <Form.Control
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
                                    <Form.Control
                                        type="date"
                                        value={customRangeEndDate}
                                        onChange={(e) => setCustomRangeEndDate(e.target.value)}
                                        min={customRangeStartDate}
                                        max={new Date().toISOString().split('T')[0]}
                                    />
                                </Form.Group>
                            </Col>
                        </Row>

                        <div className="row g-3 mb-4">
                            <div className="col-6">
                                <Card
                                    className={`h-100 cursor-pointer border-2 ${selectedAttendanceExportFormat === 'pdf' ? 'border-danger bg-danger bg-opacity-10' : 'border-light'}`}
                                    onClick={() => setSelectedAttendanceExportFormat('pdf')}
                                    style={{ cursor: 'pointer' }}
                                >
                                    <CardBody className="text-center p-3">
                                        <IconifyIcon icon="solar:file-text-broken" className="fs-40 text-danger mb-2" />
                                        <h6 className="mb-1">PDF Report</h6>
                                        <small className="text-muted">Formatted document</small>
                                    </CardBody>
                                </Card>
                            </div>
                            {uiPermissions.canExportExcel && (
                                <div className="col-6">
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
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowAttendanceCustomRangeModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant={selectedAttendanceExportFormat === 'pdf' ? 'danger' : 'success'}
                            onClick={() => {
                                exportCustomRangeAttendance(
                                    employeeData.employee_id,
                                    selectedAttendanceExportFormat,
                                    customRangeStartDate,
                                    customRangeEndDate
                                );
                            }}
                            disabled={!customRangeStartDate || !customRangeEndDate || attendanceExportLoading}
                        >
                            <IconifyIcon
                                icon={selectedAttendanceExportFormat === 'pdf' ? 'solar:file-text-broken' : 'solar:file-excel-broken'}
                                className="me-2"
                            />
                            Export {selectedAttendanceExportFormat.toUpperCase()}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Payroll Export Modal */}
                <Modal
                    show={showPayrollExportModal}
                    onHide={handlePayrollExportModalClose}
                    centered
                >
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-broken" className="me-2" />
                            Export Payroll Statement
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Alert variant="info" className="mb-4">
                            <h6 className="alert-heading">
                                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                Export Information
                            </h6>
                            <div className="mb-2">
                                <strong>Employee:</strong> {getEmployeeName()}
                            </div>
                            <div className="mb-2">
                                <strong>Employee ID:</strong> {employeeData?.employee_id}
                            </div>
                            <div className="mb-0">
                                Select the month and year for the payroll statement you want to export.
                            </div>
                        </Alert>

                        {/* Add Error Display */}
                        {payrollExportError && (
                            <Alert variant="danger" className="mb-3">
                                <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                {payrollExportError}
                            </Alert>
                        )}

                        {/* Format Selection - Only show if user has excel export permission */}
                        {uiPermissions.canExportExcel && (
                            <Row className="mb-3">
                                <Col md={12}>
                                    <Form.Group>
                                        <Form.Label className="fw-medium">
                                            Export Format <span className="text-danger">*</span>
                                        </Form.Label>
                                        <div className="d-flex gap-3">
                                            <Form.Check
                                                type="radio"
                                                id="format-pdf"
                                                name="exportFormat"
                                                label="PDF Format"
                                                checked={payrollExportFormat === 'pdf'}
                                                onChange={() => setPayrollExportFormat('pdf')}
                                                disabled={payrollExportLoading}
                                            />
                                            <Form.Check
                                                type="radio"
                                                id="format-excel"
                                                name="exportFormat"
                                                label="Excel Format"
                                                checked={payrollExportFormat === 'excel'}
                                                onChange={() => setPayrollExportFormat('excel')}
                                                disabled={payrollExportLoading}
                                            />
                                        </div>
                                    </Form.Group>
                                </Col>
                            </Row>
                        )}

                        <Row className="mb-3">
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="fw-medium">
                                        Month <span className="text-danger">*</span>
                                    </Form.Label>
                                    <Form.Select
                                        value={payrollExportConfig.month}
                                        onChange={(e) => {
                                            setPayrollExportConfig(prev => ({
                                                ...prev,
                                                month: e.target.value
                                            }));
                                            setPayrollExportError(''); // Clear error when user makes changes
                                        }}
                                        disabled={payrollExportLoading}
                                    >
                                        <option value="">Select Month...</option>
                                        <option value="1">January</option>
                                        <option value="2">February</option>
                                        <option value="3">March</option>
                                        <option value="4">April</option>
                                        <option value="5">May</option>
                                        <option value="6">June</option>
                                        <option value="7">July</option>
                                        <option value="8">August</option>
                                        <option value="9">September</option>
                                        <option value="10">October</option>
                                        <option value="11">November</option>
                                        <option value="12">December</option>
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="fw-medium">
                                        Year <span className="text-danger">*</span>
                                    </Form.Label>
                                    <Form.Select
                                        value={payrollExportConfig.year}
                                        onChange={(e) => {
                                            setPayrollExportConfig(prev => ({
                                                ...prev,
                                                year: e.target.value
                                            }));
                                            setPayrollExportError(''); // Clear error when user makes changes
                                        }}
                                        disabled={payrollExportLoading}
                                    >
                                        <option value="">Select Year...</option>
                                        {Array.from({ length: 5 }, (_, i) => {
                                            const year = new Date().getFullYear() - 2 + i;
                                            return (
                                                <option key={year} value={year}>{year}</option>
                                            );
                                        })}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                        </Row>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handlePayrollExportModalClose}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handlePayrollExportDownload}
                            disabled={!payrollExportConfig.month || !payrollExportConfig.year || payrollExportLoading}
                        >
                            {payrollExportLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" />
                                    Exporting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:download-broken" className="me-1" />
                                    Export Statement
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default EmployeeDetailsPage;