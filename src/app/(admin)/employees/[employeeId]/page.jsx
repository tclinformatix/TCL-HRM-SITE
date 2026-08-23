'use client';
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import {
    getEmployeeDetailById,
    getEmployeeWorkSchedule,
    getEmployeeCurrentSalaryStructure,
    deleteEmployeeSalaryStructureAssignment
} from '@/helpers/employeeData';
import EmployeeProfileCard from './components/EmployeeProfileCard';

import EmployeeInformationTabs from './components/EmployeeInformationTabs';
import EmployeeWorkSchedule from './components/EmployeeWorkSchedule';
import EmployeeDocuments from './components/EmployeeDocuments';
import DeleteConfirmationModal from './components/DeleteConfirmationModal';
import { Card, CardBody, Col, Row, Alert, Modal, Form, Spinner, CardHeader, Badge, Dropdown } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import RichActionDropdown from '@/components/ui/RichActionDropdown';
import AppModal from '@/components/ui/AppModal';
import ReportSelectionModal from '@/app/(admin)/attendance/record-attendance/modals/ReportSelectionModal';
import EmployeeReportModal from '@/app/(admin)/attendance/record-attendance/modals/EmployeeReportModal';
import CustomRangeExportModal from '@/app/(admin)/attendance/record-attendance/modals/CustomRangeExportModal';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import useModulePermissions from '@/hooks/useModulePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import Link from 'next/link';
import BaseURL from '@/components/utils/BaseURL';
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
import { secureTokenManager } from '@/utils/secureTokenManager';
import { showToast } from '@/utils/toast';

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

    // ✅ PERMISSIONS: Hook for employee-list permissions using standardized useModulePermissions
    const { loading: permissionsLoading, can } = useModulePermissions('employee-list', [
        'view',
        'update',
        'delete',
        'export',
        'excel_export'
    ]);

    // ✅ PERMISSIONS: UI permissions object (mapped for backwards compatibility)
    const uiPermissions = useMemo(() => ({
        canView: can.view,
        canUpdate: can.update,
        canDelete: can.delete,
        canExport: can.export,
        canExportExcel: can.excelExport || can.excel_export,
        isReadOnly: can.view && !can.update && !can.delete,
        isSuperUser: false
    }), [can]);

    // Main state
    const [employeeData, setEmployeeData] = useState(null);
    const employeeDataRef = useRef(null);
    const hasShownToastRef = useRef(false);

    useEffect(() => {
        employeeDataRef.current = employeeData;
    }, [employeeData]);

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
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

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
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // Optimized alert function
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 4000);
    }, []);

    const fetchEmployeeDetails = useCallback(async () => {
        try {
            if (!employeeDataRef.current) {
                setLoading(true);
            }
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

            // Trigger profile incomplete toast notification on load if incomplete
            const totalSections = 11;
            const completedSections = Object.values(availability).filter(Boolean).length;
            const completionPercentage = Math.round((completedSections / totalSections) * 100);
            if (!hasShownToastRef.current && completionPercentage < 100) {
                hasShownToastRef.current = true;
                const missingSections = Object.entries(availability)
                    .filter(([key, value]) => !value && key !== 'work_schedule')
                    .map(([key]) => key.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()));
                const missingText = missingSections.length > 0 
                    ? ` Missing: ${missingSections.join(', ')}`
                    : '';
                showToast(`Profile Incomplete: This employee's profile is ${completionPercentage}% complete.${missingText}`, 'warning');
            }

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

    const handleExportReport = useCallback((reportType, format, employeeId, date) => {
        if (format === 'pdf') {
            exportEmployeePDF(reportType, employeeId, date);
        } else {
            exportEmployeeExcel(reportType, employeeId, date);
        }
    }, [exportEmployeePDF, exportEmployeeExcel]);

    const getStatusColor = useCallback((status) => {
        if (!status) return 'light';
        const colors = {
            'present': 'success',
            'absent': 'danger',
            'late': 'warning',
            'half day': 'info',
            'on leave': 'secondary',
            'exchanged leave': 'dark',
            'holiday': 'primary',
            'weekend': 'dark',
            'no_record': 'light'
        };
        return colors[status.toLowerCase()] || 'light';
    }, []);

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
                showAlert(`Employee "${employeeName}" has been successfully deleted.`);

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

    const handleHeaderDelete = async () => {
        const employeeName = `${employeeData?.employee_full_name || ''}`.trim();
        await handleDeleteEmployee(employeeData.employee_id, employeeName);
    };

    const handleSidebarDeleteClick = () => {
        if (!uiPermissions.canDelete) {
            setError('You do not have permission to delete employees');
            setTimeout(() => setError(''), 3000);
            return;
        }
        setShowDeleteModal(true);
    };


    const handleConfirmDelete = () => {
        const employeeName = `${employeeData.employee_full_name}`.trim();
        setShowDeleteModal(false);
        handleDeleteEmployee(employeeData.employee_id, employeeName);
    };


    const handleCancelDelete = () => {
        setShowDeleteModal(false);
    };

    useEffect(() => {

        if (employeeId && !permissionsLoading && uiPermissions.canView) {
            fetchEmployeeDetails();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [employeeId, permissionsLoading, uiPermissions.canView, fetchEmployeeDetails]);

    const handleRetry = () => {
        fetchEmployeeDetails();
    };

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
            'exchanged leave': 'dark',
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
                <DetailsPageHeader title="Employee Details" onBack={handleBackToList} />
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
                <DetailsPageHeader title="Employee Details" onBack={handleBackToList} />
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
                    <DetailsPageHeader title="Employee Details" onBack={handleBackToList} />
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardBody className="text-center py-5">
                                    <IconifyIcon icon="solar:danger-circle-broken" className="fs-48 text-danger mb-3" />
                                    <h5 className="text-danger">Error Loading Employee</h5>
                                    <p className="text-muted mb-3">{error}</p>
                                    <div className="d-flex gap-2 justify-content-center">
                                        {uiPermissions.canView && (
                                            <AppButton variant="primary" onClick={handleRetry}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Try Again
                                            </AppButton>
                                        )}
                                        <AppButton variant="outline-secondary" onClick={handleBackToList}>
                                            <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                                            Back to List
                                        </AppButton>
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
                    <DetailsPageHeader title="Employee Details" onBack={handleBackToList} />
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardBody className="text-center py-5">
                                    <IconifyIcon icon="solar:user-broken" className="fs-48 text-muted mb-3" />
                                    <h5 className="text-muted">Employee Not Found</h5>
                                    <p className="text-muted mb-3">The employee with ID &quot;{employeeId}&quot; could not be found.</p>
                                    <AppButton variant="outline-secondary" onClick={handleBackToList}>
                                        <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                                        Back to List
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
        // ✅ PERMISSIONS: PageAccessGuard wrapper
        <PageAccessGuard featureName="employee-list" requiredAction="view">
            <>
                <DetailsPageHeader
                    record={employeeData}
                    can={can}
                    modelName="Employee"
                    title={employeeData ? `${employeeData.contact_information?.employee_id_details?.employee_full_name || [employeeData.employee_first_name, employeeData.employee_middle_name, employeeData.employee_last_name].filter(Boolean).join(' ')}` : 'Employee Details'}
                    subTitle={employeeData ? `Employee ID: ${employeeData.employee_id}` : ''}
                    onBack={handleBackToList}
                    canDelete={uiPermissions.canDelete}
                    onDelete={handleHeaderDelete}
                    deleteMessage="Are you sure you want to permanently delete this employee?"
                    extraActions={
                        <RichActionDropdown
                            label="Actions"
                            icon="solar:menu-dots-bold"
                            variant="soft-primary"
                            size="sm"
                            align="end"
                            menuWidth="200px"
                            items={[
                                {
                                    label: 'Export Payroll',
                                    icon: 'solar:document-broken',
                                    iconVariant: 'primary',
                                    visible: uiPermissions.canExport,
                                    onClick: handlePayrollExportModalOpen
                                },
                                {
                                    label: 'Attendance Reports',
                                    icon: 'solar:chart-broken',
                                    iconVariant: 'info',
                                    visible: uiPermissions.canExport,
                                    onClick: () => handleAttendanceReportClick(employeeId)
                                }
                            ]}
                        />
                    }
                />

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



                <Row className="gy-4">
                    {/* Left Column: Sidebar Profile */}
                    <Col lg={4} className="align-self-start">
                        <EmployeeProfileCard
                            employee={employeeData}
                            companies={companies}
                            departments={departments}
                            designations={designations}
                            locations={locations}
                            uiPermissions={uiPermissions}
                            onRefresh={fetchEmployeeDetails}
                        />
                    </Col>

                    {/* Right Column: Information & Statistics */}
                    <Col lg={8}>
                        <EmployeeInformationTabs
                            employee={employeeData}
                            salaryStructureData={salaryStructureData}
                            salaryStructureLoading={salaryStructureLoading}
                            workScheduleData={workScheduleData}
                            hasSchedule={dataAvailability.work_schedule}
                            onRefresh={fetchEmployeeDetails}
                            uiPermissions={uiPermissions}
                        />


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
                <ReportSelectionModal
                    show={showAttendanceReportSelectionModal}
                    onHide={() => setShowAttendanceReportSelectionModal(false)}
                    selectedEmployeeForReport={employeeData?.employee_id}
                    employeeData={[{
                        employee_id: employeeData?.employee_id,
                        employee_name: getEmployeeName(),
                        employee_designation: employeeData?.employment_details?.designation || 'Not Assigned',
                        employee_department: employeeData?.employment_details?.department || 'Not Assigned',
                        employee_company: employeeData?.employment_details?.company || 'Not Assigned'
                    }]}
                    selectedDate={new Date().toISOString().split('T')[0]}
                    onSelectReportType={handleAttendanceReportTypeSelection}
                />

                {/* Employee Attendance Report Display Modal */}
                <EmployeeReportModal
                    show={showEmployeeAttendanceReportModal}
                    onHide={() => setShowEmployeeAttendanceReportModal(false)}
                    reportData={attendanceReportData}
                    loading={attendanceReportLoading}
                    onNotesView={(notes) => showToast(notes, 'info')}
                    onExportReport={handleExportReport}
                    uiPermissions={uiPermissions}
                    submitting={attendanceExportLoading}
                />

                {/* Custom Range Export Modal */}
                <CustomRangeExportModal
                    show={showAttendanceCustomRangeModal}
                    onHide={() => setShowAttendanceCustomRangeModal(false)}
                    customRangeType="employee"
                    selectedEmployeeForReport={employeeData?.employee_id}
                    employeeData={[{
                        employee_id: employeeData?.employee_id,
                        employee_full_name: getEmployeeName()
                    }]}
                    companies={[{
                        id: employeeData?.employment_details?.company_id || employeeData?.employment_details?.company || '',
                        name: employeeData?.employment_details?.company || 'Not Assigned'
                    }]}
                    selectedCompany={employeeData?.employment_details?.company_id || employeeData?.employment_details?.company || ''}
                    uiPermissions={uiPermissions}
                    onSubmit={({ startDate, endDate, format }) => {
                        exportCustomRangeAttendance(
                            employeeData.employee_id,
                            format,
                            startDate,
                            endDate
                        );
                    }}
                    submitting={attendanceExportLoading}
                />

                {/* Payroll Export Modal */}
                <AppModal
                    show={showPayrollExportModal}
                    onHide={handlePayrollExportModalClose}
                    title={
                        <>
                            <IconifyIcon icon="solar:document-broken" className="me-2" />
                            Export Payroll Statement
                        </>
                    }
                    onSubmit={(e) => {
                        e.preventDefault();
                        handlePayrollExportDownload();
                    }}
                    submitLabel="Export Statement"
                    submitIcon="solar:download-broken"
                    submitDisabled={!payrollExportConfig.month || !payrollExportConfig.year || payrollExportLoading}
                    submitting={payrollExportLoading}
                >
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
                </AppModal>
            </>
        </PageAccessGuard>
    );
};

export default EmployeeDetailsPage;