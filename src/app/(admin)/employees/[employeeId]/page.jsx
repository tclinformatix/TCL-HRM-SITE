'use client';
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import {
    deleteEmployeeSalaryStructureAssignment
} from '@/helpers/employeeData';
import EmployeeProfileCard from './components/EmployeeProfileCard';
import { employeeApi } from '../employee-list/utils/employeeApi';
import { employeeDetailAPI } from './utils/employeeDetailApi';

import EmployeeInformationTabs from './components/EmployeeInformationTabs';
import EmployeeWorkSchedule from './components/EmployeeWorkSchedule';
import EmployeeDocuments from './components/EmployeeDocuments';
import EmployeeStatusHistoryCard from './components/EmployeeStatusHistoryCard';
import DeleteConfirmationModal from './modals/DeleteConfirmationModal';
import PayrollExportModal from './modals/PayrollExportModal';
import { Card, CardBody, Col, Row, Alert, Modal, Form, Spinner, CardHeader, Badge, Dropdown } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import LoadingComponent from '@/components/ui/LoadingComponent';
import RichActionDropdown from '@/components/ui/RichActionDropdown';
import AppModal from '@/components/ui/AppModal';
import ReportSelectionModal from '@/app/(admin)/attendance/record-attendance/modals/ReportSelectionModal';
import EmployeeReportModal from '@/app/(admin)/attendance/record-attendance/modals/EmployeeReportModal';
import CustomRangeExportModal from '@/app/(admin)/attendance/record-attendance/modals/CustomRangeExportModal';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { guideAnchor } from '@/guidance/anchor';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useBulkPagePermissions } from '@/hooks/usePermissions';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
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
    const searchParams = useSearchParams();
    const employeeId = params.employeeId;
    const activeTab = searchParams.get('tab') || 'personal_info';

    // ✅ PERMISSIONS: Hook for employee-list permissions using standardized useModulePermissions
    const { loading: permissionsLoading, can } = useModulePermissions('employee', [
        'view',
        'update',
        'delete',
        'export',
        'excel_export',
        'audit-view',
        'audit-view-model'
    ]);

    // ✅ PERMISSIONS: UI permissions object (mapped for backwards compatibility)
    const uiPermissions = useMemo(() => ({
        canView: can.view,
        canUpdate: can.update,
        canDelete: can.delete,
        canExport: can.export,
        canExportExcel: can.excelExport || can.excel_export,
        canAuditView: can.auditView,
        canAuditViewModel: can.auditViewModel,
        isReadOnly: can.view && !can.update && !can.delete,
        isSuperUser: false
    }), [can]);

    // Sub-module permissions will be verified locally inside each tab component on mount.

    // Main state
    const [employeeData, setEmployeeData] = useState(null);
    const employeeDataRef = useRef(null);
    const hasShownToastRef = useRef(false);

    useEffect(() => {
        employeeDataRef.current = employeeData;
    }, [employeeData]);

    const [workScheduleData, setWorkScheduleData] = useState(null);
    const workScheduleDataRef = useRef(null);
    useEffect(() => {
        workScheduleDataRef.current = workScheduleData;
    }, [workScheduleData]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [salaryStructureData, setSalaryStructureData] = useState(null);
    const salaryStructureDataRef = useRef(null);
    useEffect(() => {
        salaryStructureDataRef.current = salaryStructureData;
    }, [salaryStructureData]);

    const [salaryStructureLoading, setSalaryStructureLoading] = useState(false);
    const [showSalaryDeleteModal, setShowSalaryDeleteModal] = useState(false);
    const [salaryToDelete, setSalaryToDelete] = useState(null);
    const [showPayrollExportModal, setShowPayrollExportModal] = useState(false);
    const [payrollExportLoading, setPayrollExportLoading] = useState(false);

    // ✅ MODAL: State for delete confirmation modal (for sidebar button)
    const [showDeleteModal, setShowDeleteModal] = useState(false);

    const [showAttendanceReportSelectionModal, setShowAttendanceReportSelectionModal] = useState(false);
    const [showEmployeeAttendanceReportModal, setShowEmployeeAttendanceReportModal] = useState(false);
    const [showAttendanceCustomRangeModal, setShowAttendanceCustomRangeModal] = useState(false);
    const [attendanceReportData, setAttendanceReportData] = useState(null);
    const [attendanceReportLoading, setAttendanceReportLoading] = useState(false);
    const [attendanceExportLoading, setAttendanceExportLoading] = useState(false);

    const fetchEmployeeDetails = useCallback(async (forceRefetch = false) => {
        try {
            if (!employeeDataRef.current) {
                setLoading(true);
            }
            setError(null);

            // 1. Fetch main employee details if not loaded or forceRefetch is true
            let employeeResponse = employeeDataRef.current;
            if (!employeeResponse || forceRefetch) {
                // Fetch the basic profile data from `/api/employee/employee/{employeeId}/detail/`
                employeeResponse = await employeeApi.getById(employeeId);

                // Initialize placeholders for all tab structures if they don't exist
                if (!employeeResponse.personal_information) employeeResponse.personal_information = null;
                if (!employeeResponse.contact_information) employeeResponse.contact_information = null;
                if (!employeeResponse.educational_information) employeeResponse.educational_information = null;
                if (!employeeResponse.work_experience) employeeResponse.work_experience = null;
                if (!employeeResponse.nationality_information) employeeResponse.nationality_information = null;
                if (!employeeResponse.medical_history) employeeResponse.medical_history = null;
                if (!employeeResponse.police_case_information) employeeResponse.police_case_information = null;
                if (!employeeResponse.bank_information) employeeResponse.bank_information = null;
            }

            // 2. Fetch specific tab data only when needed (lazy tab fetching)
            if (activeTab === 'personal_info' && !employeeResponse.personal_information) {
                try {
                    employeeResponse.personal_information = await employeeDetailAPI.getPersonalDetails(employeeId);
                } catch (e) {
                    console.warn('[fetchEmployeeDetails] Personal details not found / failed:', e.message);
                }
            } else if (activeTab === 'nationality' && !employeeResponse.nationality_information) {
                try {
                    employeeResponse.nationality_information = await employeeDetailAPI.getNationalityDetails(employeeId);
                } catch (e) {
                    console.warn('[fetchEmployeeDetails] Nationality details not found / failed:', e.message);
                }
            } else if (activeTab === 'contact' && !employeeResponse.contact_information) {
                try {
                    employeeResponse.contact_information = await employeeDetailAPI.getContactDetails(employeeId);
                } catch (e) {
                    console.warn('[fetchEmployeeDetails] Contact details not found / failed:', e.message);
                }
            } else if (activeTab === 'education_career') {
                if (!employeeResponse.educational_information) {
                    try {
                        employeeResponse.educational_information = await employeeDetailAPI.getEducationalDetails(employeeId);
                    } catch (e) {
                        console.warn('[fetchEmployeeDetails] Educational details not found / failed:', e.message);
                    }
                }
                if (!employeeResponse.work_experience) {
                    try {
                        employeeResponse.work_experience = await employeeDetailAPI.getWorkExperience(employeeId);
                    } catch (e) {
                        console.warn('[fetchEmployeeDetails] Work experience not found / failed:', e.message);
                    }
                }
            } else if (activeTab === 'bank' && !employeeResponse.bank_information) {
                try {
                    employeeResponse.bank_information = await employeeDetailAPI.getBankInfo(employeeId);
                } catch (e) {
                    console.warn('[fetchEmployeeDetails] Bank info not found / failed:', e.message);
                }
            } else if (activeTab === 'compliance_health') {
                if (!employeeResponse.medical_history) {
                    try {
                        employeeResponse.medical_history = await employeeDetailAPI.getMedicalHistory(employeeId);
                    } catch (e) {
                        console.warn('[fetchEmployeeDetails] Medical history not found / failed:', e.message);
                    }
                }
                if (!employeeResponse.police_case_information) {
                    try {
                        employeeResponse.police_case_information = await employeeDetailAPI.getPoliceCase(employeeId);
                    } catch (e) {
                        console.warn('[fetchEmployeeDetails] Police case not found / failed:', e.message);
                    }
                }
            }

            // 3. Fetch work schedule dynamically for schedule tab
            if (activeTab === 'schedule') {
                if (!workScheduleDataRef.current || forceRefetch) {
                    try {
                        const scheduleResponse = await employeeDetailAPI.getWorkSchedule(employeeId);
                        setWorkScheduleData(scheduleResponse);
                    } catch (scheduleError) {
                        setWorkScheduleData(null);
                    }
                }
            }

            // 4. Fetch salary structure dynamically for salary tab
            if (activeTab === 'salary') {
                if (!salaryStructureDataRef.current || forceRefetch) {
                    try {
                        setSalaryStructureLoading(true);
                        const salaryResponse = await employeeDetailAPI.getSalaryStructureAssignment(employeeId);
                        setSalaryStructureData(salaryResponse);
                    } catch (salaryError) {
                        console.log('No salary structure found for employee:', salaryError.message);
                        setSalaryStructureData(null);
                    } finally {
                        setSalaryStructureLoading(false);
                    }
                }
            }

            setEmployeeData({ ...employeeResponse });

        } catch (error) {
            console.error('Error fetching employee details:', error);
            setError(error.message);
        } finally {
            setLoading(false);
        }
    }, [employeeId, activeTab]);

    const handlePayrollExportModalOpen = () => {
        if (!uiPermissions.canExport && !uiPermissions.canExportExcel) {
            showToast('You do not have permission to export payroll statements', 'error');
            return;
        }
        setShowPayrollExportModal(true);
    };

    const handlePayrollExportModalClose = () => {
        setShowPayrollExportModal(false);
    };

    const handlePayrollExportDownload = async ({ month, year, format }) => {
        const canExport = format === 'excel' ? uiPermissions.canExportExcel : uiPermissions.canExport;
        if (!canExport) {
            showToast(`You do not have permission to export ${format.toUpperCase()} payroll statements`, 'error');
            return;
        }

        if (!employeeData?.employee_company) {
            showToast('Employee company information is required for export', 'error');
            return;
        }

        try {
            setPayrollExportLoading(true);
            await employeeDetailAPI.exportPayrollDoc({
                month,
                year,
                company: employeeData.employee_company,
                fileFormat: format,
                employeeId
            });
            setShowPayrollExportModal(false);
            showToast('Payroll statement exported successfully', 'success');
        } catch (error) {
            console.error('Error exporting payroll statement:', error);
            showToast(error.message || 'Failed to export payroll statement. Please try again.', 'error');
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
            showToast('You do not have permission to generate reports', 'error');
            return;
        }

        if (!employeeData?.employee_company || !employeeId) {
            showToast('Company and employee information required', 'error');
            return;
        }

        try {
            setAttendanceReportLoading(true);
            const data = await employeeDetailAPI.getEmployeeMonthlyReport({
                employeeId,
                month,
                companyId: employeeData.employee_company
            });
            setAttendanceReportData({
                ...data,
                report_type: 'monthly'
            });
        } catch (error) {
            console.error('Error fetching employee monthly report:', error);
            showToast('Failed to fetch employee monthly report: ' + error.message, 'error');
        } finally {
            setAttendanceReportLoading(false);
        }
    }, [uiPermissions.canView, employeeData]);

    const fetchEmployeeDailyReport = useCallback(async (employeeId, date) => {
        if (!uiPermissions.canView) {
            showToast('You do not have permission to generate reports', 'error');
            return;
        }

        if (!employeeData?.employee_company || !employeeId || !date) {
            showToast('Company, employee, and date information required', 'error');
            return;
        }

        try {
            setAttendanceReportLoading(true);
            const data = await employeeDetailAPI.getEmployeeDailyReport({
                employeeId,
                date,
                companyId: employeeData.employee_company
            });
            setAttendanceReportData({
                ...data,
                report_type: 'daily'
            });
        } catch (error) {
            console.error('Error fetching employee daily report:', error);
            showToast('Failed to fetch employee daily report: ' + error.message, 'error');
        } finally {
            setAttendanceReportLoading(false);
        }
    }, [uiPermissions.canView, employeeData]);

    const fetchEmployeeWeeklyReport = useCallback(async (employeeId, date) => {
        if (!uiPermissions.canView) {
            showToast('You do not have permission to generate reports', 'error');
            return;
        }

        if (!employeeData?.employee_company || !employeeId || !date) {
            showToast('Company, employee, and date information required', 'error');
            return;
        }

        try {
            setAttendanceReportLoading(true);
            const data = await employeeDetailAPI.getEmployeeWeeklyReport({
                employeeId,
                date,
                companyId: employeeData.employee_company
            });
            setAttendanceReportData({
                ...data,
                report_type: 'weekly'
            });
        } catch (error) {
            console.error('Error fetching employee weekly report:', error);
            showToast('Failed to fetch employee weekly report: ' + error.message, 'error');
        } finally {
            setAttendanceReportLoading(false);
        }
    }, [uiPermissions.canView, employeeData]);

    // ADD EXPORT FUNCTIONS
    const exportEmployeePDF = useCallback(async (reportType, employeeId, date) => {
        if (!uiPermissions.canExport) {
            showToast('You do not have permission to export reports', 'error');
            return;
        }

        try {
            setAttendanceExportLoading(true);
            await employeeDetailAPI.exportEmployeePdf({
                reportType,
                employeeId,
                date,
                companyId: employeeData.employee_company
            });
        } catch (error) {
            console.error(`Error exporting ${reportType} PDF:`, error);
            showToast(`Failed to export ${reportType} PDF report: ` + (error.message || ''), 'error');
        } finally {
            setAttendanceExportLoading(false);
        }
    }, [uiPermissions.canExport, employeeData]);

    const exportEmployeeExcel = useCallback(async (reportType, employeeId, date) => {
        if (!uiPermissions.canExportExcel) {
            showToast('You do not have permission to export Excel reports', 'error');
            return;
        }

        try {
            setAttendanceExportLoading(true);
            await employeeDetailAPI.exportEmployeeExcel({
                reportType,
                employeeId,
                date,
                companyId: employeeData.employee_company
            });
        } catch (error) {
            console.error(`Error exporting ${reportType} Excel:`, error);
            showToast(`Failed to export ${reportType} Excel report: ` + (error.message || ''), 'error');
        } finally {
            setAttendanceExportLoading(false);
        }
    }, [uiPermissions.canExportExcel, employeeData]);

    const exportCustomRangeAttendance = useCallback(async (employeeId, format, startDate, endDate) => {
        const canExport = format === 'pdf' ? uiPermissions.canExport : uiPermissions.canExportExcel;

        if (!canExport) {
            showToast(`You do not have permission to export ${format.toUpperCase()} reports`, 'error');
            return;
        }

        try {
            setAttendanceExportLoading(true);
            await employeeDetailAPI.exportEmployeeCustomRange({
                employeeId,
                format,
                startDate,
                endDate,
                companyId: employeeData.employee_company
            });
            showToast(`Custom range ${format.toUpperCase()} report exported successfully`, 'success');
        } catch (error) {
            console.error(`Error exporting custom range ${format}:`, error);
            showToast(`Failed to export custom range ${format.toUpperCase()} report: ` + (error.message || ''), 'error');
        } finally {
            setAttendanceExportLoading(false);
        }
    }, [uiPermissions.canExport, uiPermissions.canExportExcel, employeeData]);

    // ADD HANDLER FUNCTIONS
    const handleAttendanceReportClick = useCallback(() => {
        if (!uiPermissions.canView) {
            showToast('You do not have permission to view attendance reports', 'error');
            return;
        }
        setShowAttendanceReportSelectionModal(true);
    }, [uiPermissions.canView]);

    const handleAttendanceReportTypeSelection = useCallback((reportType, targetDate) => {
        setShowAttendanceReportSelectionModal(false);

        if (reportType === 'custom_range') {
            setShowAttendanceCustomRangeModal(true);
            return;
        }

        const activeDate = targetDate || new Date().toISOString().split('T')[0];

        if (reportType === 'monthly') {
            const month = activeDate.slice(0, 7);
            fetchEmployeeMonthlyReport(employeeData.employee_id, month);
        } else if (reportType === 'weekly') {
            fetchEmployeeWeeklyReport(employeeData.employee_id, activeDate);
        } else {
            fetchEmployeeDailyReport(employeeData.employee_id, activeDate);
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

    const handleRefreshAttendanceReport = useCallback(() => {
        if (!employeeData?.employee_id || !attendanceReportData) return;
        const employeeId = employeeData.employee_id;
        const reportType = attendanceReportData.report_type;

        let activeDate = new Date().toISOString().split('T')[0];
        if (reportType === 'daily') {
            activeDate = attendanceReportData.report_date?.date || activeDate;
        } else if (reportType === 'weekly') {
            activeDate = attendanceReportData.report_period?.week_start || activeDate;
        } else if (reportType === 'monthly') {
            activeDate = attendanceReportData.report_period?.start_date || activeDate;
        }

        if (reportType === 'monthly') {
            const month = activeDate.slice(0, 7);
            fetchEmployeeMonthlyReport(employeeId, month);
        } else if (reportType === 'weekly') {
            fetchEmployeeWeeklyReport(employeeId, activeDate);
        } else {
            fetchEmployeeDailyReport(employeeId, activeDate);
        }
    }, [employeeData, attendanceReportData, fetchEmployeeMonthlyReport, fetchEmployeeWeeklyReport, fetchEmployeeDailyReport]);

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

            await employeeApi.delete(employeeId);

            showToast(`Employee "${employeeName}" has been successfully deleted.`, 'success');

            // Redirect to employee list
            router.push('/employees/employee-list');
        } catch (error) {
            console.error('Error deleting employee:', error);
            showToast(`Failed to delete employee: ${error.message}`, 'error');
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
            showToast('You do not have permission to delete employees', 'error');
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
        if (employeeId) {
            fetchEmployeeDetails();
        }
    }, [employeeId, fetchEmployeeDetails]);

    const handleRetry = () => {
        fetchEmployeeDetails();
    };

    const handleBackToList = () => {
        if (typeof window !== 'undefined' && window.history.length > 1) {
            router.back();
        } else {
            router.push('/employees/employee-hierarchy');
        }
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

    return (
        <PageAccessGuard featureName="employee" requiredAction="view" loadingComponent={<LoadingComponent message="Loading details…" />}>
            {permissionsLoading || loading || !employeeData ? (
                error ? (
                    <>
                        <DetailsPageHeader title="Employee Details" fallbackUrl="/employees/employee-hierarchy" />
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
                                                Back
                                            </AppButton>
                                        </div>
                                    </CardBody>
                                </Card>
                            </Col>
                        </Row>
                    </>
                ) : (
                    <LoadingComponent message="Loading details…" />
                )
            ) : (
                <>
                    <DetailsPageHeader
                        record={employeeData}
                        can={can}
                        modelName="Employee"
                        title={employeeData ? `${employeeData.contact_information?.employee_id_details?.employee_full_name || [employeeData.employee_first_name, employeeData.employee_middle_name, employeeData.employee_last_name].filter(Boolean).join(' ')}` : 'Employee Details'}
                        subTitle={employeeData ? `Employee ID: ${employeeData.employee_id}` : ''}
                        guideKey="employee/detail"
                        guideId="employee/detail.header"
                        fallbackUrl="/employees/employee-hierarchy"
                        canDelete={uiPermissions.canDelete}
                        onDelete={handleHeaderDelete}
                        deleteMessage="Are you sure you want to permanently delete this employee?"
                        extraDropdownItems={[
                            {
                                id: 'export-payroll',
                                label: 'Export Payroll',
                                icon: 'solar:document-broken',
                                iconColor: 'text-primary',
                                visible: uiPermissions.canExport,
                                onClick: handlePayrollExportModalOpen
                            },
                            {
                                id: 'attendance-reports',
                                label: 'Attendance Reports',
                                icon: 'solar:chart-broken',
                                iconColor: 'text-info',
                                visible: uiPermissions.canExport,
                                onClick: () => handleAttendanceReportClick(employeeId)
                            }
                        ]}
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



                    <Row className="gy-4 align-items-start">
                        {/* Left Column: Sidebar Profile */}
                        <Col lg={4}>
                            <EmployeeProfileCard
                                employee={employeeData}
                                uiPermissions={uiPermissions}
                                onRefresh={() => fetchEmployeeDetails(true)}
                                activeTab={activeTab}
                            />
                        </Col>

                        {/* Right Column: Information & Statistics */}
                        <Col lg={8}>
                            <EmployeeInformationTabs
                                employee={employeeData}
                                salaryStructureData={salaryStructureData}
                                salaryStructureLoading={salaryStructureLoading}
                                workScheduleData={workScheduleData}
                                hasSchedule={!!workScheduleData}
                                onRefresh={() => fetchEmployeeDetails(true)}
                                uiPermissions={uiPermissions}
                            />
                        </Col>
                    </Row>

                    {/* Status Change History Section in separate row */}
                    <Row className="mt-4">
                        <Col xl={12}>
                            <EmployeeStatusHistoryCard
                                employeeId={employeeData?.employee_id}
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
                        showDatePicker={true}
                        onSelectReportType={handleAttendanceReportTypeSelection}
                    />

                    {/* Employee Attendance Report Display Modal */}
                    <EmployeeReportModal
                        show={showEmployeeAttendanceReportModal}
                        onHide={() => {
                            setShowEmployeeAttendanceReportModal(false);
                            setShowAttendanceReportSelectionModal(true);
                        }}
                        reportData={attendanceReportData}
                        loading={attendanceReportLoading}
                        onNotesView={(notes) => showToast(notes, 'info')}
                        onExportReport={handleExportReport}
                        uiPermissions={uiPermissions}
                        submitting={attendanceExportLoading}
                        onRefresh={handleRefreshAttendanceReport}
                    />

                    {/* Custom Range Export Modal */}
                    <CustomRangeExportModal
                        show={showAttendanceCustomRangeModal}
                        onHide={() => {
                            setShowAttendanceCustomRangeModal(false);
                            setShowAttendanceReportSelectionModal(true);
                        }}
                        customRangeType="employee"
                        selectedEmployeeForReport={employeeData?.employee_id}
                        employeeData={[{
                            employee_id: employeeData?.employee_id,
                            employee_full_name: getEmployeeName(),
                            employee_company: employeeData?.employee_company_name || employeeData?.employee_company?.name || employeeData?.employment_details?.company || ''
                        }]}
                        companies={[{
                            id: employeeData?.employee_company?.id || employeeData?.employee_company || employeeData?.employment_details?.company_id || '1',
                            name: employeeData?.employee_company_name || employeeData?.employee_company?.name || employeeData?.employment_details?.company || 'Tanvir Constructions Limited'
                        }]}
                        selectedCompany={employeeData?.employee_company?.id || employeeData?.employee_company || employeeData?.employment_details?.company_id || '1'}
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
                    <PayrollExportModal
                        show={showPayrollExportModal}
                        onHide={handlePayrollExportModalClose}
                        employeeName={getEmployeeName()}
                        employeeId={employeeData?.employee_id}
                        uiPermissions={uiPermissions}
                        onSubmit={handlePayrollExportDownload}
                        submitting={payrollExportLoading}
                    />
                </>
            )}
        </PageAccessGuard>
    );
};

export default EmployeeDetailsPage;