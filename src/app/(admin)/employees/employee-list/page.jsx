'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { getAllEmployees, deleteEmployee } from '@/helpers/employeeData';
import Image from 'next/image';
import Link from 'next/link';
import { Spinner, OverlayTrigger, Tooltip, Badge } from 'react-bootstrap'; // Add Spinner if not already imported
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Dropdown } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import BaseURL from '@/components/BaseURL';
import * as XLSX from 'xlsx';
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

const sanitizeChartValue = (value, defaultValue = 0) => {
    if (value === null || value === undefined || value === '' || isNaN(value)) {
        return parseFloat(defaultValue.toFixed(2));
    }
    const num = Number(value);
    const sanitized = isNaN(num) ? defaultValue : Math.max(0, num);
    return parseFloat(sanitized.toFixed(2));
};

const EmployeeListPage = () => {
    // ✅ PERMISSIONS: Hook for employee-list permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('employee-list', ['view', 'create', 'update', 'delete', 'export', 'excel_export', 'analysis']);

    // ✅ PERMISSIONS: UI permissions object
    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canExport: hasPermission('export'),
        canExportExcel: hasPermission('excel_export'),
        canAnalyze: hasPermission('analysis'),
        // ADD THESE NEW ATTENDANCE PERMISSIONS
        canViewAttendance: hasPermission('view'),
        canExportAttendance: hasPermission('export'),
        canExportAttendanceExcel: hasPermission('excel_export'),
        isReadOnly: hasPermission('view') && !hasPermission('create') && !hasPermission('update') && !hasPermission('delete') && !hasPermission('export'),
        isSuperUser: isSuperUser
    }), [hasPermission, isSuperUser]);

    const [employeeData, setEmployeeData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [departmentFilter, setDepartmentFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(5);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [employeeToDelete, setEmployeeToDelete] = useState(null);
    const [deleteError, setDeleteError] = useState('');
    const [payrollExportFormat, setPayrollExportFormat] = useState('pdf'); // Add this line

    const [showPayrollExportModal, setShowPayrollExportModal] = useState(false);
    const [payrollExportLoading, setPayrollExportLoading] = useState(false);
    const [payrollExportError, setPayrollExportError] = useState('');
    const [selectedEmployeeForPayroll, setSelectedEmployeeForPayroll] = useState(null);
    const [payrollExportConfig, setPayrollExportConfig] = useState({
        month: new Date().getMonth() + 1, // Current month
        year: new Date().getFullYear()    // Current year
    });

    // Add these new states after the existing payrollExportConfig state
    const [availablePayrollRuns, setAvailablePayrollRuns] = useState([]);
    const [selectedPayrollRun, setSelectedPayrollRun] = useState(null);
    const [payrollRunsLoading, setPayrollRunsLoading] = useState(false);
    const [payrollRunsError, setPayrollRunsError] = useState('');

    const [companyFilter, setCompanyFilter] = useState('');
    const [locationFilter, setLocationFilter] = useState('');
    const [designationFilter, setDesignationFilter] = useState('');

    const [showBulkModal, setShowBulkModal] = useState(false);
    const [selectedCompany, setSelectedCompany] = useState('');
    const [bulkFile, setBulkFile] = useState(null);
    const [bulkLoading, setBulkLoading] = useState(false);
    const [bulkResults, setBulkResults] = useState(null);
    const [downloadingTemplate, setDownloadingTemplate] = useState(false);

    const [showBulkBankModal, setShowBulkBankModal] = useState(false);
    const [selectedBankCompany, setSelectedBankCompany] = useState('');
    const [bulkBankFile, setBulkBankFile] = useState(null);
    const [bulkBankLoading, setBulkBankLoading] = useState(false);
    const [bulkBankResults, setBulkBankResults] = useState(null);
    const [downloadingBankTemplate, setDownloadingBankTemplate] = useState(false);
    const [fileInputKey, setFileInputKey] = useState(0); // Add this to force file input reset

    const [validatingFile, setValidatingFile] = useState(false);
    const [validationResults, setValidationResults] = useState(null);
    const [validationErrors, setValidationErrors] = useState([]);
    const [isValidFile, setIsValidFile] = useState(false);

    // Appointment Letter Generation States
    const [showAppointmentLetterModal, setShowAppointmentLetterModal] = useState(false);
    const [appointmentLetterStep, setAppointmentLetterStep] = useState('type'); // 'type', 'details'
    const [appointmentLetterType, setAppointmentLetterType] = useState(''); // 'existing' or 'new'
    const [appointmentLetterLoading, setAppointmentLetterLoading] = useState(false);
    const [appointmentLetterError, setAppointmentLetterError] = useState('');
    const [appointmentLetterSuccess, setAppointmentLetterSuccess] = useState(null);

    // Search for existing employees
    const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');

    // Form data for new employee appointment letter
    const [newEmployeeLetterData, setNewEmployeeLetterData] = useState({
        employee_first_name: '',
        employee_middle_name: '',
        employee_last_name: '',
        employee_personal_phone_no: '',
        employee_email: '',
        employee_present_address: '',
        employee_company: '',
        employee_department: '',
        employee_designation: '',
        employee_working_location: '',
        employee_appointment_location: '',
        employee_joining_date: '',
        employee_hiring_date: '',
        reports_to: '',
        template: '',
        salary_structure: '',
        custom_base_salary: '',
        mobile_bill: '',
        overtime: '',
        notes: ''
    });

    // Form data for existing employee appointment letter
    const [existingEmployeeLetterData, setExistingEmployeeLetterData] = useState({
        employee_ids: [],
        template: ''
    });

    // Templates and salary structures
    const [templates, setTemplates] = useState([]);
    const [templatesLoading, setTemplatesLoading] = useState(false);
    const [salaryStructures, setSalaryStructures] = useState([]);
    const [salaryStructuresLoading, setSalaryStructuresLoading] = useState(false);

    // Personal Info Bulk Upload States
    const [showBulkPersonalModal, setShowBulkPersonalModal] = useState(false);
    const [selectedPersonalCompany, setSelectedPersonalCompany] = useState('');
    const [bulkPersonalFile, setBulkPersonalFile] = useState(null);
    const [bulkPersonalLoading, setBulkPersonalLoading] = useState(false);
    const [bulkPersonalResults, setBulkPersonalResults] = useState(null);
    const [downloadingPersonalTemplate, setDownloadingPersonalTemplate] = useState(false);
    const [personalFileInputKey, setPersonalFileInputKey] = useState(0);

    // Contact Info Bulk Upload States  
    const [showBulkContactModal, setShowBulkContactModal] = useState(false);
    const [selectedContactCompany, setSelectedContactCompany] = useState('');
    const [bulkContactFile, setBulkContactFile] = useState(null);
    const [bulkContactLoading, setBulkContactLoading] = useState(false);
    const [bulkContactResults, setBulkContactResults] = useState(null);
    const [downloadingContactTemplate, setDownloadingContactTemplate] = useState(false);
    const [contactFileInputKey, setContactFileInputKey] = useState(0);

    const [showAttendanceReportModal, setShowAttendanceReportModal] = useState(false);
    const [showAttendanceReportSelectionModal, setShowAttendanceReportSelectionModal] = useState(false);
    const [showCustomRangeModal, setShowCustomRangeModal] = useState(false);
    const [selectedEmployeeForAttendance, setSelectedEmployeeForAttendance] = useState(null);
    const [attendanceReportData, setAttendanceReportData] = useState(null);
    const [attendanceReportLoading, setAttendanceReportLoading] = useState(false);
    const [attendanceExportLoading, setAttendanceExportLoading] = useState(false);
    const [customRangeStartDate, setCustomRangeStartDate] = useState('');
    const [customRangeEndDate, setCustomRangeEndDate] = useState('');
    const [selectedAttendanceExportFormat, setSelectedAttendanceExportFormat] = useState('pdf');
    const [attendanceReportType, setAttendanceReportType] = useState('daily');

    // Dropdown data states
    const [companies, setCompanies] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [designations, setDesignations] = useState([]);
    const [locations, setLocations] = useState([]);
    const [dropdownLoading, setDropdownLoading] = useState(false);

    const [showNewcomerModal, setShowNewcomerModal] = useState(false);
    const [newcomerLoading, setNewcomerLoading] = useState(false);
    const [newcomerData, setNewcomerData] = useState(null);
    const [newcomerError, setNewcomerError] = useState('');
    const [newcomerFilters, setNewcomerFilters] = useState({
        start_date: new Date().toISOString().split('T')[0], // Today
        end_date: new Date().toISOString().split('T')[0], // Today
        company_id: '',
        location_id: '',
        status_filter: [],
        include_newcomers: true,
        include_separations: true
    });

    // ADD THESE CHART CONFIGURATION FUNCTIONS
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

    // Add status badge helper
    const getStatusBadge = useCallback((status) => {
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

    // Add these after the newcomerFilters state (around line 90)
    const [newcomerSearch, setNewcomerSearch] = useState('');
    const [separationSearch, setSeparationSearch] = useState('');
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    const [showExportModal, setShowExportModal] = useState(false);
    const [exportFormats, setExportFormats] = useState({});
    const [exportLoading, setExportLoading] = useState(false);
    const [exportPreviewLoading, setExportPreviewLoading] = useState(false);
    const [exportPreview, setExportPreview] = useState(null);
    const [exportConfig, setExportConfig] = useState({
        company_id: '',
        department_id: '',
        location_id: '',
        status: '',
        hire_date_from: '',
        hire_date_to: '',
        search: '',
        detailed: false,
        layout: 'portrait' // for PDF
    });

    // API Configuration
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // Optimized alert function
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 4000);
    }, []);


    // ✅ PERMISSIONS: Helper function to show permission alerts
    const showPermissionAlert = (action) => {
        setDeleteError(`You do not have permission to ${action} employees`);
        setTimeout(() => setDeleteError(''), 3000);
    };

    const fetchDropdownData = useCallback(async () => {
        try {
            setDropdownLoading(true);

            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`
            };

            // Fetch all dropdown data concurrently
            const [companiesRes, departmentsRes, designationsRes, locationsRes] = await Promise.all([
                fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, { headers }),
                fetch(`${API_BASE_URL}/api/business_company/company-department/fetch-all/`, { headers }),
                fetch(`${API_BASE_URL}/api/business_company/company-designation/fetch-all/`, { headers }),
                fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, { headers })
            ]);

            // Process companies
            if (companiesRes.ok) {
                const companiesData = await companiesRes.json();
                setCompanies(Array.isArray(companiesData) ? companiesData : []);
            }

            // Process departments
            if (departmentsRes.ok) {
                const departmentsData = await departmentsRes.json();
                setDepartments(Array.isArray(departmentsData) ? departmentsData : []);
            }

            // Process designations
            if (designationsRes.ok) {
                const designationsData = await designationsRes.json();
                setDesignations(Array.isArray(designationsData) ? designationsData : []);
            }

            // Process locations
            if (locationsRes.ok) {
                const locationsData = await locationsRes.json();
                setLocations(Array.isArray(locationsData) ? locationsData : []);
            }

        } catch (error) {
            // console.error('Error fetching dropdown data:', error);
        } finally {
            setDropdownLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchEmployees = useCallback(async () => {
        try {
            setLoading(true);
            const data = await getAllEmployees();
            setEmployeeData(data);
        } catch (error) {
            // console.error('Error fetching employees:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    // Fetch document templates
    const fetchTemplates = useCallback(async () => {
        try {
            setTemplatesLoading(true);
            const response = await fetch(
                `${API_BASE_URL}/api/core_hr/document-templates/`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`
                    }
                }
            );

            if (response.ok) {
                const data = await response.json();
                setTemplates(Array.isArray(data) ? data : []);
            }
        } catch (error) {
            console.error('Error fetching templates:', error);
        } finally {
            setTemplatesLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN]);

    // Fetch salary structures
    const fetchSalaryStructures = useCallback(async () => {
        try {
            setSalaryStructuresLoading(true);
            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/salary-structures/fetch-all/`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`
                    }
                }
            );

            if (response.ok) {
                const data = await response.json();
                setSalaryStructures(Array.isArray(data) ? data : []);
            }
        } catch (error) {
            console.error('Error fetching salary structures:', error);
        } finally {
            setSalaryStructuresLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN]);

    // Add this function after handlePayrollExportModalClose
    const fetchPayrollRuns = async (month, year) => {
        if (!month || !year || !selectedEmployeeForPayroll) {
            setAvailablePayrollRuns([]);
            setSelectedPayrollRun(null);
            return;
        }

        try {
            setPayrollRunsLoading(true);
            setPayrollRunsError('');

            const params = new URLSearchParams({
                company_id: selectedEmployeeForPayroll.employee_company,
                month: month.toString(),
                year: year.toString(),
                is_approved: 'true'
            });

            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/payroll-runs/fetch-all/?${params.toString()}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    }
                }
            );

            if (response.ok) {
                const data = await response.json();
                setAvailablePayrollRuns(data);
                setSelectedPayrollRun(null); // Reset selection when new runs are fetched

                if (data.length === 0) {
                    setPayrollRunsError('No approved payroll runs found for this period');
                }
            } else {
                const errorData = await response.json().catch(() => ({}));
                setPayrollRunsError(errorData.error || 'Failed to fetch payroll runs');
                setAvailablePayrollRuns([]);
            }
        } catch (error) {
            console.error('Error fetching payroll runs:', error);
            setPayrollRunsError('Failed to fetch payroll runs. Please try again.');
            setAvailablePayrollRuns([]);
        } finally {
            setPayrollRunsLoading(false);
        }
    };

    useEffect(() => {
        // ✅ PERMISSIONS: Only fetch data if user has view permission
        if (!permissionsLoading && uiPermissions.canView) {
            fetchEmployees();
            fetchDropdownData(); // Add this line
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchEmployees, fetchDropdownData]);


    const handlePayrollExportModalOpen = (employee) => {
        if (!uiPermissions.canExport) {
            showPermissionAlert('export payroll statements');
            return;
        }

        const currentMonth = new Date().getMonth() + 1;
        const currentYear = new Date().getFullYear();

        setSelectedEmployeeForPayroll(employee);
        setShowPayrollExportModal(true);
        setPayrollExportError('');
        setPayrollRunsError('');
        setPayrollExportFormat('pdf');
        setPayrollExportConfig({
            month: currentMonth,
            year: currentYear
        });

        // Fetch payroll runs for current month/year after setting employee
        setTimeout(() => {
            fetchPayrollRuns(currentMonth, currentYear);
        }, 100);
    };

    const handlePayrollExportModalClose = () => {
        setShowPayrollExportModal(false);
        setSelectedEmployeeForPayroll(null);
        setPayrollExportError('');
        setPayrollRunsError('');
        setPayrollExportFormat('pdf');
        setPayrollExportConfig({
            month: new Date().getMonth() + 1,
            year: new Date().getFullYear()
        });
        setAvailablePayrollRuns([]);
        setSelectedPayrollRun(null);
    };

    // Appointment Letter Handlers
    const handleAppointmentLetterOpen = () => {
        if (!uiPermissions.canCreate) {
            showPermissionAlert('generate appointment letters');
            return;
        }

        setAppointmentLetterStep('type');
        setAppointmentLetterType('');
        setAppointmentLetterError('');
        setAppointmentLetterSuccess(null);
        setEmployeeSearchTerm('');
        setShowAppointmentLetterModal(true);

        // Fetch templates and salary structures
        fetchTemplates();
        fetchSalaryStructures();
    };

    const handleAppointmentLetterClose = () => {
        setShowAppointmentLetterModal(false);
        setAppointmentLetterStep('type');
        setAppointmentLetterType('');
        setAppointmentLetterError('');
        setAppointmentLetterSuccess(null);
        setEmployeeSearchTerm('');
        setExistingEmployeeLetterData({
            employee_id: '',
            template: ''
        });
        setNewEmployeeLetterData({
            employee_first_name: '',
            employee_middle_name: '',
            employee_last_name: '',
            employee_personal_phone_no: '',
            employee_email: '',
            employee_present_address: '',
            employee_company: '',
            employee_department: '',
            employee_designation: '',
            employee_working_location: '',
            employee_appointment_location: '',
            employee_joining_date: '',
            employee_hiring_date: '',
            reports_to: '',
            template: '',
            salary_structure: '',
            custom_base_salary: '',
            mobile_bill: '',
            overtime: '',
            notes: ''
        });
    };

    const handleTypeSelection = (type) => {
        setAppointmentLetterType(type);
        setAppointmentLetterStep('details');
        setAppointmentLetterError('');
    };

    const handleBackToTypeSelection = () => {
        setAppointmentLetterStep('type');
        setAppointmentLetterType('');
        setAppointmentLetterError('');
    };

    const handleSelectExistingEmployee = (employeeId) => {
        setExistingEmployeeLetterData(prev => {
            const currentIds = prev.employee_ids || [];
            const isSelected = currentIds.includes(employeeId);

            return {
                ...prev,
                employee_ids: isSelected
                    ? currentIds.filter(id => id !== employeeId)
                    : [...currentIds, employeeId]
            };
        });
    };

    const handleGenerateAppointmentLetter = async () => {
        try {
            setAppointmentLetterLoading(true);
            setAppointmentLetterError('');
            setAppointmentLetterSuccess(null);

            if (appointmentLetterType === 'existing') {
                // Validate existing employee data
                if (!existingEmployeeLetterData.employee_ids || existingEmployeeLetterData.employee_ids.length === 0) {
                    setAppointmentLetterError('Please select at least one employee');
                    return;
                }
                if (!existingEmployeeLetterData.template) {
                    setAppointmentLetterError('Template is required');
                    return;
                }

                const selectedIds = existingEmployeeLetterData.employee_ids;
                const isSingleEmployee = selectedIds.length === 1;

                // Determine endpoint based on single or multiple
                const endpoint = `${API_BASE_URL}/api/core_hr/document-generations/create_for_existing_employee/`;

                // Prepare payload - single vs bulk
                const payload = isSingleEmployee
                    ? {
                        employee_id: selectedIds[0],
                        template: parseInt(existingEmployeeLetterData.template)
                    }
                    : {
                        employee_ids: selectedIds,
                        template: parseInt(existingEmployeeLetterData.template)
                    };

                // Step 1: Create document generation(s)
                const createResponse = await fetch(endpoint, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(payload)
                });

                const createData = await createResponse.json();

                if (!createResponse.ok) {
                    setAppointmentLetterError(createData.error || 'Failed to create document generation');
                    return;
                }

                // Step 2: Download document(s)
                if (isSingleEmployee) {
                    // Single employee - direct download
                    const documentGenerationId = createData.data.id;

                    const downloadEndpoint = `${API_BASE_URL}/api/core_hr/document-generations/download-appointment-docx/`;
                    const downloadPayload = {
                        document_generation_id: documentGenerationId
                    };

                    const downloadResponse = await fetch(downloadEndpoint, {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${API_TOKEN}`,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify(downloadPayload)
                    });

                    if (downloadResponse.ok) {
                        // Get filename from Content-Disposition header
                        const contentDisposition = downloadResponse.headers.get('content-disposition');
                        let filename = `${createData.data.document_number}.docx`;

                        if (contentDisposition) {
                            const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
                            if (filenameMatch && filenameMatch[1]) {
                                filename = filenameMatch[1].replace(/['"]/g, '');
                            }
                        }

                        // Create blob and download
                        const blob = await downloadResponse.blob();
                        const url = window.URL.createObjectURL(blob);
                        const link = document.createElement('a');
                        link.href = url;
                        link.download = filename;
                        document.body.appendChild(link);
                        link.click();
                        link.remove();
                        window.URL.revokeObjectURL(url);

                        setAppointmentLetterSuccess({
                            document_number: createData.data.document_number,
                            message: createData.message || 'Document generated and downloaded successfully!'
                        });

                        showAlert('Document generated and downloaded successfully!', 'success');
                    } else {
                        const errorData = await downloadResponse.json().catch(() => ({}));
                        setAppointmentLetterError(errorData.error || 'Failed to download document');
                    }

                } else {
                    // Multiple employees - bulk download
                    const documentIds = createData.results.map(doc => doc.id);

                    const downloadEndpoint = `${API_BASE_URL}/api/core_hr/document-generations/download-appointment-docx/`;
                    const downloadPayload = {
                        document_generation_ids: documentIds
                    };

                    const downloadResponse = await fetch(downloadEndpoint, {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${API_TOKEN}`,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify(downloadPayload)
                    });

                    if (downloadResponse.ok) {
                        const downloadData = await downloadResponse.json();

                        // Download each file from base64
                        if (downloadData.files && Array.isArray(downloadData.files)) {
                            downloadData.files.forEach((file, index) => {
                                // Convert base64 to blob
                                const byteCharacters = atob(file.content);
                                const byteNumbers = new Array(byteCharacters.length);
                                for (let i = 0; i < byteCharacters.length; i++) {
                                    byteNumbers[i] = byteCharacters.charCodeAt(i);
                                }
                                const byteArray = new Uint8Array(byteNumbers);
                                const blob = new Blob([byteArray], {
                                    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
                                });

                                // Create download link
                                const url = window.URL.createObjectURL(blob);
                                const link = document.createElement('a');
                                link.href = url;
                                link.download = file.filename;
                                document.body.appendChild(link);
                                link.click();
                                link.remove();
                                window.URL.revokeObjectURL(url);

                                // Small delay between downloads
                                setTimeout(() => { }, index * 500);
                            });

                            setAppointmentLetterSuccess({
                                message: createData.message || `Successfully generated and downloaded ${downloadData.files.length} documents!`,
                                count: downloadData.files.length
                            });

                            showAlert(`${downloadData.files.length} documents generated and downloaded successfully!`, 'success');
                        }
                    } else {
                        const errorData = await downloadResponse.json().catch(() => ({}));
                        setAppointmentLetterError(errorData.error || 'Failed to download documents');
                    }
                }

                // Refresh employee list
                fetchEmployees();

            } else if (appointmentLetterType === 'new') {
                // NEW EMPLOYEE - Always single
                // Validate new employee data
                const requiredFields = [
                    'employee_first_name',
                    'employee_last_name',
                    'employee_personal_phone_no',
                    'employee_company',
                    'employee_department',
                    'employee_designation',
                    'employee_working_location',
                    'employee_joining_date',
                    'template',
                    'salary_structure'
                ];

                const missingFields = requiredFields.filter(field => !newEmployeeLetterData[field]);
                if (missingFields.length > 0) {
                    setAppointmentLetterError(`Required fields missing: ${missingFields.join(', ')}`);
                    return;
                }

                const endpoint = `${API_BASE_URL}/api/core_hr/document-generations/create_for_new_employee/`;
                const payload = {
                    employee_first_name: newEmployeeLetterData.employee_first_name,
                    employee_middle_name: newEmployeeLetterData.employee_middle_name || '',
                    employee_last_name: newEmployeeLetterData.employee_last_name,
                    employee_personal_phone_no: newEmployeeLetterData.employee_personal_phone_no,
                    employee_email: newEmployeeLetterData.employee_email || '',
                    employee_present_address: newEmployeeLetterData.employee_present_address || '',
                    employee_company: parseInt(newEmployeeLetterData.employee_company),
                    employee_department: parseInt(newEmployeeLetterData.employee_department),
                    employee_designation: parseInt(newEmployeeLetterData.employee_designation),
                    employee_working_location: parseInt(newEmployeeLetterData.employee_working_location),
                    employee_appointment_location: newEmployeeLetterData.employee_appointment_location ? parseInt(newEmployeeLetterData.employee_appointment_location) : null,
                    employee_joining_date: newEmployeeLetterData.employee_joining_date,
                    employee_hiring_date: newEmployeeLetterData.employee_hiring_date || newEmployeeLetterData.employee_joining_date,
                    reports_to: newEmployeeLetterData.reports_to ? parseInt(newEmployeeLetterData.reports_to) : null,
                    template: parseInt(newEmployeeLetterData.template),
                    salary_structure: parseInt(newEmployeeLetterData.salary_structure),
                    custom_base_salary: newEmployeeLetterData.custom_base_salary ? parseFloat(newEmployeeLetterData.custom_base_salary) : null,
                    mobile_bill: newEmployeeLetterData.mobile_bill ? parseFloat(newEmployeeLetterData.mobile_bill) : null,
                    overtime: newEmployeeLetterData.overtime || '',
                    notes: newEmployeeLetterData.notes || ''
                };

                // Step 1: Create document generation
                const createResponse = await fetch(endpoint, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(payload)
                });

                const createData = await createResponse.json();

                if (!createResponse.ok) {
                    setAppointmentLetterError(createData.error || 'Failed to create document generation');
                    return;
                }

                const documentGenerationId = createData.id;

                // Step 2: Download the DOCX file
                const downloadEndpoint = `${API_BASE_URL}/api/core_hr/document-generations/download-appointment-docx/`;
                const downloadPayload = {
                    document_generation_id: documentGenerationId
                };

                const downloadResponse = await fetch(downloadEndpoint, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(downloadPayload)
                });

                if (downloadResponse.ok) {
                    // Get filename from Content-Disposition header
                    const contentDisposition = downloadResponse.headers.get('content-disposition');
                    let filename = `${createData.document_number}.docx`;

                    if (contentDisposition) {
                        const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
                        if (filenameMatch && filenameMatch[1]) {
                            filename = filenameMatch[1].replace(/['"]/g, '');
                        }
                    }

                    // Create blob and download
                    const blob = await downloadResponse.blob();
                    const url = window.URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = filename;
                    document.body.appendChild(link);
                    link.click();
                    link.remove();
                    window.URL.revokeObjectURL(url);

                    // Set success state
                    setAppointmentLetterSuccess({
                        document_number: createData.document_number,
                        message: 'Appointment letter generated and downloaded successfully!'
                    });

                    showAlert('Appointment letter generated and downloaded successfully!', 'success');

                    // Refresh employee list
                    fetchEmployees();
                } else {
                    const errorData = await downloadResponse.json().catch(() => ({}));
                    setAppointmentLetterError(errorData.error || 'Failed to download document');
                }
            }

        } catch (error) {
            console.error('Error generating appointment letter:', error);
            setAppointmentLetterError('Failed to generate appointment letter. Please try again.');
        } finally {
            setAppointmentLetterLoading(false);
        }
    };

    // Filter employees for search
    const filteredEmployeesForLetter = useMemo(() => {
        if (!employeeSearchTerm.trim()) return employeeData;

        return employeeData.filter(employee =>
            employee.employee_full_name?.toLowerCase().includes(employeeSearchTerm.toLowerCase()) ||
            employee.employee_id?.toLowerCase().includes(employeeSearchTerm.toLowerCase()) ||
            employee.employee_department_name?.toLowerCase().includes(employeeSearchTerm.toLowerCase()) ||
            employee.employee_designation_name?.toLowerCase().includes(employeeSearchTerm.toLowerCase())
        );
    }, [employeeData, employeeSearchTerm]);

    const handlePayrollExportDownload = async () => {
        if (!payrollExportConfig.month || !payrollExportConfig.year) {
            setPayrollExportError('Please select both month and year');
            return;
        }

        if (!selectedPayrollRun) {
            setPayrollExportError('Please select a payroll run');
            return;
        }

        if (!selectedEmployeeForPayroll) {
            setPayrollExportError('No employee selected for export');
            return;
        }

        try {
            setPayrollExportLoading(true);
            setPayrollExportError('');

            const queryParams = new URLSearchParams();
            queryParams.append('month', payrollExportConfig.month);
            queryParams.append('year', payrollExportConfig.year);
            queryParams.append('file_format', payrollExportFormat);
            queryParams.append('company', selectedEmployeeForPayroll.employee_company);
            queryParams.append('employee_id', selectedEmployeeForPayroll.employee_id);
            queryParams.append('payroll_run_id', selectedPayrollRun.id); // Add payroll_run_id

            if (selectedEmployeeForPayroll.employee_working_location) {
                queryParams.append('location', selectedEmployeeForPayroll.employee_working_location);
            }
            if (selectedEmployeeForPayroll.employee_department) {
                queryParams.append('department', selectedEmployeeForPayroll.employee_department);
            }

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
                let filename = `payroll_statement_${selectedEmployeeForPayroll.employee_id}_${payrollExportConfig.month}_${payrollExportConfig.year}.${fileExt}`;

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

    // Add these handler functions after the existing handlers (around line 1000)
    const handleNewcomerModalOpen = () => {
        if (!uiPermissions.canAnalyze) {
            showPermissionAlert('view');
            return;
        }
        setShowNewcomerModal(true);
        setNewcomerData(null);
        setNewcomerError('');
        setNewcomerFilters({
            start_date: new Date().toISOString().split('T')[0],
            end_date: new Date().toISOString().split('T')[0],
            company_id: companyFilter || '',
            location_id: locationFilter || '',
            status_filter: [],
            include_newcomers: true,
            include_separations: true
        });
    };

    const handleNewcomerModalClose = () => {
        setShowNewcomerModal(false);
        setNewcomerData(null);
        setNewcomerError('');
        setNewcomerSearch(''); // Add this line
        setSeparationSearch(''); // Add this line
    };

    const handleNewcomerFiltersChange = (field, value) => {
        setNewcomerFilters(prev => ({
            ...prev,
            [field]: value
        }));
    };

    const handleStatusFilterChange = (status, checked) => {
        setNewcomerFilters(prev => ({
            ...prev,
            status_filter: checked
                ? [...prev.status_filter, status]
                : prev.status_filter.filter(s => s !== status)
        }));
    };

    const fetchNewcomerData = async () => {
        if (!newcomerFilters.start_date || !newcomerFilters.end_date) {
            setNewcomerError('Start date and end date are required');
            return;
        }

        try {
            setNewcomerLoading(true);
            setNewcomerError('');

            const queryParams = new URLSearchParams();
            queryParams.append('start_date', newcomerFilters.start_date);
            queryParams.append('end_date', newcomerFilters.end_date);

            if (newcomerFilters.company_id) {
                queryParams.append('company_id', newcomerFilters.company_id);
            }

            if (newcomerFilters.location_id) {
                queryParams.append('location_id', newcomerFilters.location_id);
            }

            if (newcomerFilters.status_filter.length > 0) {
                queryParams.append('status_filter', newcomerFilters.status_filter.join(','));
            }

            queryParams.append('include_newcomers', newcomerFilters.include_newcomers.toString());
            queryParams.append('include_separations', newcomerFilters.include_separations.toString());

            const response = await fetch(
                `${API_BASE_URL}/api/employee/employee-newcomer/count/?${queryParams.toString()}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`
                    }
                }
            );

            if (response.ok) {
                const data = await response.json();
                setNewcomerData(data);
            } else {
                const errorData = await response.json();
                setNewcomerError(errorData.error || 'Failed to fetch newcomer data');
            }
        } catch (error) {
            console.error('Error fetching newcomer data:', error);
            setNewcomerError('Failed to fetch newcomer data. Please try again.');
        } finally {
            setNewcomerLoading(false);
        }
    };

    // Add these functions after the fetchNewcomerData function
    const filterEmployeesBySearch = (employees, searchTerm) => {
        if (!searchTerm.trim()) return employees;

        return employees.filter(emp =>
            emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            emp.employee_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (emp.department && emp.department.toLowerCase().includes(searchTerm.toLowerCase())) ||
            (emp.designation && emp.designation.toLowerCase().includes(searchTerm.toLowerCase()))
        );
    };

    const filteredNewcomers = newcomerData ? filterEmployeesBySearch(newcomerData.newcomers.employees, newcomerSearch) : [];
    const filteredSeparations = newcomerData ? filterEmployeesBySearch(newcomerData.separations.employees, separationSearch) : [];


    const fetchExportFormats = useCallback(async () => {
        try {
            const response = await fetch(
                `${API_BASE_URL}/api/employee/employee-export-data/export-formats/`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`
                    }
                }
            );

            if (response.ok) {
                const data = await response.json();
                setExportFormats(data);
            }
        } catch (error) {
            console.error('Error fetching export formats:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    // Handle export modal open
    const handleExportModalOpen = () => {
        if (!uiPermissions.canView) {
            showPermissionAlert('export');
            return;
        }

        setShowExportModal(true);
        setExportConfig({
            company_id: companyFilter || '',
            department_id: departmentFilter || '',
            location_id: locationFilter || '',
            status: statusFilter || '',
            hire_date_from: '',
            hire_date_to: '',
            search: searchTerm || '',
            detailed: false,
            layout: 'portrait'
        });
        setExportPreview(null);
        fetchExportFormats();
    };

    // Handle export modal close
    const handleExportModalClose = () => {
        setShowExportModal(false);
        setExportConfig({
            company_id: '',
            department_id: '',
            location_id: '',
            status: '',
            hire_date_from: '',
            hire_date_to: '',
            search: '',
            detailed: false,
            layout: 'portrait'
        });
        setExportPreview(null);
    };

    // Handle export preview
    const handleExportPreview = async () => {
        if (!exportConfig.company_id) {
            showAlert('Please select a company first');
            return;
        }

        try {
            setExportPreviewLoading(true);

            const queryParams = new URLSearchParams();
            Object.entries(exportConfig).forEach(([key, value]) => {
                if (value && value !== '') {
                    queryParams.append(key, value);
                }
            });

            const response = await fetch(
                `${API_BASE_URL}/api/employee/employee-export-data/export-preview/?${queryParams.toString()}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`
                    }
                }
            );

            if (response.ok) {
                const data = await response.json();
                setExportPreview(data);
            } else {
                const errorData = await response.json();
                showAlert(errorData.error || 'Failed to preview export data');
            }
        } catch (error) {
            console.error('Error previewing export:', error);
            showAlert('Failed to preview export data. Please try again.');
        } finally {
            setExportPreviewLoading(false);
        }
    };

    // Handle export download
    const handleExportDownload = async (format) => {
        if (!exportConfig.company_id) {
            showAlert('Please select a company first');
            return;
        }

        try {
            setExportLoading(true);

            const queryParams = new URLSearchParams();
            Object.entries(exportConfig).forEach(([key, value]) => {
                if (value && value !== '') {
                    queryParams.append(key, value);
                }
            });

            let endpoint = '';
            let contentType = '';
            let fileExtension = '';

            switch (format) {
                case 'csv':
                    endpoint = 'export-csv';
                    contentType = 'text/csv';
                    fileExtension = 'csv';
                    break;
                case 'excel':
                    endpoint = 'export-excel';
                    contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
                    fileExtension = 'xlsx';
                    break;
                case 'pdf':
                    endpoint = 'export-pdf';
                    contentType = 'application/pdf';
                    fileExtension = 'pdf';
                    break;
                default:
                    throw new Error('Invalid export format');
            }

            const response = await fetch(
                `${API_BASE_URL}/api/employee/employee-export-data/${endpoint}/?${queryParams.toString()}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`
                    }
                }
            );

            if (response.ok) {
                // Get filename from response headers
                const contentDisposition = response.headers.get('content-disposition');
                let filename = `employees_export_${new Date().getTime()}.${fileExtension}`;

                if (contentDisposition) {
                    const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
                    if (filenameMatch && filenameMatch[1]) {
                        filename = filenameMatch[1].replace(/['"]/g, '');
                    }
                }

                // Create blob and download
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = filename;
                document.body.appendChild(link);
                link.click();
                link.remove();
                window.URL.revokeObjectURL(url);

                // Close modal after successful download
                setShowExportModal(false);
            } else {
                const errorData = await response.json();
                showAlert(errorData.error || `Failed to export ${format.toUpperCase()} file`);
            }
        } catch (error) {
            console.error(`Error exporting ${format}:`, error);
            showAlert(`Failed to export ${format.toUpperCase()} file. Please try again.`);
        } finally {
            setExportLoading(false);
        }
    };

    const downloadBankTemplate = async (companyId) => {
        try {
            setDownloadingBankTemplate(true);
            const response = await fetch(
                `${API_BASE_URL}/api/employee/employee-bank-info/bank-bulk-template-download/`,
                {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`
                    }
                }
            );

            if (!response.ok) {
                throw new Error('Failed to download bank template');
            }

            // Get filename from response headers
            const contentDisposition = response.headers.get('content-disposition');
            let filename = 'bank_information_template.csv'; // Default fallback

            if (contentDisposition) {
                const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
                if (filenameMatch && filenameMatch[1]) {
                    filename = filenameMatch[1].replace(/['"]/g, '');
                }
            }

            // Fallback: If header parsing fails, generate filename using selected company
            if (filename === 'bank_information_template.csv' && companyId) {
                const selectedCompanyData = companies.find(c => c.id.toString() === companyId);
                if (selectedCompanyData) {
                    filename = `${selectedCompanyData.name.replace(/\s+/g, '_')}_bank_information_template.csv`;
                }
            }

            // Create blob and download
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);

            return { success: true };
        } catch (error) {
            console.error('Download bank template error:', error);
            throw error;
        } finally {
            setDownloadingBankTemplate(false);
        }
    };

    const uploadBulkBankInformation = async (companyId, file) => {
        try {
            setBulkBankLoading(true);

            // Validate file before upload
            if (!file || file.size === 0) {
                throw new Error('Invalid file selected');
            }

            // Create a fresh FormData object
            const formData = new FormData();
            formData.append('file', file, file.name);

            console.log('Uploading file:', file.name, 'Size:', file.size, 'Company ID:', companyId);

            const response = await fetch(
                `${API_BASE_URL}/api/employee/employee-bank-info/bank-bulk-upload/?comapny_id=${companyId}`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`
                        // Don't set Content-Type header - let browser set it with boundary
                    },
                    body: formData
                }
            );

            let data;
            try {
                data = await response.json();
            } catch (parseError) {
                console.error('Failed to parse response as JSON:', parseError);
                throw new Error('Invalid response from server');
            }

            if (!response.ok) {
                throw new Error(data.error || `Server error: ${response.status} ${response.statusText}`);
            }

            return data;
        } catch (error) {
            console.error('Bulk bank upload error:', error);
            // Re-throw with more specific error message
            if (error.name === 'TypeError' && error.message === 'Failed to fetch') {
                throw new Error('Network error: Please check your internet connection and try again');
            }
            throw error;
        } finally {
            setBulkBankLoading(false);
        }
    };

    const handleBulkBankModalOpen = () => {
        if (!uiPermissions.canCreate) {
            showPermissionAlert('create');
            return;
        }
        setShowBulkBankModal(true);
        setSelectedBankCompany('');
        setBulkBankFile(null);
        setBulkBankResults(null);
    };

    const handleBulkBankModalClose = () => {
        setShowBulkBankModal(false);
        setSelectedBankCompany('');
        setBulkBankFile(null);
        setBulkBankResults(null);
        setFileInputKey(prev => prev + 1); // Reset file input
    };

    const handleDownloadBankTemplate = async () => {
        if (!selectedBankCompany) {
            showAlert('Please select a company first');
            return;
        }

        try {
            await downloadBankTemplate(selectedBankCompany);
        } catch (error) {
            showAlert('Failed to download bank template. Please try again.');
        }
    };

    const handleBankCompanyChange = (e) => {
        const companyId = e.target.value;
        setSelectedBankCompany(companyId);

        // Reset file and results when company changes
        setBulkBankFile(null);
        setBulkBankResults(null);

        // Force file input reset by changing key
        setFileInputKey(prev => prev + 1);
    };

    const handleBankFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            // Reset previous results
            setBulkBankResults(null);

            // Validate file type
            const allowedTypes = [
                'text/csv',
                'application/vnd.ms-excel',
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            ];

            if (!allowedTypes.includes(file.type)) {
                showAlert('Please select a valid CSV or Excel file (.csv, .xlsx, .xls)');
                e.target.value = '';
                setBulkBankFile(null);
                return;
            }

            // Validate file size (5MB max for CSV)
            const maxSize = 5 * 1024 * 1024; // 5MB
            if (file.size > maxSize) {
                showAlert('File size should not exceed 5MB');
                e.target.value = '';
                setBulkBankFile(null);
                return;
            }

            // Validate file is not empty
            if (file.size === 0) {
                showAlert('Selected file is empty. Please choose a valid file.');
                e.target.value = '';
                setBulkBankFile(null);
                return;
            }

            // Store the file immediately to prevent changes
            setBulkBankFile(file);
            console.log('File selected:', file.name, 'Size:', file.size, 'Type:', file.type);
        } else {
            setBulkBankFile(null);
            setBulkBankResults(null);
        }
    };

    const handleBulkBankUpload = async () => {
        if (!selectedBankCompany || !bulkBankFile) {
            showAlert('Please select a company and choose a file');
            return;
        }

        // Additional validation before upload
        if (!bulkBankFile || bulkBankFile.size === 0) {
            showAlert('Invalid file selected. Please choose a valid file.');
            return;
        }

        try {
            console.log('Starting bulk bank upload...', {
                company: selectedBankCompany,
                fileName: bulkBankFile.name,
                fileSize: bulkBankFile.size
            });

            const result = await uploadBulkBankInformation(selectedBankCompany, bulkBankFile);
            setBulkBankResults(result);

            // Refresh employee list if any bank information was created/updated
            if (result.successful > 0) {
                fetchEmployees();
            }
        } catch (error) {
            console.error('Upload failed:', error);

            let errorMessage = error.message || 'Failed to upload bank information';

            // Provide specific guidance for common errors
            if (errorMessage.includes('Network error') || errorMessage.includes('Failed to fetch')) {
                errorMessage += '\n\nPlease try:\n1. Check your internet connection\n2. Ensure the file is not open in another application\n3. Try selecting the file again\n4. Contact support if the issue persists';
            }

            setBulkBankResults({
                error: errorMessage
            });
        }
    };

    const convertToDate = (value) => {
        if (!value || value === '') {
            return null;
        }

        if (value instanceof Date) {
            return value;
        }

        try {
            // Handle Excel date numbers
            if (typeof value === 'number') {
                // Excel date number to JS date
                const date = new Date((value - 25569) * 86400 * 1000);
                return date;
            }

            // Handle string dates
            const dateStr = String(value).trim();
            if (!dateStr) return null;

            // Try parsing various formats
            const date = new Date(dateStr);
            if (!isNaN(date.getTime())) {
                return date;
            }

            throw new Error('Invalid date format');
        } catch (error) {
            throw new Error('Invalid date format, expected YYYY-MM-DD or DD/MM/YYYY');
        }
    };

    // Attendance report functions
    const fetchEmployeeAttendanceReport = useCallback(async (employeeId, reportType, date) => {
        if (!uiPermissions.canViewAttendance) {
            setDeleteError('You do not have permission to view attendance reports');
            return;
        }

        try {
            setAttendanceReportLoading(true);

            const employee = employeeData.find(emp => emp.employee_id === employeeId);
            if (!employee || !employee.employee_company) {
                setDeleteError('Employee company information is required');
                return;
            }

            const params = new URLSearchParams({
                employee_id: employeeId,
                company_id: employee.employee_company
            });

            if (reportType === 'monthly') {
                params.append('month', date.slice(0, 7));
            } else {
                params.append('date', date);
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
            setDeleteError(`Failed to fetch ${reportType} attendance report`);
        } finally {
            setAttendanceReportLoading(false);
        }
    }, [uiPermissions.canViewAttendance, employeeData, API_BASE_URL, API_TOKEN]);

    // Export functions
    const exportEmployeeAttendancePDF = useCallback(async (employeeId, reportType, date) => {
        if (!uiPermissions.canExportAttendance) {
            setDeleteError('You do not have permission to export attendance reports');
            return;
        }

        try {
            setAttendanceExportLoading(true);

            const employee = employeeData.find(emp => emp.employee_id === employeeId);
            if (!employee?.employee_company) {
                setDeleteError('Employee company information is required');
                return;
            }

            const params = new URLSearchParams({
                employee_id: employeeId,
                company_id: employee.employee_company
            });

            if (reportType === 'monthly') {
                params.append('month', date.slice(0, 7));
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

                setDeleteError('');
            } else {
                throw new Error('Export failed');
            }
        } catch (error) {
            console.error(`Error exporting ${reportType} PDF:`, error);
            setDeleteError(`Failed to export ${reportType} PDF report`);
        } finally {
            setAttendanceExportLoading(false);
        }
    }, [uiPermissions.canExportAttendance, employeeData, API_BASE_URL, API_TOKEN]);

    const exportEmployeeAttendanceExcel = useCallback(async (employeeId, reportType, date) => {
        if (!uiPermissions.canExportAttendanceExcel) {
            setDeleteError('You do not have permission to export Excel reports');
            return;
        }

        try {
            setAttendanceExportLoading(true);

            const employee = employeeData.find(emp => emp.employee_id === employeeId);
            if (!employee?.employee_company) {
                setDeleteError('Employee company information is required');
                return;
            }

            const params = new URLSearchParams({
                employee_id: employeeId,
                company_id: employee.employee_company
            });

            if (reportType === 'monthly') {
                params.append('date', date);
            } else {
                params.append('date', date);
            }

            const endpoint = `employee-${reportType}-excel`;
            const response = await fetch(`${API_BASE_URL}/api/service_attendance/attendance-records/${endpoint}/?${params}`, {
                headers: { 'Authorization': `Bearer ${API_TOKEN}` }
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;

                const contentDisposition = response.headers.get('content-disposition');
                let filename = `${reportType}_attendance_${employeeId}_${date}.xlsx`;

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

                setDeleteError('');
            } else {
                throw new Error('Export failed');
            }
        } catch (error) {
            console.error(`Error exporting ${reportType} Excel:`, error);
            setDeleteError(`Failed to export ${reportType} Excel report`);
        } finally {
            setAttendanceExportLoading(false);
        }
    }, [uiPermissions.canExportAttendanceExcel, employeeData, API_BASE_URL, API_TOKEN]);

    const exportCustomRangeAttendance = useCallback(async (employeeId, format, startDate, endDate) => {
        const canExport = format === 'pdf' ? uiPermissions.canExportAttendance : uiPermissions.canExportAttendanceExcel;

        if (!canExport) {
            setDeleteError(`You do not have permission to export ${format.toUpperCase()} reports`);
            return;
        }

        try {
            setAttendanceExportLoading(true);

            const employee = employeeData.find(emp => emp.employee_id === employeeId);
            if (!employee?.employee_company) {
                setDeleteError('Employee company information is required');
                return;
            }

            const params = new URLSearchParams({
                employee_id: employeeId,
                company_id: employee.employee_company,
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

                setDeleteError('');
                setShowCustomRangeModal(false);
            } else {
                throw new Error('Export failed');
            }
        } catch (error) {
            console.error(`Error exporting custom range ${format}:`, error);
            setDeleteError(`Failed to export custom range ${format.toUpperCase()} report`);
        } finally {
            setAttendanceExportLoading(false);
        }
    }, [uiPermissions.canExportAttendance, uiPermissions.canExportAttendanceExcel, employeeData, API_BASE_URL, API_TOKEN]);

    // Handler functions
    const handleAttendanceReportClick = useCallback((employee) => {
        if (!uiPermissions.canViewAttendance) {
            setDeleteError('You do not have permission to view attendance reports');
            return;
        }
        setSelectedEmployeeForAttendance(employee);
        setShowAttendanceReportSelectionModal(true);
    }, [uiPermissions.canViewAttendance]);

    const handleAttendanceReportTypeSelection = useCallback((reportType) => {
        if (!selectedEmployeeForAttendance) return;

        setShowAttendanceReportSelectionModal(false);

        if (reportType === 'custom_range') {
            setCustomRangeStartDate('');
            setCustomRangeEndDate('');
            setSelectedAttendanceExportFormat('pdf');
            setShowCustomRangeModal(true);
            return;
        }

        const today = new Date().toISOString().split('T')[0];
        fetchEmployeeAttendanceReport(selectedEmployeeForAttendance.employee_id, reportType, today);
    }, [selectedEmployeeForAttendance, fetchEmployeeAttendanceReport]);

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

    // Excel file validation function
    const validateExcelFile = async (file) => {
        try {
            setValidatingFile(true);
            setValidationResults(null);
            setValidationErrors([]);
            setIsValidFile(false);

            // Read the Excel file
            const data = await file.arrayBuffer();
            const workbook = XLSX.read(data, { type: 'array', cellDates: true });

            // Check if template sheet exists
            const templateSheetName = 'Template - Bulk Employee Add';
            if (!workbook.SheetNames.includes(templateSheetName)) {
                throw new Error('Template sheet "Template - Bulk Employee Add" not found in the uploaded file!');
            }

            const worksheet = workbook.Sheets[templateSheetName];
            const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

            if (jsonData.length < 2) {
                throw new Error('No data rows found in the template sheet');
            }

            // Get headers and validate structure
            const headers = jsonData[0];
            const expectedHeaders = [
                'Employee ID*', 'First Name', 'Middle Name', 'Last Name',
                'Department Code*', 'Designation Code*',
                'Appointment Location Code*', 'Working Location Code*',
                'Hiring Date*', 'Joining Date*'
            ];

            // Check header structure
            const headerErrors = [];
            expectedHeaders.forEach((expectedHeader, index) => {
                if (headers[index] !== expectedHeader) {
                    headerErrors.push(`Column ${index + 1}: Expected "${expectedHeader}", found "${headers[index] || 'empty'}"`);
                }
            });

            if (headerErrors.length > 0) {
                throw new Error(`Invalid template structure:\n${headerErrors.join('\n')}`);
            }

            // Get data rows (skip header)
            const dataRows = jsonData.slice(1).filter(row =>
                row.some(cell => cell !== null && cell !== undefined && cell !== '')
            );

            if (dataRows.length === 0) {
                throw new Error('No data rows found in the template');
            }

            // Validate each row
            const errors = [];
            const validRows = [];
            const employeeIds = new Set();

            for (let i = 0; i < dataRows.length; i++) {
                const rowIndex = i + 2; // +2 because we skip header and array is 0-indexed
                const row = dataRows[i];
                const rowErrors = [];

                // Extract row data
                const [
                    employee_id, employee_first_name, employee_middle_name, employee_last_name,
                    department_code, designation_code,
                    appointment_location_code, working_location_code,
                    employee_hiring_date, employee_joining_date
                ] = row;

                // Validate required fields
                if (!employee_id || String(employee_id).trim() === '') {
                    rowErrors.push('Employee ID is required');
                } else {
                    const empId = String(employee_id).trim();
                    if (employeeIds.has(empId)) {
                        rowErrors.push(`Duplicate Employee ID: ${empId}`);
                    } else {
                        employeeIds.add(empId);
                    }
                }

                if (!department_code || String(department_code).trim() === '') {
                    rowErrors.push('Department Code is required');
                }

                if (!designation_code || String(designation_code).trim() === '') {
                    rowErrors.push('Designation Code is required');
                }

                if (!working_location_code || String(working_location_code).trim() === '') {
                    rowErrors.push('Working Location Code is required');
                }

                // Validate dates
                if (employee_hiring_date) {
                    try {
                        convertToDate(employee_hiring_date);
                    } catch (error) {
                        rowErrors.push(`Invalid hiring date format: ${error.message}`);
                    }
                }

                if (employee_joining_date) {
                    try {
                        convertToDate(employee_joining_date);
                    } catch (error) {
                        rowErrors.push(`Invalid joining date format: ${error.message}`);
                    }
                }

                // Validate against company data (if available)
                if (selectedCompany && companies.length > 0) {
                    const selectedCompanyData = companies.find(c => c.id.toString() === selectedCompany);
                    if (selectedCompanyData) {
                        // Validate department code
                        if (department_code) {
                            const departmentExists = departments.some(dept =>
                                dept.department_code === String(department_code).trim() &&
                                dept.company && dept.company.toString() === selectedCompany
                            );
                            if (!departmentExists) {
                                rowErrors.push(`Department code '${department_code}' not found for selected company`);
                            }
                        }

                        // Validate designation code
                        if (designation_code) {
                            const designationExists = designations.some(desig =>
                                desig.designation_code === String(designation_code).trim() &&
                                desig.company && desig.company.toString() === selectedCompany
                            );
                            if (!designationExists) {
                                rowErrors.push(`Designation code '${designation_code}' not found for selected company`);
                            }
                        }

                        // Validate location codes
                        if (appointment_location_code) {
                            const appointmentLocationExists = locations.some(loc =>
                                loc.location_code === String(appointment_location_code).trim() &&
                                loc.company && loc.company.toString() === selectedCompany
                            );
                            if (!appointmentLocationExists) {
                                rowErrors.push(`Appointment location code '${appointment_location_code}' not found for selected company`);
                            }
                        }

                        if (working_location_code) {
                            const workingLocationExists = locations.some(loc =>
                                loc.location_code === String(working_location_code).trim() &&
                                loc.company && loc.company.toString() === selectedCompany
                            );
                            if (!workingLocationExists) {
                                rowErrors.push(`Working location code '${working_location_code}' not found for selected company`);
                            }
                        }
                    }
                }

                if (rowErrors.length > 0) {
                    errors.push({
                        row: rowIndex,
                        errors: rowErrors,
                        data: {
                            employee_id: employee_id || '',
                            employee_first_name: employee_first_name || '',
                            department_code: department_code || '',
                            designation_code: designation_code || ''
                        }
                    });
                } else {
                    validRows.push({
                        row: rowIndex,
                        data: {
                            employee_id,
                            employee_first_name,
                            employee_middle_name,
                            employee_last_name,
                            department_code,
                            designation_code,
                            appointment_location_code,
                            working_location_code,
                            employee_hiring_date,
                            employee_joining_date
                        }
                    });
                }
            }

            // Set validation results
            const results = {
                totalRows: dataRows.length,
                validRows: validRows.length,
                errorRows: errors.length,
                validRowsData: validRows,
                fileName: file.name,
                fileSize: file.size
            };

            setValidationResults(results);
            setValidationErrors(errors);
            setIsValidFile(errors.length === 0);

            return {
                isValid: errors.length === 0,
                results,
                errors
            };

        } catch (error) {
            const errorMsg = error.message || 'Failed to validate Excel file';
            setValidationResults({
                error: errorMsg,
                fileName: file.name,
                fileSize: file.size
            });
            setValidationErrors([]);
            setIsValidFile(false);
            throw new Error(errorMsg);
        } finally {
            setValidatingFile(false);
        }
    };


    // Personal Info Bulk Upload Functions
    const downloadPersonalTemplate = async (companyId) => {
        try {
            setDownloadingPersonalTemplate(true);
            const response = await fetch(
                `${API_BASE_URL}/api/employee/employee-personal-info/personal-information-bulk-template-download/`,
                {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`
                    }
                }
            );

            if (!response.ok) {
                throw new Error('Failed to download personal info template');
            }

            const contentDisposition = response.headers.get('content-disposition');
            let filename = 'personal_information_template.csv';

            if (contentDisposition) {
                const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
                if (filenameMatch && filenameMatch[1]) {
                    filename = filenameMatch[1].replace(/['"]/g, '');
                }
            }

            if (filename === 'personal_information_template.csv' && companyId) {
                const selectedCompanyData = companies.find(c => c.id.toString() === companyId);
                if (selectedCompanyData) {
                    filename = `${selectedCompanyData.name.replace(/\s+/g, '_')}_personal_information_template.csv`;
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

            return { success: true };
        } catch (error) {
            console.error('Download personal template error:', error);
            throw error;
        } finally {
            setDownloadingPersonalTemplate(false);
        }
    };

    const uploadBulkPersonalInformation = async (companyId, file) => {
        try {
            setBulkPersonalLoading(true);

            if (!file || file.size === 0) {
                throw new Error('Invalid file selected');
            }

            const formData = new FormData();
            formData.append('file', file, file.name);

            const response = await fetch(
                `${API_BASE_URL}/api/employee/employee-personal-info/personal-information-bulk-upload/?company_id=${companyId}`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`
                    },
                    body: formData
                }
            );

            let data;
            try {
                data = await response.json();
            } catch (parseError) {
                console.error('Failed to parse response as JSON:', parseError);
                throw new Error('Invalid response from server');
            }

            if (!response.ok) {
                throw new Error(data.error || `Server error: ${response.status} ${response.statusText}`);
            }

            return data;
        } catch (error) {
            console.error('Bulk personal upload error:', error);
            if (error.name === 'TypeError' && error.message === 'Failed to fetch') {
                throw new Error('Network error: Please check your internet connection and try again');
            }
            throw error;
        } finally {
            setBulkPersonalLoading(false);
        }
    };

    const handleBulkPersonalModalOpen = () => {
        if (!uiPermissions.canCreate) {
            showPermissionAlert('create');
            return;
        }
        setShowBulkPersonalModal(true);
        setSelectedPersonalCompany('');
        setBulkPersonalFile(null);
        setBulkPersonalResults(null);
    };

    const handleBulkPersonalModalClose = () => {
        setShowBulkPersonalModal(false);
        setSelectedPersonalCompany('');
        setBulkPersonalFile(null);
        setBulkPersonalResults(null);
        setPersonalFileInputKey(prev => prev + 1);
    };

    const handleDownloadPersonalTemplate = async () => {
        if (!selectedPersonalCompany) {
            showAlert('Please select a company first');
            return;
        }

        try {
            await downloadPersonalTemplate(selectedPersonalCompany);
        } catch (error) {
            showAlert('Failed to download personal info template. Please try again.');
        }
    };

    const handlePersonalCompanyChange = (e) => {
        const companyId = e.target.value;
        setSelectedPersonalCompany(companyId);
        setBulkPersonalFile(null);
        setBulkPersonalResults(null);
        setPersonalFileInputKey(prev => prev + 1);
    };

    const handlePersonalFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setBulkPersonalResults(null);

            const allowedTypes = [
                'text/csv',
                'application/vnd.ms-excel',
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            ];

            if (!allowedTypes.includes(file.type)) {
                showAlert('Please select a valid CSV or Excel file (.csv, .xlsx, .xls)');
                e.target.value = '';
                setBulkPersonalFile(null);
                return;
            }

            const maxSize = 5 * 1024 * 1024; // 5MB
            if (file.size > maxSize) {
                showAlert('File size should not exceed 5MB');
                e.target.value = '';
                setBulkPersonalFile(null);
                return;
            }

            if (file.size === 0) {
                showAlert('Selected file is empty. Please choose a valid file.');
                e.target.value = '';
                setBulkPersonalFile(null);
                return;
            }

            setBulkPersonalFile(file);
        } else {
            setBulkPersonalFile(null);
            setBulkPersonalResults(null);
        }
    };

    const handleBulkPersonalUpload = async () => {
        if (!selectedPersonalCompany || !bulkPersonalFile) {
            showAlert('Please select a company and choose a file');
            return;
        }

        if (!bulkPersonalFile || bulkPersonalFile.size === 0) {
            showAlert('Invalid file selected. Please choose a valid file.');
            return;
        }

        try {
            const result = await uploadBulkPersonalInformation(selectedPersonalCompany, bulkPersonalFile);
            setBulkPersonalResults(result);

            if (result.successful > 0) {
                fetchEmployees();
            }
        } catch (error) {
            console.error('Upload failed:', error);
            let errorMessage = error.message || 'Failed to upload personal information';

            if (errorMessage.includes('Network error') || errorMessage.includes('Failed to fetch')) {
                errorMessage += '\n\nPlease try:\n1. Check your internet connection\n2. Ensure the file is not open in another application\n3. Try selecting the file again\n4. Contact support if the issue persists';
            }

            setBulkPersonalResults({
                error: errorMessage
            });
        }
    };

    // 4. ADD CONTACT INFO HANDLER FUNCTIONS (Add after personal info handlers):

    // Contact Info Bulk Upload Functions
    const downloadContactTemplate = async (companyId) => {
        try {
            setDownloadingContactTemplate(true);
            const response = await fetch(
                `${API_BASE_URL}/api/employee/employee-contact-info/contact-information-bulk-template-download/`,
                {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`
                    }
                }
            );

            if (!response.ok) {
                throw new Error('Failed to download contact info template');
            }

            const contentDisposition = response.headers.get('content-disposition');
            let filename = 'contact_information_template.csv';

            if (contentDisposition) {
                const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
                if (filenameMatch && filenameMatch[1]) {
                    filename = filenameMatch[1].replace(/['"]/g, '');
                }
            }

            if (filename === 'contact_information_template.csv' && companyId) {
                const selectedCompanyData = companies.find(c => c.id.toString() === companyId);
                if (selectedCompanyData) {
                    filename = `${selectedCompanyData.name.replace(/\s+/g, '_')}_contact_information_template.csv`;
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

            return { success: true };
        } catch (error) {
            console.error('Download contact template error:', error);
            throw error;
        } finally {
            setDownloadingContactTemplate(false);
        }
    };

    const uploadBulkContactInformation = async (companyId, file) => {
        try {
            setBulkContactLoading(true);

            if (!file || file.size === 0) {
                throw new Error('Invalid file selected');
            }

            const formData = new FormData();
            formData.append('file', file, file.name);

            const response = await fetch(
                `${API_BASE_URL}/api/employee/employee-contact-info/contact-information-bulk-upload/?company_id=${companyId}`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`
                    },
                    body: formData
                }
            );

            let data;
            try {
                data = await response.json();
            } catch (parseError) {
                console.error('Failed to parse response as JSON:', parseError);
                throw new Error('Invalid response from server');
            }

            if (!response.ok) {
                throw new Error(data.error || `Server error: ${response.status} ${response.statusText}`);
            }

            return data;
        } catch (error) {
            console.error('Bulk contact upload error:', error);
            if (error.name === 'TypeError' && error.message === 'Failed to fetch') {
                throw new Error('Network error: Please check your internet connection and try again');
            }
            throw error;
        } finally {
            setBulkContactLoading(false);
        }
    };

    const handleBulkContactModalOpen = () => {
        if (!uiPermissions.canCreate) {
            showPermissionAlert('create');
            return;
        }
        setShowBulkContactModal(true);
        setSelectedContactCompany('');
        setBulkContactFile(null);
        setBulkContactResults(null);
    };

    const handleBulkContactModalClose = () => {
        setShowBulkContactModal(false);
        setSelectedContactCompany('');
        setBulkContactFile(null);
        setBulkContactResults(null);
        setContactFileInputKey(prev => prev + 1);
    };

    const handleDownloadContactTemplate = async () => {
        if (!selectedContactCompany) {
            showAlert('Please select a company first');
            return;
        }

        try {
            await downloadContactTemplate(selectedContactCompany);
        } catch (error) {
            showAlert('Failed to download contact info template. Please try again.');
        }
    };

    const handleContactCompanyChange = (e) => {
        const companyId = e.target.value;
        setSelectedContactCompany(companyId);
        setBulkContactFile(null);
        setBulkContactResults(null);
        setContactFileInputKey(prev => prev + 1);
    };

    const handleContactFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setBulkContactResults(null);

            const allowedTypes = [
                'text/csv',
                'application/vnd.ms-excel',
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            ];

            if (!allowedTypes.includes(file.type)) {
                showAlert('Please select a valid CSV or Excel file (.csv, .xlsx, .xls)');
                e.target.value = '';
                setBulkContactFile(null);
                return;
            }

            const maxSize = 5 * 1024 * 1024; // 5MB
            if (file.size > maxSize) {
                showAlert('File size should not exceed 5MB');
                e.target.value = '';
                setBulkContactFile(null);
                return;
            }

            if (file.size === 0) {
                showAlert('Selected file is empty. Please choose a valid file.');
                e.target.value = '';
                setBulkContactFile(null);
                return;
            }

            setBulkContactFile(file);
        } else {
            setBulkContactFile(null);
            setBulkContactResults(null);
        }
    };

    const handleBulkContactUpload = async () => {
        if (!selectedContactCompany || !bulkContactFile) {
            showAlert('Please select a company and choose a file');
            return;
        }

        if (!bulkContactFile || bulkContactFile.size === 0) {
            showAlert('Invalid file selected. Please choose a valid file.');
            return;
        }

        try {
            const result = await uploadBulkContactInformation(selectedContactCompany, bulkContactFile);
            setBulkContactResults(result);

            if (result.successful > 0) {
                fetchEmployees();
            }
        } catch (error) {
            console.error('Upload failed:', error);
            let errorMessage = error.message || 'Failed to upload contact information';

            if (errorMessage.includes('Network error') || errorMessage.includes('Failed to fetch')) {
                errorMessage += '\n\nPlease try:\n1. Check your internet connection\n2. Ensure the file is not open in another application\n3. Try selecting the file again\n4. Contact support if the issue persists';
            }

            setBulkContactResults({
                error: errorMessage
            });
        }
    };



    const downloadBulkTemplate = async (companyId) => {
        try {
            setDownloadingTemplate(true);
            const response = await fetch(
                `${API_BASE_URL}/api/employee/employee-bulk-operations/download-bulk-employee-add-template/?company_pk=${companyId}`,
                {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`
                    }
                }
            );

            if (!response.ok) {
                throw new Error('Failed to download template');
            }

            // Get filename from response headers with improved parsing
            const contentDisposition = response.headers.get('content-disposition');
            let filename = 'bulk_employee_template.xlsx'; // Default fallback

            if (contentDisposition) {
                // More robust parsing of Content-Disposition header
                const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
                if (filenameMatch && filenameMatch[1]) {
                    filename = filenameMatch[1].replace(/['"]/g, '');
                }
            }

            // Fallback: If header parsing fails, generate filename using selected company
            if (filename === 'bulk_employee_template.xlsx' && selectedCompany) {
                const selectedCompanyData = companies.find(c => c.id.toString() === selectedCompany);
                if (selectedCompanyData) {
                    filename = `${selectedCompanyData.name.replace(/\s+/g, '_')}_bulk_employee_add_template.xlsx`;
                }
            }

            // Create blob and download
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);

            return { success: true };
        } catch (error) {
            console.error('Download template error:', error);
            throw error;
        } finally {
            setDownloadingTemplate(false);
        }
    };

    const uploadBulkEmployees = async (companyId, file) => {
        try {
            setBulkLoading(true);
            const formData = new FormData();
            formData.append('company_pk', companyId);
            formData.append('file', file);

            const response = await fetch(
                `${API_BASE_URL}/api/employee/employee-bulk-operations/bulk-add-employee/`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`
                    },
                    body: formData
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Failed to upload employees');
            }

            return data;
        } catch (error) {
            console.error('Bulk upload error:', error);
            throw error;
        } finally {
            setBulkLoading(false);
        }
    };

    const handleBulkModalOpen = () => {
        if (!uiPermissions.canCreate) {
            showPermissionAlert('create');
            return;
        }
        setShowBulkModal(true);
        setSelectedCompany('');
        setBulkFile(null);
        setBulkResults(null);
    };

    const handleBulkModalClose = () => {
        setShowBulkModal(false);
        setSelectedCompany('');
        setBulkFile(null);
        setBulkResults(null);

        // Reset validation states to clear file validation results
        setValidatingFile(false);
        setValidationResults(null);
        setValidationErrors([]);
        setIsValidFile(false);
    };

    const handleDownloadTemplate = async () => {
        if (!selectedCompany) {
            showAlert('Please select a company first');
            return;
        }

        try {
            await downloadBulkTemplate(selectedCompany);
        } catch (error) {
            showAlert('Failed to download template. Please try again.');
        }
    };

    const handleCompanyChange = async (e) => {
        const companyId = e.target.value;
        setSelectedCompany(companyId);

        // Reset validation when company changes
        setValidationResults(null);
        setValidationErrors([]);
        setIsValidFile(false);

        // Re-validate file if exists and company is selected
        if (bulkFile && companyId) {
            try {
                await validateExcelFile(bulkFile);
            } catch (error) {
                console.error('Validation error:', error);
            }
        }
    };

    const handleFileChange = async (e) => {
        const file = e.target.files[0];
        if (file) {
            // Reset previous validation
            setValidationResults(null);
            setValidationErrors([]);
            setIsValidFile(false);
            setBulkResults(null);

            // Validate file type
            const allowedTypes = [
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                'application/vnd.ms-excel'
            ];

            if (!allowedTypes.includes(file.type)) {
                showAlert('Please select a valid Excel file (.xlsx or .xls)');
                e.target.value = '';
                setBulkFile(null);
                return;
            }

            // Validate file size (10MB max)
            const maxSize = 10 * 1024 * 1024; // 10MB
            if (file.size > maxSize) {
                showAlert('File size should not exceed 10MB');
                e.target.value = '';
                setBulkFile(null);
                return;
            }

            setBulkFile(file);

            // Start validation if company is selected
            if (selectedCompany) {
                try {
                    await validateExcelFile(file);
                } catch (error) {
                    console.error('Validation error:', error);
                }
            }
        } else {
            setBulkFile(null);
            setValidationResults(null);
            setValidationErrors([]);
            setIsValidFile(false);
        }
    };

    const handleBulkUpload = async () => {
        if (!selectedCompany || !bulkFile) {
            showAlert('Please select a company and choose a file');
            return;
        }

        try {
            const result = await uploadBulkEmployees(selectedCompany, bulkFile);
            setBulkResults(result);

            // Refresh employee list if any employees were created
            if (result.msg && result.msg.includes('Successfully created')) {
                fetchEmployees();
            }

            setTimeout(function () {
                window.location.reload();
            }, 2000);

        } catch (error) {
            setBulkResults({
                error: error.message || 'Failed to upload employees'
            });
        }
    };


    // Get filtered dropdown options based on hierarchy
    const filterOptions = useMemo(() => {
        // All companies
        const allCompanies = companies;

        // Filter locations based on selected company
        const filteredLocations = companyFilter
            ? locations.filter(location =>
                location.company && location.company.toString() === companyFilter
            )
            : locations;

        // Filter departments based on selected company and location
        const filteredDepartments = companyFilter
            ? departments.filter(department =>
                department.company && department.company.toString() === companyFilter
            )
            : departments;

        // Further filter departments by location if location is selected
        const finalFilteredDepartments = locationFilter && filteredLocations.length > 0
            ? filteredDepartments.filter(department => {
                const selectedLocation = filteredLocations.find(loc => loc.id.toString() === locationFilter);
                return selectedLocation && department.location && department.location.toString() === selectedLocation.id.toString();
            })
            : filteredDepartments;

        // Filter designations based on selected company and department
        const filteredDesignations = companyFilter
            ? designations.filter(designation =>
                designation.company && designation.company.toString() === companyFilter
            )
            : designations;

        // Further filter designations by department if department is selected
        const finalFilteredDesignations = departmentFilter && finalFilteredDepartments.length > 0
            ? filteredDesignations.filter(designation => {
                const selectedDepartment = finalFilteredDepartments.find(dept => dept.id.toString() === departmentFilter);
                return selectedDepartment && designation.department && designation.department.toString() === selectedDepartment.id.toString();
            })
            : filteredDesignations;

        // Get unique statuses from employee data
        const statuses = [...new Set(employeeData.map(emp => emp.employee_status).filter(Boolean))];

        return {
            companies: allCompanies,
            locations: filteredLocations,
            departments: finalFilteredDepartments,
            designations: finalFilteredDesignations,
            statuses
        };
    }, [companies, locations, departments, designations, employeeData, companyFilter, locationFilter, departmentFilter]);

    const handleItemsPerPageChange = (newItemsPerPage) => {
        setItemsPerPage(newItemsPerPage);
        setCurrentPage(1);
    };

    // Filter and search employees
    const filteredEmployees = useMemo(() => {
        return employeeData.filter(employee => {
            const matchesSearch = searchTerm === '' ||
                employee.employee_full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                employee.employee_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                employee.employee_department_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                employee.employee_designation_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                employee.contact_information?.employee_personal_email?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesStatus = statusFilter === '' || employee.employee_status === statusFilter;

            const matchesCompany = companyFilter === '' ||
                (employee.employee_company && employee.employee_company.toString() === companyFilter);

            const matchesLocation = locationFilter === '' ||
                (employee.employee_working_location && employee.employee_working_location.toString() === locationFilter);

            const matchesDepartment = departmentFilter === '' ||
                (employee.employee_department && employee.employee_department.toString() === departmentFilter);

            const matchesDesignation = designationFilter === '' ||
                (employee.employee_designation && employee.employee_designation.toString() === designationFilter);

            return matchesSearch && matchesStatus && matchesDepartment && matchesCompany && matchesLocation && matchesDesignation;
        });
    }, [employeeData, searchTerm, statusFilter, departmentFilter, companyFilter, locationFilter, designationFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredEmployees.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentEmployees = filteredEmployees.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, statusFilter, departmentFilter, companyFilter, locationFilter, designationFilter, itemsPerPage]);

    // Reset dependent filters when company changes
    useEffect(() => {
        if (companyFilter === '') {
            setLocationFilter('');
            setDepartmentFilter('');
            setDesignationFilter('');
        } else {
            // Reset location-dependent filters when company changes
            setLocationFilter('');
            setDepartmentFilter('');
            setDesignationFilter('');
        }
    }, [companyFilter]);

    // Reset department and designation filters when location changes
    useEffect(() => {
        if (locationFilter === '') {
            setDepartmentFilter('');
            setDesignationFilter('');
        } else {
            // Reset department-dependent filters when location changes
            setDepartmentFilter('');
            setDesignationFilter('');
        }
    }, [locationFilter]);

    // Reset designation filter when department changes
    useEffect(() => {
        if (departmentFilter === '') {
            setDesignationFilter('');
        }
    }, [departmentFilter]);

    // ✅ PERMISSIONS: Handle delete employee with permission check
    const handleDeleteClick = (employee) => {
        if (!uiPermissions.canDelete) {
            showPermissionAlert('delete');
            return;
        }
        setEmployeeToDelete(employee);
        setShowDeleteModal(true);
        setDeleteError('');
    };

    const handleDeleteConfirm = async () => {
        if (!employeeToDelete) return;

        // ✅ PERMISSIONS: Double-check delete permission
        if (!uiPermissions.canDelete) {
            showPermissionAlert('delete');
            setShowDeleteModal(false);
            setEmployeeToDelete(null);
            return;
        }

        try {
            await deleteEmployee(employeeToDelete.employee_id);
            fetchEmployees();
            setShowDeleteModal(false);
            setEmployeeToDelete(null);
            setDeleteError('');
            // console.log('Employee deleted successfully');
        } catch (error) {
            // console.error('Error deleting employee:', error);
            setDeleteError('Failed to delete employee. Please try again.');
        }
    };

    const handleDeleteCancel = () => {
        setShowDeleteModal(false);
        setEmployeeToDelete(null);
        setDeleteError('');
    };

    // Clear all filters
    const clearFilters = () => {
        setSearchTerm('');
        setStatusFilter('');
        setDepartmentFilter('');
        setCompanyFilter('');
        setLocationFilter('');
        setDesignationFilter('');
        setCurrentPage(1);
    };

    // ✅ PERMISSIONS: Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Employee Management" title="Employee List" />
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

    if (loading || dropdownLoading) {
        return (
            <>
                <PageTitle subName="Employee Management" title="Employee List" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">
                                        {loading ? 'Loading employees...' : 'Loading filter options...'}
                                    </span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        // ✅ PERMISSIONS: PageAccessGuard wrapper
        <PageAccessGuard featureName="employee-list" requiredAction="view">
            <>
                <PageTitle subName="Employee Management" title="Employee List" />

                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader className="border-bottom">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <CardTitle as={'h4'} className="mb-0">All Employee List</CardTitle>
                                    <div className="d-flex gap-2">

                                        {uiPermissions.canAnalyze && (
                                            <Button
                                                variant="info"
                                                size="sm"
                                                onClick={handleNewcomerModalOpen}
                                            >
                                                <IconifyIcon icon="solar:chart-broken" className="me-1" />
                                                Analytics
                                            </Button>
                                        )}

                                        {uiPermissions.canExport && (
                                            <Button
                                                variant="success"
                                                size="sm"
                                                onClick={handleExportModalOpen}
                                            >
                                                <IconifyIcon icon="solar:export-broken" className="me-1" />
                                                Export
                                            </Button>
                                        )}

                                        {uiPermissions.canCreate && (
                                            <Dropdown>
                                                <Dropdown.Toggle variant="info" size="sm" id="bulk-operations-dropdown">
                                                    <IconifyIcon icon="solar:upload-broken" className="me-1" />
                                                    Bulk Operations
                                                </Dropdown.Toggle>
                                                <Dropdown.Menu>
                                                    <Dropdown.Item onClick={handleBulkModalOpen}>
                                                        <IconifyIcon icon="solar:user-plus-broken" className="me-2" />
                                                        Bulk Add Employee
                                                    </Dropdown.Item>
                                                    <Dropdown.Item onClick={handleBulkPersonalModalOpen}>
                                                        <IconifyIcon icon="solar:user-id-broken" className="me-2" />
                                                        Bulk Add Personal Info
                                                    </Dropdown.Item>
                                                    <Dropdown.Item onClick={handleBulkContactModalOpen}>
                                                        <IconifyIcon icon="solar:phone-broken" className="me-2" />
                                                        Bulk Add Contact Info
                                                    </Dropdown.Item>
                                                    <Dropdown.Item onClick={handleBulkBankModalOpen}>
                                                        <IconifyIcon icon="solar:card-broken" className="me-2" />
                                                        Bulk Add Bank Info
                                                    </Dropdown.Item>
                                                </Dropdown.Menu>
                                            </Dropdown>
                                        )}

                                        {uiPermissions.canCreate && (
                                            <Link href="/employees/add-employee">
                                                <Button variant="primary" size="sm">
                                                    <IconifyIcon icon="solar:user-plus-broken" className="me-1" />
                                                    Add Employee
                                                </Button>
                                            </Link>
                                        )}

                                        {/* NEW: Generate Appointment Letter Button */}
                                        {uiPermissions.canCreate && (
                                            <Button
                                                variant="warning"
                                                size="sm"
                                                onClick={handleAppointmentLetterOpen}
                                            >
                                                <IconifyIcon icon="solar:document-add-broken" className="me-1" />
                                                Appointment Letter
                                            </Button>
                                        )}

                                    </div>
                                </div>

                                {/* Search and Filters */}
                                <Row className="g-3">
                                    <Col md={2}>
                                        <InputGroup>
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-broken" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search employees..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={companyFilter}
                                            onChange={(e) => setCompanyFilter(e.target.value)}
                                            disabled={dropdownLoading}
                                        >
                                            <option value="">All Companies</option>
                                            {filterOptions.companies.map(company => (
                                                <option key={company.id} value={company.id}>{company.name}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={locationFilter}
                                            onChange={(e) => setLocationFilter(e.target.value)}
                                            disabled={!companyFilter || dropdownLoading}
                                        >
                                            <option value="">All Locations</option>
                                            {filterOptions.locations.map(location => (
                                                <option key={location.id} value={location.id}>
                                                    {location.name} - {location.location_type}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={departmentFilter}
                                            onChange={(e) => setDepartmentFilter(e.target.value)}
                                            disabled={!companyFilter || dropdownLoading}
                                        >
                                            <option value="">All Departments</option>
                                            {filterOptions.departments.map(dept => (
                                                <option key={dept.id} value={dept.id}>{dept.name}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={designationFilter}
                                            onChange={(e) => setDesignationFilter(e.target.value)}
                                            disabled={!companyFilter || dropdownLoading}
                                        >
                                            <option value="">All Designations</option>
                                            {filterOptions.designations.map(designation => (
                                                <option key={designation.id} value={designation.id}>{designation.title}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={1}>
                                        <Form.Select
                                            value={statusFilter}
                                            onChange={(e) => setStatusFilter(e.target.value)}
                                        >
                                            <option value="">Status</option>
                                            {filterOptions.statuses.map(status => (
                                                <option key={status} value={status}>{status}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={1}>
                                        <Button
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                            disabled={!searchTerm && !statusFilter && !departmentFilter && !companyFilter && !locationFilter && !designationFilter}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" />
                                        </Button>
                                    </Col>
                                </Row>

                                {/* Sort and Pagination Controls */}
                                <div className="d-flex justify-content-end align-items-center mt-3">
                                    <div className="d-flex align-items-center gap-2">
                                        <span className="text-muted small">Show:</span>
                                        <Form.Select
                                            size="sm"
                                            style={{ width: 'auto' }}
                                            value={itemsPerPage}
                                            onChange={(e) => handleItemsPerPageChange(Number(e.target.value))}
                                        >
                                            <option value={5}>5</option>
                                            <option value={10}>10</option>
                                            <option value={20}>20</option>
                                            <option value={50}>50</option>
                                            <option value={100}>100</option>
                                        </Form.Select>
                                        <span className="text-muted small">per page</span>
                                    </div>
                                </div>

                                {/* Filter Summary */}
                                {(searchTerm || statusFilter || departmentFilter || companyFilter || locationFilter || designationFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredEmployees.length} of {employeeData.length} employees
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {companyFilter && <span className="ms-1">• Company: {filterOptions.companies.find(c => c.id.toString() === companyFilter)?.name}</span>}
                                            {locationFilter && <span className="ms-1">• Location: {filterOptions.locations.find(l => l.id.toString() === locationFilter)?.name}</span>}
                                            {departmentFilter && <span className="ms-1">• Department: {filterOptions.departments.find(d => d.id.toString() === departmentFilter)?.name}</span>}
                                            {designationFilter && <span className="ms-1">• Designation: {filterOptions.designations.find(d => d.id.toString() === designationFilter)?.title}</span>}
                                            {statusFilter && <span className="ms-1">• Status: {statusFilter}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentEmployees.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:users-group-two-rounded-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Employees Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredEmployees.length === 0 && employeeData.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "Get started by adding your first employee"
                                            }
                                        </p>
                                        {filteredEmployees.length === 0 && employeeData.length > 0 ? (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        ) : uiPermissions.canCreate && (
                                            <Link href="/employees/add-employee">
                                                <Button variant="primary">
                                                    <IconifyIcon icon="solar:user-plus-broken" className="me-1" />
                                                    Add Employee
                                                </Button>
                                            </Link>
                                        )}
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th style={{ width: 20 }}></th>
                                                    <th>Employee ID & Name</th>
                                                    <th>Designation</th>
                                                    <th>Department</th>
                                                    <th>Company</th>
                                                    <th>Working Location</th> {/* Add this line */}
                                                    <th>Status</th>
                                                    <th>Joining Date</th>
                                                    <th>Contact</th>
                                                    <th>Action</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentEmployees.map((employee, idx) => (
                                                    <tr key={employee.employee_id}>
                                                        <td>

                                                        </td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div>
                                                                    {employee.employee_photo ? (
                                                                        <Image
                                                                            src={employee.employee_photo}
                                                                            alt="employee"
                                                                            className="avatar-sm rounded-circle"
                                                                            width={40}
                                                                            height={40}
                                                                        />
                                                                    ) : (
                                                                        <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                            <IconifyIcon icon="solar:user-broken" className="text-primary fs-18" />
                                                                        </div>
                                                                    )}
                                                                </div>
                                                                <div>
                                                                    {/* ✅ PERMISSIONS: View link with permission check */}
                                                                    {uiPermissions.canView ? (
                                                                        <Link href={`/employees/${employee.employee_id}`} className="text-dark fw-medium fs-15">
                                                                            {employee.employee_full_name || 'N/A'}
                                                                        </Link>
                                                                    ) : (
                                                                        <span className="text-dark fw-medium fs-15">
                                                                            {employee.employee_full_name || 'N/A'}
                                                                        </span>
                                                                    )}
                                                                    <p className="text-muted mb-0 fs-13">ID: {employee.employee_id}</p>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <span className="text-dark fw-medium">
                                                                {employee.employee_designation_name || 'Not Assigned'}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <span className="text-dark fw-medium">
                                                                {employee.employee_department_name || 'Not Assigned'}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <span className="text-muted">
                                                                {employee.employee_company_name || 'Not Assigned'}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <span className="text-muted">
                                                                {(() => {
                                                                    if (!employee.employee_working_location) return 'Not Assigned';
                                                                    const workingLocation = locations.find(loc =>
                                                                        loc.id && loc.id.toString() === employee.employee_working_location.toString()
                                                                    );
                                                                    return workingLocation ? `${workingLocation.name} - ${workingLocation.location_type}` : 'Not Assigned';
                                                                })()}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <span className={`badge ${getStatusBadgeClass(employee.employee_status)} fs-12 px-2 py-1`}>
                                                                {employee.employee_status}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            {employee.employee_joining_date
                                                                ? new Date(employee.employee_joining_date).toLocaleDateString('en-US', {
                                                                    day: '2-digit',
                                                                    month: 'short',
                                                                    year: 'numeric'
                                                                })
                                                                : 'Not Set'
                                                            }
                                                        </td>
                                                        <td>
                                                            <div className="d-flex flex-column">
                                                                <span className="fs-13 text-dark">
                                                                    {employee.contact_information?.employee_personal_contact_no || 'N/A'}
                                                                </span>
                                                                <span className="fs-12 text-muted">
                                                                    {employee.contact_information?.employee_personal_email || 'N/A'}
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-2">
                                                                {/* Existing buttons */}
                                                                {uiPermissions.canView && (
                                                                    <Link href={`/employees/${employee.employee_id}`}>
                                                                        <Button variant="light" size="sm" title="View Employee">
                                                                            <IconifyIcon icon="solar:eye-broken" className="align-middle fs-18" />
                                                                        </Button>
                                                                    </Link>
                                                                )}

                                                                {uiPermissions.canUpdate && (
                                                                    <Link href={`/employees/${employee.employee_id}/edit`}>
                                                                        <Button variant="soft-primary" size="sm" title="Edit Employee">
                                                                            <IconifyIcon icon="solar:pen-2-broken" className="align-middle fs-18" />
                                                                        </Button>
                                                                    </Link>
                                                                )}

                                                                {/* ADD THIS NEW ATTENDANCE REPORT DROPDOWN */}
                                                                {uiPermissions.canViewAttendance && (
                                                                    <Dropdown>
                                                                        <Dropdown.Toggle
                                                                            variant="soft-info"
                                                                            size="sm"
                                                                            title="Attendance Reports"
                                                                            disabled={attendanceReportLoading || attendanceExportLoading}
                                                                        >
                                                                            <IconifyIcon icon="solar:chart-broken" className="align-middle fs-18" />
                                                                        </Dropdown.Toggle>
                                                                        <Dropdown.Menu>
                                                                            <Dropdown.Header>Attendance Reports</Dropdown.Header>
                                                                            <Dropdown.Item onClick={() => handleAttendanceReportClick(employee)}>
                                                                                <IconifyIcon icon="solar:calendar-broken" className="me-2" />
                                                                                View Reports
                                                                            </Dropdown.Item>
                                                                            <Dropdown.Divider />
                                                                            <Dropdown.Header>Quick Exports</Dropdown.Header>
                                                                            <Dropdown.Item
                                                                                onClick={() => exportEmployeeAttendancePDF(employee.employee_id, 'daily', new Date().toISOString().split('T')[0])}
                                                                                disabled={attendanceExportLoading}
                                                                            >
                                                                                <IconifyIcon icon="solar:file-text-broken" className="me-2" />
                                                                                Today&apos;s PDF
                                                                            </Dropdown.Item>
                                                                            {uiPermissions.canExportAttendanceExcel && (
                                                                                <Dropdown.Item
                                                                                    onClick={() => exportEmployeeAttendanceExcel(employee.employee_id, 'monthly', new Date().toISOString().split('T')[0])}
                                                                                    disabled={attendanceExportLoading}
                                                                                >
                                                                                    <IconifyIcon icon="solar:file-excel-broken" className="me-2" />
                                                                                    Monthly Excel
                                                                                </Dropdown.Item>
                                                                            )}
                                                                        </Dropdown.Menu>
                                                                    </Dropdown>
                                                                )}

                                                                {uiPermissions.canDelete && (
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        title="Delete Employee"
                                                                        onClick={() => handleDeleteClick(employee)}
                                                                        disabled={!uiPermissions.canDelete}
                                                                    >
                                                                        <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="align-middle fs-18" />
                                                                    </Button>
                                                                )}

                                                                {uiPermissions.canExport && (
                                                                    <Button
                                                                        variant="soft-info"
                                                                        size="sm"
                                                                        title="Export Payroll Statement"
                                                                        onClick={() => handlePayrollExportModalOpen(employee)}
                                                                        disabled={!uiPermissions.canExport}
                                                                    >
                                                                        <IconifyIcon icon="solar:document-broken" className="align-middle fs-18" />
                                                                    </Button>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </CardBody>

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <CardFooter>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <div className="d-flex align-items-center gap-3">
                                            <div className="text-muted">
                                                Showing {startIndex + 1} to {Math.min(endIndex, filteredEmployees.length)} of {filteredEmployees.length} employee{filteredEmployees.length !== 1 ? 's' : ''}
                                                {filteredEmployees.length !== employeeData.length && (
                                                    <span className="text-info ms-1">
                                                        (filtered from {employeeData.length} total)
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="d-flex align-items-center gap-3">
                                            {/* Items per page selector */}
                                            <div className="d-flex align-items-center gap-2">
                                                <span className="text-muted small">Rows per page:</span>
                                                <Form.Select
                                                    size="sm"
                                                    style={{ width: '70px' }}
                                                    value={itemsPerPage}
                                                    onChange={(e) => handleItemsPerPageChange(Number(e.target.value))}
                                                >
                                                    <option value={5}>5</option>
                                                    <option value={10}>10</option>
                                                    <option value={20}>20</option>
                                                    <option value={50}>50</option>
                                                    <option value={100}>100</option>
                                                </Form.Select>
                                            </div>

                                            {/* Pagination navigation */}
                                            {totalPages > 1 && (
                                                <nav aria-label="Page navigation">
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

                                                        {/* Page numbers */}
                                                        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                                            let pageNum;
                                                            if (totalPages <= 5) {
                                                                pageNum = i + 1;
                                                            } else if (currentPage <= 3) {
                                                                pageNum = i + 1;
                                                            } else if (currentPage >= totalPages - 2) {
                                                                pageNum = totalPages - 4 + i;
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

                                                        <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                                                            <Button
                                                                className="page-link"
                                                                variant="link"
                                                                onClick={() => setCurrentPage(currentPage + 1)}
                                                                disabled={currentPage === totalPages}
                                                            >
                                                                Next
                                                            </Button>
                                                        </li>
                                                    </ul>
                                                </nav>
                                            )}
                                        </div>
                                    </div>
                                </CardFooter>
                            )}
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
                            <h5>Employee: {selectedEmployeeForAttendance?.employee_full_name || 'Unknown'}</h5>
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
                                                        <p className="mb-1">Date: {new Date(attendanceReportData.report_date.date).toLocaleDateString('en-US', {
                                                            weekday: 'long',
                                                            year: 'numeric',
                                                            month: 'long',
                                                            day: 'numeric'
                                                        })}</p>
                                                        <p className="mb-1">Day: {attendanceReportData.report_date.weekday}</p>
                                                        <p className="mb-0">Status:
                                                            <Badge bg={getStatusBadge(attendanceReportData.attendance_data?.status)} className="ms-2">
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
                                                            <Badge bg={getStatusBadge(record.status)} className="fs-11">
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
                                                                            showAlert(record.notes);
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
                    </Modal.Footer>
                </Modal>

                {/* Custom Range Export Modal */}
                <Modal show={showCustomRangeModal} onHide={() => setShowCustomRangeModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:calendar-search-broken" className="me-2" />
                            Custom Range Export
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="text-center mb-4">
                            <h5>Employee: {selectedEmployeeForAttendance?.employee_full_name}</h5>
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
                            {uiPermissions.canExportAttendanceExcel && (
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
                        <Button variant="secondary" onClick={() => setShowCustomRangeModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant={selectedAttendanceExportFormat === 'pdf' ? 'danger' : 'success'}
                            onClick={() => {
                                exportCustomRangeAttendance(
                                    selectedEmployeeForAttendance?.employee_id,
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

                {/* ✅ PERMISSIONS: Delete Confirmation Modal with enhanced permission checking */}
                <Modal show={showDeleteModal} onHide={handleDeleteCancel} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                            Confirm Delete
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {employeeToDelete && (
                            <div>
                                <p className="mb-3">Are you sure you want to delete this employee? This action cannot be undone.</p>
                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center gap-3">
                                        {employeeToDelete.employee_photo ? (
                                            <Image
                                                src={employeeToDelete.employee_photo}
                                                alt="employee"
                                                className="avatar-md rounded-circle"
                                                width={48}
                                                height={48}
                                            />
                                        ) : (
                                            <div className="avatar-md bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                <IconifyIcon icon="solar:user-broken" className="text-primary fs-24" />
                                            </div>
                                        )}
                                        <div>
                                            <h6 className="mb-1">{employeeToDelete.employee_full_name}</h6>
                                            <p className="text-muted mb-0">ID: {employeeToDelete.employee_id}</p>
                                            <p className="text-muted mb-0">{employeeToDelete.employee_department_name} • {employeeToDelete.employee_designation_name}</p>
                                        </div>
                                    </div>
                                </div>

                                {/* ✅ PERMISSIONS: Show error if permission denied */}
                                {deleteError && (
                                    <Alert variant="danger" className="mt-3 mb-0">
                                        <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                        {deleteError}
                                    </Alert>
                                )}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleDeleteCancel}>
                            Cancel
                        </Button>
                        {/* ✅ PERMISSIONS: Delete button with permission check */}
                        <Button
                            variant="danger"
                            onClick={handleDeleteConfirm}
                            disabled={!uiPermissions.canDelete}
                        >
                            <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-1" />
                            {uiPermissions.canDelete ? 'Delete Employee' : 'No Permission'}
                        </Button>
                    </Modal.Footer>
                </Modal>
                <Modal
                    show={showBulkModal}
                    onHide={handleBulkModalClose}
                    size="lg"
                    centered
                >
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:upload-broken" className="me-2" />
                            Bulk Add Employees
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {!bulkResults ? (
                            <div>
                                <Alert variant="info" className="mb-4">
                                    <h6 className="alert-heading">
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                        How to bulk add employees:
                                    </h6>
                                    <ol className="mb-0 ps-3">
                                        <li>Select your company</li>
                                        <li>Download the Excel template</li>
                                        <li>Fill in employee information in the template</li>
                                        <li>Upload the completed file</li>
                                    </ol>
                                </Alert>

                                {/* Company Selection */}
                                <Row className="mb-3">
                                    <Col md={12}>
                                        <Form.Group>
                                            <Form.Label className="fw-medium">
                                                Select Company <span className="text-danger">*</span>
                                            </Form.Label>
                                            <Form.Select
                                                value={selectedCompany}
                                                onChange={handleCompanyChange}  // Changed from setSelectedCompany to handleCompanyChange
                                                disabled={bulkLoading || validatingFile}
                                            >
                                                <option value="">Choose a company...</option>
                                                {companies.map(company => (
                                                    <option key={company.id} value={company.id}>
                                                        {company.name}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {/* Template Download */}
                                <Row className="mb-3">
                                    <Col md={12}>
                                        <div className="bg-light p-3 rounded">
                                            <div className="d-flex justify-content-between align-items-center">
                                                <div>
                                                    <h6 className="mb-1">Step 1: Download Template</h6>
                                                    <small className="text-muted">
                                                        Download the Excel template with your company&apos;s departments,
                                                        designations, and locations
                                                    </small>
                                                </div>
                                                <Button
                                                    variant="outline-primary"
                                                    onClick={handleDownloadTemplate}
                                                    disabled={!selectedCompany || downloadingTemplate}
                                                >
                                                    {downloadingTemplate ? (
                                                        <>
                                                            <div className="spinner-border spinner-border-sm me-2" />
                                                            Downloading...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <IconifyIcon icon="solar:download-broken" className="me-1" />
                                                            Download Template
                                                        </>
                                                    )}
                                                </Button>
                                            </div>
                                        </div>
                                    </Col>
                                </Row>

                                {/* File Upload with Validation */}
                                <Row className="mb-3">
                                    <Col md={12}>
                                        <Form.Group>
                                            <Form.Label className="fw-medium">
                                                Step 2: Upload Completed File <span className="text-danger">*</span>
                                            </Form.Label>
                                            <Form.Control
                                                type="file"
                                                accept=".xlsx,.xls"
                                                onChange={handleFileChange}
                                                disabled={!selectedCompany || bulkLoading || validatingFile}
                                            />
                                            <Form.Text className="text-muted">
                                                {!selectedCompany
                                                    ? "Please select a company first to enable file upload"
                                                    : "Supported formats: .xlsx, .xls (Max size: 10MB)"
                                                }
                                            </Form.Text>

                                            {/* File Selection Status */}
                                            {bulkFile && (
                                                <div className="mt-2">
                                                    <small className="text-info">
                                                        <IconifyIcon icon="solar:document-broken" className="me-1" />
                                                        Selected: {bulkFile.name} ({(bulkFile.size / 1024 / 1024).toFixed(2)} MB)
                                                    </small>
                                                </div>
                                            )}
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {/* Validation Progress */}
                                {validatingFile && (
                                    <Row className="mb-3">
                                        <Col md={12}>
                                            <Alert variant="info" className="mb-0">
                                                <div className="d-flex align-items-center">
                                                    <div className="spinner-border spinner-border-sm me-3" />
                                                    <div>
                                                        <h6 className="mb-1">Validating Excel File...</h6>
                                                        <small>Please wait while we check your data for errors</small>
                                                    </div>
                                                </div>
                                            </Alert>
                                        </Col>
                                    </Row>
                                )}

                                {/* Validation Results */}
                                {validationResults && !validatingFile && (
                                    <Row className="mb-3">
                                        <Col md={12}>
                                            {validationResults.error ? (
                                                <Alert variant="danger">
                                                    <h6 className="alert-heading">
                                                        <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                                        File Validation Failed
                                                    </h6>
                                                    <p className="mb-0">{validationResults.error}</p>
                                                </Alert>
                                            ) : (
                                                <div>
                                                    {/* Success Summary */}
                                                    {isValidFile ? (
                                                        <Alert variant="success">
                                                            <h6 className="alert-heading">
                                                                <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                                                                File Validation Successful!
                                                            </h6>
                                                            <p className="mb-2">
                                                                All {validationResults.validRows} rows are valid and ready for upload.
                                                            </p>
                                                            <small className="text-success">
                                                                ✓ {validationResults.validRows} employees will be created
                                                            </small>
                                                        </Alert>
                                                    ) : (
                                                        <Alert variant="danger">
                                                            <h6 className="alert-heading">
                                                                <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                                                File Validation Failed
                                                            </h6>
                                                            <p className="mb-2">
                                                                Found {validationErrors.length} rows with errors out of {validationResults.totalRows} total rows.
                                                            </p>
                                                            {validationResults.validRows > 0 && (
                                                                <small className="text-success d-block">
                                                                    ✓ {validationResults.validRows} rows are valid
                                                                </small>
                                                            )}
                                                            <small className="text-danger">
                                                                ✗ {validationErrors.length} rows have errors (see details below)
                                                            </small>
                                                        </Alert>
                                                    )}

                                                    {/* Error Details */}
                                                    {validationErrors.length > 0 && (
                                                        <div className="mt-3">
                                                            <h6 className="text-danger mb-3">
                                                                <IconifyIcon icon="solar:warning-circle-broken" className="me-2" />
                                                                Validation Errors ({validationErrors.length} rows)
                                                            </h6>
                                                            <div
                                                                className="border rounded p-3 bg-light"
                                                                style={{ maxHeight: '300px', overflowY: 'auto' }}
                                                            >
                                                                {validationErrors.map((error, index) => (
                                                                    <div key={index} className="mb-3 pb-2 border-bottom">
                                                                        <div className="d-flex justify-content-between align-items-start mb-2">
                                                                            <strong className="text-danger">
                                                                                Row {error.row}
                                                                            </strong>
                                                                            {error.data.employee_id && (
                                                                                <small className="text-muted">
                                                                                    ID: {error.data.employee_id}
                                                                                </small>
                                                                            )}
                                                                        </div>
                                                                        {error.data.employee_first_name && (
                                                                            <div className="small text-muted mb-1">
                                                                                Employee: {error.data.employee_first_name}
                                                                            </div>
                                                                        )}
                                                                        <ul className="small text-danger mb-0 ps-3">
                                                                            {error.errors.map((err, errIndex) => (
                                                                                <li key={errIndex}>{err}</li>
                                                                            ))}
                                                                        </ul>
                                                                    </div>
                                                                ))}
                                                            </div>

                                                            <div className="mt-3 p-3 bg-warning bg-opacity-10 rounded">
                                                                <h6 className="text-warning mb-2">
                                                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                                                    How to fix these errors:
                                                                </h6>
                                                                <ul className="small mb-0">
                                                                    <li>Download a fresh template to ensure correct format</li>
                                                                    <li>Check that all required fields are filled</li>
                                                                    <li>Verify department, designation, and location codes exist in your company</li>
                                                                    <li>Ensure dates are in YYYY-MM-DD format</li>
                                                                    <li>Make sure Employee IDs are unique</li>
                                                                </ul>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </Col>
                                    </Row>
                                )}
                            </div>
                        ) : (
                            // Results Display
                            <div>
                                {bulkResults.error ? (
                                    <Alert variant="danger">
                                        <h6 className="alert-heading">
                                            <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                            Upload Failed
                                        </h6>
                                        <p className="mb-0">{bulkResults.error}</p>
                                    </Alert>
                                ) : (
                                    <div>
                                        <Alert variant="success">
                                            <h6 className="alert-heading">
                                                <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                                                Upload Successful!
                                            </h6>
                                            <p className="mb-0">{bulkResults.msg}</p>
                                        </Alert>

                                        {bulkResults.errors && bulkResults.errors.length > 0 && (
                                            <Alert variant="warning" className="mt-3">
                                                <h6 className="alert-heading">
                                                    <IconifyIcon icon="solar:warning-circle-broken" className="me-2" />
                                                    Some Issues Found
                                                </h6>
                                                <div className="mt-2" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                                                    {bulkResults.errors.map((error, index) => (
                                                        <div key={index} className="small text-dark mb-1">
                                                            • {error}
                                                        </div>
                                                    ))}
                                                </div>
                                            </Alert>
                                        )}
                                    </div>
                                )}

                                <div className="text-center mt-3">
                                    <Button
                                        variant="outline-primary"
                                        onClick={() => setBulkResults(null)}
                                        className="me-2"
                                    >
                                        Upload Another File
                                    </Button>
                                    <Button variant="primary" onClick={handleBulkModalClose}>
                                        Close
                                    </Button>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    {!bulkResults && (
                        <Modal.Footer>
                            <Button variant="secondary" onClick={handleBulkModalClose}>
                                Cancel
                            </Button>
                            <Button
                                variant="primary"
                                onClick={handleBulkUpload}
                                disabled={!selectedCompany || !bulkFile || bulkLoading || validatingFile || !isValidFile}
                            >
                                {bulkLoading ? (
                                    <>
                                        <div className="spinner-border spinner-border-sm me-2" />
                                        Processing...
                                    </>
                                ) : validatingFile ? (
                                    <>
                                        <div className="spinner-border spinner-border-sm me-2" />
                                        Validating...
                                    </>
                                ) : (
                                    <>
                                        <IconifyIcon icon="solar:upload-broken" className="me-1" />
                                        Upload {validationResults?.validRows || 0} Employees
                                    </>
                                )}
                            </Button>
                        </Modal.Footer>
                    )}
                </Modal>
                {/* Export Modal */}
                <Modal
                    show={showExportModal}
                    onHide={handleExportModalClose}
                    size="lg"
                    centered
                >
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:export-broken" className="me-2" />
                            Export Employee Data
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div>
                            <Alert variant="info" className="mb-4">
                                <h6 className="alert-heading">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    Export Instructions
                                </h6>
                                <ul className="mb-0 ps-3">
                                    <li>Select a company (required)</li>
                                    <li>Apply optional filters to narrow down data</li>
                                    <li>Preview data before export</li>
                                    <li>Choose your preferred export format</li>
                                </ul>
                            </Alert>

                            {/* Export Configuration */}
                            <Row className="mb-4">
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label className="fw-medium">
                                            Company <span className="text-danger">*</span>
                                        </Form.Label>
                                        <Form.Select
                                            value={exportConfig.company_id}
                                            onChange={(e) => setExportConfig(prev => ({
                                                ...prev,
                                                company_id: e.target.value,
                                                // Reset dependent fields when company changes
                                                department_id: '',
                                                location_id: ''
                                            }))}
                                            disabled={exportLoading}
                                        >
                                            <option value="">Select Company...</option>
                                            {companies.map(company => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label className="fw-medium">Location</Form.Label>
                                        <Form.Select
                                            value={exportConfig.location_id}
                                            onChange={(e) => setExportConfig(prev => ({
                                                ...prev,
                                                location_id: e.target.value
                                            }))}
                                            disabled={!exportConfig.company_id || exportLoading}
                                        >
                                            <option value="">All Locations</option>
                                            {filterOptions.locations
                                                .filter(loc => !exportConfig.company_id || loc.company?.toString() === exportConfig.company_id)
                                                .map(location => (
                                                    <option key={location.id} value={location.id}>
                                                        {location.name} - {location.location_type}
                                                    </option>
                                                ))
                                            }
                                        </Form.Select>
                                    </Form.Group>
                                </Col>

                            </Row>

                            <Row className="mb-4">
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label className="fw-medium">Department</Form.Label>
                                        <Form.Select
                                            value={exportConfig.department_id}
                                            onChange={(e) => setExportConfig(prev => ({
                                                ...prev,
                                                department_id: e.target.value
                                            }))}
                                            disabled={!exportConfig.company_id || exportLoading}
                                        >
                                            <option value="">All Departments</option>
                                            {departments
                                                .filter(dept => {
                                                    // Filter by company first
                                                    const companyMatch = dept.company?.toString() === exportConfig.company_id;

                                                    // If location is selected, also filter by location
                                                    if (exportConfig.location_id) {
                                                        return companyMatch && dept.location?.toString() === exportConfig.location_id;
                                                    }
                                                    return companyMatch;
                                                })
                                                .map(dept => (
                                                    <option key={dept.id} value={dept.id}>
                                                        {dept.name}
                                                    </option>
                                                ))
                                            }
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label className="fw-medium">Status</Form.Label>
                                        <Form.Select
                                            value={exportConfig.status}
                                            onChange={(e) => setExportConfig(prev => ({
                                                ...prev,
                                                status: e.target.value
                                            }))}
                                            disabled={exportLoading}
                                        >
                                            <option value="">All Statuses</option>
                                            {filterOptions.statuses.map(status => (
                                                <option key={status} value={status}>{status}</option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row className="mb-4">
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label className="fw-medium">Hire Date From</Form.Label>
                                        <Form.Control
                                            type="date"
                                            value={exportConfig.hire_date_from}
                                            onChange={(e) => setExportConfig(prev => ({
                                                ...prev,
                                                hire_date_from: e.target.value
                                            }))}
                                            disabled={exportLoading}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label className="fw-medium">Hire Date To</Form.Label>
                                        <Form.Control
                                            type="date"
                                            value={exportConfig.hire_date_to}
                                            onChange={(e) => setExportConfig(prev => ({
                                                ...prev,
                                                hire_date_to: e.target.value
                                            }))}
                                            disabled={exportLoading}
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row className="mb-4">
                                <Col md={8}>
                                    <Form.Group className="mb-3">
                                        <Form.Label className="fw-medium">Search Term</Form.Label>
                                        <Form.Control
                                            type="text"
                                            placeholder="Search by ID, name, email..."
                                            value={exportConfig.search}
                                            onChange={(e) => setExportConfig(prev => ({
                                                ...prev,
                                                search: e.target.value
                                            }))}
                                            disabled={exportLoading}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label className="fw-medium">PDF Layout</Form.Label>
                                        <Form.Select
                                            value={exportConfig.layout}
                                            onChange={(e) => setExportConfig(prev => ({
                                                ...prev,
                                                layout: e.target.value
                                            }))}
                                            disabled={exportLoading}
                                        >
                                            <option value="portrait">Portrait</option>
                                            <option value="landscape">Landscape</option>
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row className="mb-4">
                                <Col md={12}>
                                    <Form.Check
                                        type="checkbox"
                                        label="Include detailed information (personal, contact, education, etc.)"
                                        checked={exportConfig.detailed}
                                        onChange={(e) => setExportConfig(prev => ({
                                            ...prev,
                                            detailed: e.target.checked
                                        }))}
                                        disabled={exportLoading}
                                    />
                                </Col>
                            </Row>

                            {/* Preview Section */}
                            <div className="border rounded p-3 bg-light mb-4">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <h6 className="mb-0">Data Preview</h6>
                                    <Button
                                        variant="outline-primary"
                                        size="sm"
                                        onClick={handleExportPreview}
                                        disabled={!exportConfig.company_id || exportPreviewLoading}
                                    >
                                        {exportPreviewLoading ? (
                                            <>
                                                <div className="spinner-border spinner-border-sm me-2" />
                                                Loading...
                                            </>
                                        ) : (
                                            <>
                                                <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                                Preview Data
                                            </>
                                        )}
                                    </Button>
                                </div>

                                {exportPreview ? (
                                    <div>
                                        <div className="row text-center mb-3">
                                            <div className="col-md-3">
                                                <div className="border rounded p-2">
                                                    <h5 className="mb-1 text-primary">{exportPreview.total_records_found}</h5>
                                                    <small className="text-muted">Total Records</small>
                                                </div>
                                            </div>
                                            <div className="col-md-3">
                                                <div className="border rounded p-2">
                                                    <h5 className="mb-1 text-info">{exportPreview.preview_records}</h5>
                                                    <small className="text-muted">Preview Records</small>
                                                </div>
                                            </div>
                                            <div className="col-md-3">
                                                <div className="border rounded p-2">
                                                    <h5 className="mb-1 text-success">{exportPreview.fields?.length || 0}</h5>
                                                    <small className="text-muted">Fields</small>
                                                </div>
                                            </div>
                                            <div className="col-md-3">
                                                <div className="border rounded p-2">
                                                    <h5 className="mb-1 text-warning">
                                                        {exportConfig.detailed ? 'Detailed' : 'Basic'}
                                                    </h5>
                                                    <small className="text-muted">Export Type</small>
                                                </div>
                                            </div>
                                        </div>

                                        {exportPreview.fields && exportPreview.fields.length > 0 && (
                                            <div>
                                                <small className="text-muted d-block mb-2">
                                                    <strong>Fields to be exported:</strong>
                                                </small>
                                                <div className="bg-white p-2 rounded border" style={{ maxHeight: '100px', overflowY: 'auto' }}>
                                                    <small className="text-muted">
                                                        {exportPreview.fields.join(', ')}
                                                    </small>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="text-center text-muted py-3">
                                        <IconifyIcon icon="solar:document-broken" className="fs-48 mb-2" />
                                        <p className="mb-0">Click &quot;Preview Data&quot; to see export summary</p>
                                    </div>
                                )}
                            </div>

                            {/* Export Format Options */}
                            <div>
                                <h6 className="mb-3">
                                    <IconifyIcon icon="solar:download-broken" className="me-2" />
                                    Choose Export Format
                                </h6>

                                <Row className="g-3">
                                    {/* CSV Export */}
                                    <Col md={4}>
                                        <div className={`border rounded p-3 h-100 ${!exportFormats.csv?.available ? 'bg-light opacity-50' : 'bg-white'}`}>
                                            <div className="text-center">
                                                <IconifyIcon
                                                    icon="solar:document-text-broken"
                                                    className={`fs-48 mb-2 ${exportFormats.csv?.available ? 'text-success' : 'text-muted'}`}
                                                />
                                                <h6 className="mb-2">CSV Format</h6>
                                                <small className="text-muted d-block mb-3">
                                                    {exportFormats.csv?.description || 'Comma-separated values format'}
                                                </small>
                                                <Button
                                                    variant="outline-success"
                                                    size="sm"
                                                    className="w-100"
                                                    onClick={() => handleExportDownload('csv')}
                                                    disabled={!exportConfig.company_id || exportLoading || !exportFormats.csv?.available}
                                                >
                                                    {exportLoading ? (
                                                        <div className="spinner-border spinner-border-sm" />
                                                    ) : (
                                                        <>
                                                            <IconifyIcon icon="solar:download-broken" className="me-1" />
                                                            Export CSV
                                                        </>
                                                    )}
                                                </Button>
                                            </div>
                                        </div>
                                    </Col>

                                    {/* Excel Export */}
                                    <Col md={4}>
                                        <div className={`border rounded p-3 h-100 ${!exportFormats.excel?.available ? 'bg-light opacity-50' : 'bg-white'}`}>
                                            <div className="text-center">
                                                <IconifyIcon
                                                    icon="solar:document-broken"
                                                    className={`fs-48 mb-2 ${exportFormats.excel?.available ? 'text-primary' : 'text-muted'}`}
                                                />
                                                <h6 className="mb-2">Excel Format</h6>
                                                <small className="text-muted d-block mb-3">
                                                    {exportFormats.excel?.description || 'Microsoft Excel format'}
                                                </small>
                                                {!exportFormats.excel?.available && exportFormats.excel?.requirements && (
                                                    <small className="text-danger d-block mb-2">
                                                        Missing: {exportFormats.excel.requirements}
                                                    </small>
                                                )}
                                                <Button
                                                    variant="outline-primary"
                                                    size="sm"
                                                    className="w-100"
                                                    onClick={() => handleExportDownload('excel')}
                                                    disabled={!exportConfig.company_id || exportLoading || !exportFormats.excel?.available}
                                                >
                                                    {exportLoading ? (
                                                        <div className="spinner-border spinner-border-sm" />
                                                    ) : (
                                                        <>
                                                            <IconifyIcon icon="solar:download-broken" className="me-1" />
                                                            Export Excel
                                                        </>
                                                    )}
                                                </Button>
                                            </div>
                                        </div>
                                    </Col>

                                    {/* PDF Export */}
                                    <Col md={4}>
                                        <div className={`border rounded p-3 h-100 ${!exportFormats.pdf?.available ? 'bg-light opacity-50' : 'bg-white'}`}>
                                            <div className="text-center">
                                                <IconifyIcon
                                                    icon="solar:document-medicine-broken"
                                                    className={`fs-48 mb-2 ${exportFormats.pdf?.available ? 'text-danger' : 'text-muted'}`}
                                                />
                                                <h6 className="mb-2">PDF Format</h6>
                                                <small className="text-muted d-block mb-3">
                                                    {exportFormats.pdf?.description || 'Portable Document Format'}
                                                </small>
                                                {!exportFormats.pdf?.available && exportFormats.pdf?.requirements && (
                                                    <small className="text-danger d-block mb-2">
                                                        Missing: {exportFormats.pdf.requirements}
                                                    </small>
                                                )}
                                                <Button
                                                    variant="outline-danger"
                                                    size="sm"
                                                    className="w-100"
                                                    onClick={() => handleExportDownload('pdf')}
                                                    disabled={!exportConfig.company_id || exportLoading || !exportFormats.pdf?.available}
                                                >
                                                    {exportLoading ? (
                                                        <div className="spinner-border spinner-border-sm" />
                                                    ) : (
                                                        <>
                                                            <IconifyIcon icon="solar:download-broken" className="me-1" />
                                                            Export PDF
                                                        </>
                                                    )}
                                                </Button>
                                            </div>
                                        </div>
                                    </Col>
                                </Row>
                            </div>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleExportModalClose}>
                            Close
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Bulk Bank Information Modal */}
                <Modal
                    show={showBulkBankModal}
                    onHide={handleBulkBankModalClose}
                    size="lg"
                    centered
                >
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:card-broken" className="me-2" />
                            Bulk Add Bank Information
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {!bulkBankResults ? (
                            <div>
                                <Alert variant="info" className="mb-4">
                                    <h6 className="alert-heading">
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                        How to bulk add bank information:
                                    </h6>
                                    <ol className="mb-0 ps-3">
                                        <li>Select your company</li>
                                        <li>Download the CSV template</li>
                                        <li>Fill in the bank information for employees</li>
                                        <li>Upload the completed file</li>
                                    </ol>
                                </Alert>

                                {/* Company Selection */}
                                <Row className="mb-3">
                                    <Col md={12}>
                                        <Form.Group>
                                            <Form.Label className="fw-medium">
                                                Select Company <span className="text-danger">*</span>
                                            </Form.Label>
                                            <Form.Select
                                                value={selectedBankCompany}
                                                onChange={handleBankCompanyChange}
                                                disabled={bulkBankLoading}
                                            >
                                                <option value="">Choose a company...</option>
                                                {companies.map(company => (
                                                    <option key={company.id} value={company.id}>
                                                        {company.name}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {/* Template Download */}
                                <Row className="mb-3">
                                    <Col md={12}>
                                        <div className="bg-light p-3 rounded">
                                            <div className="d-flex justify-content-between align-items-center">
                                                <div>
                                                    <h6 className="mb-1">Step 1: Download Template</h6>
                                                    <small className="text-muted">
                                                        Download the CSV template with the required format for bank information
                                                    </small>
                                                </div>
                                                <Button
                                                    variant="outline-primary"
                                                    onClick={handleDownloadBankTemplate}
                                                    disabled={!selectedBankCompany || downloadingBankTemplate}
                                                >
                                                    {downloadingBankTemplate ? (
                                                        <>
                                                            <div className="spinner-border spinner-border-sm me-2" />
                                                            Downloading...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <IconifyIcon icon="solar:download-broken" className="me-1" />
                                                            Download Template
                                                        </>
                                                    )}
                                                </Button>
                                            </div>
                                        </div>
                                    </Col>
                                </Row>

                                {/* File Upload */}
                                <Row className="mb-3">
                                    <Col md={12}>
                                        <Form.Group>
                                            <Form.Label className="fw-medium">
                                                Step 2: Upload Completed File <span className="text-danger">*</span>
                                            </Form.Label>
                                            <Form.Control
                                                key={fileInputKey}
                                                type="file"
                                                accept=".csv,.xlsx,.xls"
                                                onChange={handleBankFileChange}
                                                disabled={!selectedBankCompany || bulkBankLoading}
                                            />
                                            <Form.Text className="text-muted">
                                                {!selectedBankCompany
                                                    ? "Please select a company first to enable file upload"
                                                    : "Supported formats: .csv, .xlsx, .xls (Max size: 5MB)"
                                                }
                                            </Form.Text>

                                            {/* File Selection Status */}
                                            {bulkBankFile && (
                                                <div className="mt-2">
                                                    <small className="text-info">
                                                        <IconifyIcon icon="solar:document-broken" className="me-1" />
                                                        Selected: {bulkBankFile.name} ({(bulkBankFile.size / 1024 / 1024).toFixed(2)} MB)
                                                    </small>
                                                </div>
                                            )}
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Alert variant="warning" className="mb-0">
                                    <h6 className="alert-heading">
                                        <IconifyIcon icon="solar:warning-circle-broken" className="me-2" />
                                        CSV Format Requirements:
                                    </h6>
                                    <ul className="mb-0 small">
                                        <li><strong>employee_id:</strong> Must match existing employee IDs from selected company</li>
                                        <li><strong>bank_name:</strong> Name of the bank</li>
                                        <li><strong>branch_name:</strong> Branch name</li>
                                        <li><strong>bank_address:</strong> Bank address</li>
                                        <li><strong>account_holder_name:</strong> Account holder name</li>
                                        <li><strong>account_number:</strong> Bank account number</li>
                                        <li><strong>account_type:</strong> Account type (Savings, Salary, Current, etc.)</li>
                                    </ul>
                                </Alert>
                            </div>
                        ) : (
                            // Results Display
                            <div>
                                {bulkBankResults.error ? (
                                    <div>
                                        <Alert variant="danger">
                                            <h6 className="alert-heading">
                                                <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                                Upload Failed
                                            </h6>
                                            <div style={{ whiteSpace: 'pre-line' }}>
                                                {bulkBankResults.error}
                                            </div>
                                        </Alert>

                                        {/* Troubleshooting tips */}
                                        <Alert variant="info" className="mt-3">
                                            <h6 className="alert-heading">
                                                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                                Troubleshooting Tips:
                                            </h6>
                                            <ul className="mb-0 small">
                                                <li>Make sure the file is not open in Excel or another application</li>
                                                <li>Try selecting the file again from your computer</li>
                                                <li>Ensure your internet connection is stable</li>
                                                <li>Check that the CSV format matches the template exactly</li>
                                                <li>Verify employee IDs exist in the selected company</li>
                                            </ul>
                                        </Alert>
                                    </div>
                                ) : (
                                    <div>
                                        <Alert variant="success">
                                            <h6 className="alert-heading">
                                                <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                                                Upload Successful!
                                            </h6>
                                            <div className="row text-center mb-3">
                                                <div className="col-md-4">
                                                    <div className="border rounded p-2">
                                                        <h5 className="mb-1 text-primary">{bulkBankResults.total_rows}</h5>
                                                        <small className="text-muted">Total Rows</small>
                                                    </div>
                                                </div>
                                                <div className="col-md-4">
                                                    <div className="border rounded p-2">
                                                        <h5 className="mb-1 text-success">{bulkBankResults.successful}</h5>
                                                        <small className="text-muted">Successfully Processed</small>
                                                    </div>
                                                </div>
                                                <div className="col-md-4">
                                                    <div className="border rounded p-2">
                                                        <h5 className="mb-1 text-danger">{bulkBankResults.failed}</h5>
                                                        <small className="text-muted">Failed</small>
                                                    </div>
                                                </div>
                                            </div>
                                        </Alert>

                                        {bulkBankResults.errors && bulkBankResults.errors.length > 0 && (
                                            <Alert variant="warning" className="mt-3">
                                                <h6 className="alert-heading">
                                                    <IconifyIcon icon="solar:warning-circle-broken" className="me-2" />
                                                    Processing Errors ({bulkBankResults.errors.length})
                                                </h6>
                                                <div className="mt-2" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                                                    {bulkBankResults.errors.map((error, index) => (
                                                        <div key={index} className="small text-dark mb-1">
                                                            • {error}
                                                        </div>
                                                    ))}
                                                </div>
                                            </Alert>
                                        )}
                                    </div>
                                )}

                                <div className="text-center mt-3">
                                    {bulkBankResults.error ? (
                                        <>
                                            <Button
                                                variant="warning"
                                                onClick={() => {
                                                    setBulkBankResults(null);
                                                    setBulkBankFile(null);
                                                    setFileInputKey(prev => prev + 1);
                                                }}
                                                className="me-2"
                                            >
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Try Again
                                            </Button>
                                            <Button variant="secondary" onClick={handleBulkBankModalClose}>
                                                Close
                                            </Button>
                                        </>
                                    ) : (
                                        <>
                                            <Button
                                                variant="outline-primary"
                                                onClick={() => {
                                                    setBulkBankResults(null);
                                                    setBulkBankFile(null);
                                                    setFileInputKey(prev => prev + 1);
                                                }}
                                                className="me-2"
                                            >
                                                Upload Another File
                                            </Button>
                                            <Button variant="primary" onClick={handleBulkBankModalClose}>
                                                Close
                                            </Button>
                                        </>
                                    )}
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    {!bulkBankResults && (
                        <Modal.Footer>
                            <Button variant="secondary" onClick={handleBulkBankModalClose}>
                                Cancel
                            </Button>
                            <Button
                                variant="primary"
                                onClick={handleBulkBankUpload}
                                disabled={!selectedBankCompany || !bulkBankFile || bulkBankLoading}
                            >
                                {bulkBankLoading ? (
                                    <>
                                        <div className="spinner-border spinner-border-sm me-2" />
                                        Processing...
                                    </>
                                ) : (
                                    <>
                                        <IconifyIcon icon="solar:upload-broken" className="me-1" />
                                        Upload Bank Information
                                    </>
                                )}
                            </Button>
                        </Modal.Footer>
                    )}
                </Modal>

                {/* Payroll Export Modal */}
                <Modal
                    show={showPayrollExportModal}
                    onHide={handlePayrollExportModalClose}
                    centered
                    size="lg"
                >
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-broken" className="me-2" />
                            Export Payroll Statement
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedEmployeeForPayroll && (
                            <>
                                <Alert variant="info" className="mb-4">
                                    <h6 className="alert-heading">
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                        Employee Information
                                    </h6>
                                    <div className="row">
                                        <div className="col-md-6">
                                            <strong>Name:</strong> {selectedEmployeeForPayroll.employee_full_name}
                                        </div>
                                        <div className="col-md-6">
                                            <strong>Employee ID:</strong> {selectedEmployeeForPayroll.employee_id}
                                        </div>
                                        <div className="col-md-6">
                                            <strong>Company:</strong> {selectedEmployeeForPayroll.employee_company_name || 'N/A'}
                                        </div>
                                        <div className="col-md-6">
                                            <strong>Department:</strong> {selectedEmployeeForPayroll.employee_department_name || 'N/A'}
                                        </div>
                                    </div>
                                </Alert>

                                {/* Error Display */}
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
                                                    const newMonth = e.target.value;
                                                    setPayrollExportConfig(prev => ({
                                                        ...prev,
                                                        month: newMonth
                                                    }));
                                                    setPayrollExportError('');
                                                    // Fetch payroll runs when month changes
                                                    fetchPayrollRuns(newMonth, payrollExportConfig.year);
                                                }}
                                                disabled={payrollExportLoading || payrollRunsLoading}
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
                                                    const newYear = e.target.value;
                                                    setPayrollExportConfig(prev => ({
                                                        ...prev,
                                                        year: newYear
                                                    }));
                                                    setPayrollExportError('');
                                                    // Fetch payroll runs when year changes
                                                    fetchPayrollRuns(payrollExportConfig.month, newYear);
                                                }}
                                                disabled={payrollExportLoading || payrollRunsLoading}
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

                                {/* Payroll Runs Section */}
                                {payrollExportConfig.month && payrollExportConfig.year && (
                                    <div className="mt-4">
                                        <h6 className="mb-3">
                                            <IconifyIcon icon="solar:checklist-minimalistic-broken" className="me-2" />
                                            Select Payroll Run <span className="text-danger">*</span>
                                        </h6>

                                        {payrollRunsLoading ? (
                                            <div className="text-center py-4">
                                                <Spinner animation="border" variant="primary" size="sm" className="me-2" />
                                                <span className="text-muted">Loading approved payroll runs...</span>
                                            </div>
                                        ) : payrollRunsError ? (
                                            <Alert variant="warning" className="mb-0">
                                                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                                {payrollRunsError}
                                            </Alert>
                                        ) : availablePayrollRuns.length === 0 ? (
                                            <Alert variant="info" className="mb-0">
                                                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                                No approved payroll runs found for the selected period
                                            </Alert>
                                        ) : (
                                            <div className="border rounded p-3" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                                {availablePayrollRuns.map((run) => (
                                                    <div
                                                        key={run.id}
                                                        className={`border rounded p-3 mb-2 cursor-pointer ${selectedPayrollRun?.id === run.id ? 'border-primary bg-primary bg-opacity-10' : ''
                                                            }`}
                                                        style={{ cursor: 'pointer' }}
                                                        onClick={() => {
                                                            setSelectedPayrollRun(run);
                                                            setPayrollExportError('');
                                                        }}
                                                    >
                                                        <div className="d-flex justify-content-between align-items-start">
                                                            <div className="flex-grow-1">
                                                                <div className="d-flex align-items-center mb-2">
                                                                    <Form.Check
                                                                        type="radio"
                                                                        checked={selectedPayrollRun?.id === run.id}
                                                                        onChange={() => { }}
                                                                        className="me-2"
                                                                    />
                                                                    <h6 className="mb-0">{run.pay_period_name || 'N/A'}</h6>
                                                                </div>
                                                            </div>
                                                            <div className="text-end">
                                                                <Badge bg="success" className="mb-1">
                                                                    {run.status || 'APPROVED'}
                                                                </Badge>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handlePayrollExportModalClose}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handlePayrollExportDownload}
                            disabled={
                                !payrollExportConfig.month ||
                                !payrollExportConfig.year ||
                                !selectedPayrollRun ||
                                payrollExportLoading ||
                                payrollRunsLoading
                            }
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

                {/* Bulk Personal Information Modal */}
                <Modal
                    show={showBulkPersonalModal}
                    onHide={handleBulkPersonalModalClose}
                    size="lg"
                    centered
                >
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:user-id-broken" className="me-2" />
                            Bulk Add Personal Information
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {!bulkPersonalResults ? (
                            <div>
                                <Alert variant="info" className="mb-4">
                                    <h6 className="alert-heading">
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                        How to bulk add personal information:
                                    </h6>
                                    <ol className="mb-0 ps-3">
                                        <li>Select your company</li>
                                        <li>Download the CSV template</li>
                                        <li>Fill in the personal information for employees</li>
                                        <li>Upload the completed file</li>
                                    </ol>
                                </Alert>

                                {/* Company Selection */}
                                <Row className="mb-3">
                                    <Col md={12}>
                                        <Form.Group>
                                            <Form.Label className="fw-medium">
                                                Select Company <span className="text-danger">*</span>
                                            </Form.Label>
                                            <Form.Select
                                                value={selectedPersonalCompany}
                                                onChange={handlePersonalCompanyChange}
                                                disabled={bulkPersonalLoading}
                                            >
                                                <option value="">Choose a company...</option>
                                                {companies.map(company => (
                                                    <option key={company.id} value={company.id}>
                                                        {company.name}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {/* Template Download */}
                                <Row className="mb-3">
                                    <Col md={12}>
                                        <div className="bg-light p-3 rounded">
                                            <div className="d-flex justify-content-between align-items-center">
                                                <div>
                                                    <h6 className="mb-1">Step 1: Download Template</h6>
                                                    <small className="text-muted">
                                                        Download the CSV template with the required format for personal information
                                                    </small>
                                                </div>
                                                <Button
                                                    variant="outline-primary"
                                                    onClick={handleDownloadPersonalTemplate}
                                                    disabled={!selectedPersonalCompany || downloadingPersonalTemplate}
                                                >
                                                    {downloadingPersonalTemplate ? (
                                                        <>
                                                            <div className="spinner-border spinner-border-sm me-2" />
                                                            Downloading...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <IconifyIcon icon="solar:download-broken" className="me-1" />
                                                            Download Template
                                                        </>
                                                    )}
                                                </Button>
                                            </div>
                                        </div>
                                    </Col>
                                </Row>

                                {/* File Upload */}
                                <Row className="mb-3">
                                    <Col md={12}>
                                        <Form.Group>
                                            <Form.Label className="fw-medium">
                                                Step 2: Upload Completed File <span className="text-danger">*</span>
                                            </Form.Label>
                                            <Form.Control
                                                key={personalFileInputKey}
                                                type="file"
                                                accept=".csv,.xlsx,.xls"
                                                onChange={handlePersonalFileChange}
                                                disabled={!selectedPersonalCompany || bulkPersonalLoading}
                                            />
                                            <Form.Text className="text-muted">
                                                {!selectedPersonalCompany
                                                    ? "Please select a company first to enable file upload"
                                                    : "Supported formats: .csv, .xlsx, .xls (Max size: 5MB)"
                                                }
                                            </Form.Text>

                                            {bulkPersonalFile && (
                                                <div className="mt-2">
                                                    <small className="text-info">
                                                        <IconifyIcon icon="solar:document-broken" className="me-1" />
                                                        Selected: {bulkPersonalFile.name} ({(bulkPersonalFile.size / 1024 / 1024).toFixed(2)} MB)
                                                    </small>
                                                </div>
                                            )}
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Alert variant="warning" className="mb-0">
                                    <h6 className="alert-heading">
                                        <IconifyIcon icon="solar:warning-circle-broken" className="me-2" />
                                        CSV Format Requirements:
                                    </h6>
                                    <ul className="mb-0 small">
                                        <li><strong>employee_id:</strong> Must match existing employee IDs from selected company</li>
                                        <li><strong>employee_gender:</strong> male, female, other, prefer_not_to_say</li>
                                        <li><strong>employee_fathers_name:</strong> Required</li>
                                        <li><strong>employee_mothers_name:</strong> Required</li>
                                        <li><strong>employee_marital_status:</strong> Single, Married, Divorced, Widowed, Widower</li>
                                        <li><strong>employee_spouse_name:</strong> Required for married employees</li>
                                        <li><strong>employee_blood_group:</strong> A+, A-, B+, B-, AB+, AB-, O+, O-</li>
                                        <li><strong>employee_date_of_birth:</strong> YYYY-MM-DD format</li>
                                    </ul>
                                </Alert>
                            </div>
                        ) : (
                            // Results Display
                            <div>
                                {bulkPersonalResults.error ? (
                                    <div>
                                        <Alert variant="danger">
                                            <h6 className="alert-heading">
                                                <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                                Upload Failed
                                            </h6>
                                            <div style={{ whiteSpace: 'pre-line' }}>
                                                {bulkPersonalResults.error}
                                            </div>
                                        </Alert>
                                    </div>
                                ) : (
                                    <div>
                                        <Alert variant="success">
                                            <h6 className="alert-heading">
                                                <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                                                Upload Successful!
                                            </h6>
                                            <div className="row text-center mb-3">
                                                <div className="col-md-4">
                                                    <div className="border rounded p-2">
                                                        <h5 className="mb-1 text-primary">{bulkPersonalResults.total_rows}</h5>
                                                        <small className="text-muted">Total Rows</small>
                                                    </div>
                                                </div>
                                                <div className="col-md-4">
                                                    <div className="border rounded p-2">
                                                        <h5 className="mb-1 text-success">{bulkPersonalResults.successful}</h5>
                                                        <small className="text-muted">Successfully Processed</small>
                                                    </div>
                                                </div>
                                                <div className="col-md-4">
                                                    <div className="border rounded p-2">
                                                        <h5 className="mb-1 text-danger">{bulkPersonalResults.failed}</h5>
                                                        <small className="text-muted">Failed</small>
                                                    </div>
                                                </div>
                                            </div>
                                        </Alert>

                                        {bulkPersonalResults.errors && bulkPersonalResults.errors.length > 0 && (
                                            <Alert variant="warning" className="mt-3">
                                                <h6 className="alert-heading">
                                                    <IconifyIcon icon="solar:warning-circle-broken" className="me-2" />
                                                    Processing Errors ({bulkPersonalResults.errors.length})
                                                </h6>
                                                <div className="mt-2" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                                                    {bulkPersonalResults.errors.map((error, index) => (
                                                        <div key={index} className="small text-dark mb-1">
                                                            • {error}
                                                        </div>
                                                    ))}
                                                </div>
                                            </Alert>
                                        )}
                                    </div>
                                )}

                                <div className="text-center mt-3">
                                    {bulkPersonalResults.error ? (
                                        <>
                                            <Button
                                                variant="warning"
                                                onClick={() => {
                                                    setBulkPersonalResults(null);
                                                    setBulkPersonalFile(null);
                                                    setPersonalFileInputKey(prev => prev + 1);
                                                }}
                                                className="me-2"
                                            >
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Try Again
                                            </Button>
                                            <Button variant="secondary" onClick={handleBulkPersonalModalClose}>
                                                Close
                                            </Button>
                                        </>
                                    ) : (
                                        <>
                                            <Button
                                                variant="outline-primary"
                                                onClick={() => {
                                                    setBulkPersonalResults(null);
                                                    setBulkPersonalFile(null);
                                                    setPersonalFileInputKey(prev => prev + 1);
                                                }}
                                                className="me-2"
                                            >
                                                Upload Another File
                                            </Button>
                                            <Button variant="primary" onClick={handleBulkPersonalModalClose}>
                                                Close
                                            </Button>
                                        </>
                                    )}
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    {!bulkPersonalResults && (
                        <Modal.Footer>
                            <Button variant="secondary" onClick={handleBulkPersonalModalClose}>
                                Cancel
                            </Button>
                            <Button
                                variant="primary"
                                onClick={handleBulkPersonalUpload}
                                disabled={!selectedPersonalCompany || !bulkPersonalFile || bulkPersonalLoading}
                            >
                                {bulkPersonalLoading ? (
                                    <>
                                        <div className="spinner-border spinner-border-sm me-2" />
                                        Processing...
                                    </>
                                ) : (
                                    <>
                                        <IconifyIcon icon="solar:upload-broken" className="me-1" />
                                        Upload Personal Information
                                    </>
                                )}
                            </Button>
                        </Modal.Footer>
                    )}
                </Modal>

                {/* Bulk Contact Information Modal */}
                <Modal
                    show={showBulkContactModal}
                    onHide={handleBulkContactModalClose}
                    size="lg"
                    centered
                >
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:phone-broken" className="me-2" />
                            Bulk Add Contact Information
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {!bulkContactResults ? (
                            <div>
                                <Alert variant="info" className="mb-4">
                                    <h6 className="alert-heading">
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                        How to bulk add contact information:
                                    </h6>
                                    <ol className="mb-0 ps-3">
                                        <li>Select your company</li>
                                        <li>Download the CSV template</li>
                                        <li>Fill in the contact information for employees</li>
                                        <li>Upload the completed file</li>
                                    </ol>
                                </Alert>

                                {/* Company Selection */}
                                <Row className="mb-3">
                                    <Col md={12}>
                                        <Form.Group>
                                            <Form.Label className="fw-medium">
                                                Select Company <span className="text-danger">*</span>
                                            </Form.Label>
                                            <Form.Select
                                                value={selectedContactCompany}
                                                onChange={handleContactCompanyChange}
                                                disabled={bulkContactLoading}
                                            >
                                                <option value="">Choose a company...</option>
                                                {companies.map(company => (
                                                    <option key={company.id} value={company.id}>
                                                        {company.name}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {/* Template Download */}
                                <Row className="mb-3">
                                    <Col md={12}>
                                        <div className="bg-light p-3 rounded">
                                            <div className="d-flex justify-content-between align-items-center">
                                                <div>
                                                    <h6 className="mb-1">Step 1: Download Template</h6>
                                                    <small className="text-muted">
                                                        Download the CSV template with the required format for contact information
                                                    </small>
                                                </div>
                                                <Button
                                                    variant="outline-primary"
                                                    onClick={handleDownloadContactTemplate}
                                                    disabled={!selectedContactCompany || downloadingContactTemplate}
                                                >
                                                    {downloadingContactTemplate ? (
                                                        <>
                                                            <div className="spinner-border spinner-border-sm me-2" />
                                                            Downloading...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <IconifyIcon icon="solar:download-broken" className="me-1" />
                                                            Download Template
                                                        </>
                                                    )}
                                                </Button>
                                            </div>
                                        </div>
                                    </Col>
                                </Row>

                                {/* File Upload */}
                                <Row className="mb-3">
                                    <Col md={12}>
                                        <Form.Group>
                                            <Form.Label className="fw-medium">
                                                Step 2: Upload Completed File <span className="text-danger">*</span>
                                            </Form.Label>
                                            <Form.Control
                                                key={contactFileInputKey}
                                                type="file"
                                                accept=".csv,.xlsx,.xls"
                                                onChange={handleContactFileChange}
                                                disabled={!selectedContactCompany || bulkContactLoading}
                                            />
                                            <Form.Text className="text-muted">
                                                {!selectedContactCompany
                                                    ? "Please select a company first to enable file upload"
                                                    : "Supported formats: .csv, .xlsx, .xls (Max size: 5MB)"
                                                }
                                            </Form.Text>

                                            {bulkContactFile && (
                                                <div className="mt-2">
                                                    <small className="text-info">
                                                        <IconifyIcon icon="solar:document-broken" className="me-1" />
                                                        Selected: {bulkContactFile.name} ({(bulkContactFile.size / 1024 / 1024).toFixed(2)} MB)
                                                    </small>
                                                </div>
                                            )}
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Alert variant="warning" className="mb-0">
                                    <h6 className="alert-heading">
                                        <IconifyIcon icon="solar:warning-circle-broken" className="me-2" />
                                        CSV Format Requirements:
                                    </h6>
                                    <ul className="mb-0 small">
                                        <li><strong>employee_id:</strong> Must match existing employee IDs from selected company</li>
                                        <li><strong>employee_personal_contact_no:</strong> Required - Personal phone number</li>
                                        <li><strong>employee_alternative_contact_no:</strong> Optional - Alternative phone number</li>
                                        <li><strong>employee_office_contact_no:</strong> Optional - Office phone number</li>
                                        <li><strong>employee_personal_email:</strong> Required - Valid email format</li>
                                        <li><strong>employee_office_email:</strong> Optional - Valid email format</li>
                                        <li><strong>employee_present_address:</strong> Required - Current address</li>
                                        <li><strong>employee_permanent_address:</strong> Required - Permanent address</li>
                                    </ul>
                                </Alert>
                            </div>
                        ) : (
                            // Results Display
                            <div>
                                {bulkContactResults.error ? (
                                    <div>
                                        <Alert variant="danger">
                                            <h6 className="alert-heading">
                                                <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                                Upload Failed
                                            </h6>
                                            <div style={{ whiteSpace: 'pre-line' }}>
                                                {bulkContactResults.error}
                                            </div>
                                        </Alert>
                                    </div>
                                ) : (
                                    <div>
                                        <Alert variant="success">
                                            <h6 className="alert-heading">
                                                <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                                                Upload Successful!
                                            </h6>
                                            <div className="row text-center mb-3">
                                                <div className="col-md-4">
                                                    <div className="border rounded p-2">
                                                        <h5 className="mb-1 text-primary">{bulkContactResults.total_rows}</h5>
                                                        <small className="text-muted">Total Rows</small>
                                                    </div>
                                                </div>
                                                <div className="col-md-4">
                                                    <div className="border rounded p-2">
                                                        <h5 className="mb-1 text-success">{bulkContactResults.successful}</h5>
                                                        <small className="text-muted">Successfully Processed</small>
                                                    </div>
                                                </div>
                                                <div className="col-md-4">
                                                    <div className="border rounded p-2">
                                                        <h5 className="mb-1 text-danger">{bulkContactResults.failed}</h5>
                                                        <small className="text-muted">Failed</small>
                                                    </div>
                                                </div>
                                            </div>
                                        </Alert>

                                        {bulkContactResults.errors && bulkContactResults.errors.length > 0 && (
                                            <Alert variant="warning" className="mt-3">
                                                <h6 className="alert-heading">
                                                    <IconifyIcon icon="solar:warning-circle-broken" className="me-2" />
                                                    Processing Errors ({bulkContactResults.errors.length})
                                                </h6>
                                                <div className="mt-2" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                                                    {bulkContactResults.errors.map((error, index) => (
                                                        <div key={index} className="small text-dark mb-1">
                                                            • {error}
                                                        </div>
                                                    ))}
                                                </div>
                                            </Alert>
                                        )}
                                    </div>
                                )}

                                <div className="text-center mt-3">
                                    {bulkContactResults.error ? (
                                        <>
                                            <Button
                                                variant="warning"
                                                onClick={() => {
                                                    setBulkContactResults(null);
                                                    setBulkContactFile(null);
                                                    setContactFileInputKey(prev => prev + 1);
                                                }}
                                                className="me-2"
                                            >
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Try Again
                                            </Button>
                                            <Button variant="secondary" onClick={handleBulkContactModalClose}>
                                                Close
                                            </Button>
                                        </>
                                    ) : (
                                        <>
                                            <Button
                                                variant="outline-primary"
                                                onClick={() => {
                                                    setBulkContactResults(null);
                                                    setBulkContactFile(null);
                                                    setContactFileInputKey(prev => prev + 1);
                                                }}
                                                className="me-2"
                                            >
                                                Upload Another File
                                            </Button>
                                            <Button variant="primary" onClick={handleBulkContactModalClose}>
                                                Close
                                            </Button>
                                        </>
                                    )}
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    {!bulkContactResults && (
                        <Modal.Footer>
                            <Button variant="secondary" onClick={handleBulkContactModalClose}>
                                Cancel
                            </Button>
                            <Button
                                variant="primary"
                                onClick={handleBulkContactUpload}
                                disabled={!selectedContactCompany || !bulkContactFile || bulkContactLoading}
                            >
                                {bulkContactLoading ? (
                                    <>
                                        <div className="spinner-border spinner-border-sm me-2" />
                                        Processing...
                                    </>
                                ) : (
                                    <>
                                        <IconifyIcon icon="solar:upload-broken" className="me-1" />
                                        Upload Contact Information
                                    </>
                                )}
                            </Button>
                        </Modal.Footer>
                    )}
                </Modal>

                {/* Newcomer & Termination Analytics Modal */}
                <Modal
                    show={showNewcomerModal}
                    onHide={handleNewcomerModalClose}
                    size="lg"
                    centered
                >
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:chart-broken" className="me-2" />
                            Employee Newcomer & Termination Analytics
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div>
                            <Alert variant="info" className="mb-4">
                                <h6 className="alert-heading">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    Analytics Overview
                                </h6>
                                <p className="mb-0">
                                    View newcomers and separations (resignations/terminations) for a selected date range.
                                    Configure filters to narrow down the data as needed.
                                </p>
                            </Alert>

                            {/* Error Display */}
                            {newcomerError && (
                                <Alert variant="danger" className="mb-3">
                                    <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                    {newcomerError}
                                </Alert>
                            )}

                            {/* Date Range Selection */}
                            <Row className="mb-3">
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label className="fw-medium">
                                            Start Date <span className="text-danger">*</span>
                                        </Form.Label>
                                        <Form.Control
                                            type="date"
                                            value={newcomerFilters.start_date}
                                            onChange={(e) => handleNewcomerFiltersChange('start_date', e.target.value)}
                                            disabled={newcomerLoading}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label className="fw-medium">
                                            End Date <span className="text-danger">*</span>
                                        </Form.Label>
                                        <Form.Control
                                            type="date"
                                            value={newcomerFilters.end_date}
                                            onChange={(e) => handleNewcomerFiltersChange('end_date', e.target.value)}
                                            disabled={newcomerLoading}
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>

                            {/* Company and Location Filters */}
                            <Row className="mb-3">
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label className="fw-medium">Company</Form.Label>
                                        <Form.Select
                                            value={newcomerFilters.company_id}
                                            onChange={(e) => handleNewcomerFiltersChange('company_id', e.target.value)}
                                            disabled={newcomerLoading}
                                        >
                                            <option value="">All Companies</option>
                                            {companies.map(company => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label className="fw-medium">Location</Form.Label>
                                        <Form.Select
                                            value={newcomerFilters.location_id}
                                            onChange={(e) => handleNewcomerFiltersChange('location_id', e.target.value)}
                                            disabled={!newcomerFilters.company_id || newcomerLoading}
                                        >
                                            <option value="">All Locations</option>
                                            {locations
                                                .filter(loc => !newcomerFilters.company_id || loc.company?.toString() === newcomerFilters.company_id)
                                                .map(location => (
                                                    <option key={location.id} value={location.id}>
                                                        {location.name} - {location.location_type}
                                                    </option>
                                                ))
                                            }
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                            </Row>

                            {/* Status Filters */}
                            <Row className="mb-3">
                                <Col md={12}>
                                    <Form.Group>
                                        <Form.Label className="fw-medium">Employee Status Filters</Form.Label>
                                        <div className="d-flex flex-wrap gap-3 mt-2">
                                            {filterOptions.statuses.map(status => (
                                                <Form.Check
                                                    key={status}
                                                    type="checkbox"
                                                    label={status}
                                                    checked={newcomerFilters.status_filter.includes(status)}
                                                    onChange={(e) => handleStatusFilterChange(status, e.target.checked)}
                                                    disabled={newcomerLoading}
                                                />
                                            ))}
                                        </div>
                                        <Form.Text className="text-muted">
                                            Leave empty to include all statuses
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            {/* Include/Exclude Options */}
                            <Row className="mb-4">
                                <Col md={6}>
                                    <Form.Check
                                        type="checkbox"
                                        label="Include Newcomers"
                                        checked={newcomerFilters.include_newcomers}
                                        onChange={(e) => handleNewcomerFiltersChange('include_newcomers', e.target.checked)}
                                        disabled={newcomerLoading}
                                    />
                                </Col>
                                <Col md={6}>
                                    <Form.Check
                                        type="checkbox"
                                        label="Include Separations (Resignations/Terminations)"
                                        checked={newcomerFilters.include_separations}
                                        onChange={(e) => handleNewcomerFiltersChange('include_separations', e.target.checked)}
                                        disabled={newcomerLoading}
                                    />
                                </Col>
                            </Row>

                            {/* Generate Report Button */}
                            <div className="text-center mb-4">
                                <Button
                                    variant="primary"
                                    onClick={fetchNewcomerData}
                                    disabled={!newcomerFilters.start_date || !newcomerFilters.end_date || newcomerLoading}
                                >
                                    {newcomerLoading ? (
                                        <>
                                            <div className="spinner-border spinner-border-sm me-2" />
                                            Generating Report...
                                        </>
                                    ) : (
                                        <>
                                            <IconifyIcon icon="solar:chart-broken" className="me-1" />
                                            Generate Report
                                        </>
                                    )}
                                </Button>
                            </div>

                            {/* Results Display */}
                            {newcomerData && (
                                <div>
                                    <hr className="my-4" />
                                    <h6 className="mb-3">
                                        <IconifyIcon icon="solar:chart-square-broken" className="me-2" />
                                        Analytics Results
                                    </h6>

                                    {/* Summary Cards */}
                                    <Row className="mb-4">
                                        <Col md={3}>
                                            <div className="border rounded p-3 text-center bg-light">
                                                <h4 className="mb-1 text-primary">{newcomerData.summary.total_employees}</h4>
                                                <small className="text-muted">Total Employees</small>
                                            </div>
                                        </Col>
                                        <Col md={3}>
                                            <div className="border rounded p-3 text-center bg-light">
                                                <h4 className="mb-1 text-success">{newcomerData.summary.total_newcomers}</h4>
                                                <small className="text-muted">Newcomers</small>
                                            </div>
                                        </Col>
                                        <Col md={3}>
                                            <div className="border rounded p-3 text-center bg-light">
                                                <h4 className="mb-1 text-warning">{newcomerData.summary.total_separations}</h4>
                                                <small className="text-muted">Separations</small>
                                            </div>
                                        </Col>
                                        <Col md={3}>
                                            <div className="border rounded p-3 text-center bg-light">
                                                <h4 className="mb-1 text-info">
                                                    {newcomerData.summary.total_newcomers - newcomerData.summary.total_separations}
                                                </h4>
                                                <small className="text-muted">Net Change</small>
                                            </div>
                                        </Col>
                                    </Row>

                                    {/* Status Breakdown */}
                                    {/* {Object.keys(newcomerData.summary.status_breakdown).length > 0 && (
                                        <div className="mb-4">
                                            <h6 className="mb-3">Status Breakdown</h6>
                                            <div className="row">
                                                {Object.entries(newcomerData.summary.status_breakdown).map(([status, count]) => (
                                                    <div key={status} className="col-md-4 mb-2">
                                                        <div className="border rounded p-2 d-flex justify-content-between">
                                                            <span className="fw-medium">{status.charAt(0).toUpperCase() + status.slice(1)}</span>
                                                            <span className="badge bg-secondary">{count}</span>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )} */}

                                    {/* Detailed Lists */}
                                    <Row>
                                        {/* Determine layout based on what data is available */}
                                        {(() => {
                                            const showNewcomers = newcomerData.newcomers.count > 0;
                                            const showSeparations = newcomerData.separations.count > 0;
                                            const colClass = (showNewcomers && showSeparations) ? "md-6" : "md-12";

                                            return (
                                                <>
                                                    {showNewcomers && (
                                                        <Col md={colClass === "md-6" ? 6 : 12}>
                                                            <h6 className="mb-3">
                                                                <IconifyIcon icon="solar:user-plus-broken" className="me-2" />
                                                                Newcomers ({newcomerData.newcomers.count})
                                                            </h6>

                                                            {/* Search Field for Newcomers */}
                                                            <div className="mb-3">
                                                                <InputGroup size="sm">
                                                                    <InputGroup.Text>
                                                                        <IconifyIcon icon="solar:magnifer-broken" />
                                                                    </InputGroup.Text>
                                                                    <Form.Control
                                                                        type="text"
                                                                        placeholder="Search newcomers..."
                                                                        value={newcomerSearch}
                                                                        onChange={(e) => setNewcomerSearch(e.target.value)}
                                                                    />
                                                                </InputGroup>
                                                            </div>

                                                            <div className="border rounded" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                                                {filteredNewcomers.length > 0 ? (
                                                                    filteredNewcomers.map((emp, index) => (
                                                                        <div key={index} className="p-2 border-bottom">
                                                                            <div className="fw-medium">{emp.name}</div>
                                                                            <small className="text-muted">
                                                                                ID: {emp.employee_id} | {emp.department || 'N/A'} | {emp.designation || 'N/A'}
                                                                            </small>
                                                                            {emp.company && (
                                                                                <>
                                                                                    <br />
                                                                                    <small className="text-muted">Company: {emp.company}</small>
                                                                                </>
                                                                            )}
                                                                            {emp.location && (
                                                                                <>
                                                                                    <br />
                                                                                    <small className="text-muted">Location: {emp.location}</small>
                                                                                </>
                                                                            )}
                                                                            <br />
                                                                            <small className="text-success">
                                                                                Joined: {emp.joining_date || 'N/A'} | Status: {emp.employment_status}
                                                                            </small>
                                                                        </div>
                                                                    ))
                                                                ) : (
                                                                    <div className="p-3 text-center text-muted">
                                                                        {newcomerSearch.trim() ? 'No newcomers match your search' : 'No newcomers found'}
                                                                    </div>
                                                                )}
                                                            </div>

                                                            {/* Show filtered count */}
                                                            {newcomerSearch.trim() && (
                                                                <small className="text-muted mt-2 d-block">
                                                                    Showing {filteredNewcomers.length} of {newcomerData.newcomers.count} newcomers
                                                                </small>
                                                            )}
                                                        </Col>
                                                    )}

                                                    {showSeparations && (
                                                        <Col md={colClass === "md-6" ? 6 : 12}>
                                                            <h6 className="mb-3">
                                                                <IconifyIcon icon="solar:user-minus-broken" className="me-2" />
                                                                Separations ({newcomerData.separations.count})
                                                            </h6>

                                                            {/* Search Field for Separations */}
                                                            <div className="mb-3">
                                                                <InputGroup size="sm">
                                                                    <InputGroup.Text>
                                                                        <IconifyIcon icon="solar:magnifer-broken" />
                                                                    </InputGroup.Text>
                                                                    <Form.Control
                                                                        type="text"
                                                                        placeholder="Search separations..."
                                                                        value={separationSearch}
                                                                        onChange={(e) => setSeparationSearch(e.target.value)}
                                                                    />
                                                                </InputGroup>
                                                            </div>

                                                            <div className="border rounded" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                                                {filteredSeparations.length > 0 ? (
                                                                    filteredSeparations.map((emp, index) => (
                                                                        <div key={index} className="p-2 border-bottom">
                                                                            <div className="fw-medium">{emp.name}</div>
                                                                            <small className="text-muted">
                                                                                ID: {emp.employee_id} | {emp.department || 'N/A'} | {emp.designation || 'N/A'}
                                                                            </small>
                                                                            {emp.company && (
                                                                                <>
                                                                                    <br />
                                                                                    <small className="text-muted">Company: {emp.company}</small>
                                                                                </>
                                                                            )}
                                                                            {emp.location && (
                                                                                <>
                                                                                    <br />
                                                                                    <small className="text-muted">Location: {emp.location}</small>
                                                                                </>
                                                                            )}
                                                                            <br />
                                                                            <small className="text-danger">
                                                                                Status: {emp.employment_status}
                                                                                {emp.resignation_reason && ` | Reason: ${emp.resignation_reason}`}
                                                                                {emp.termination_reason && ` | Reason: ${emp.termination_reason}`}
                                                                                {emp.termination_type && ` | Type: ${emp.termination_type}`}
                                                                            </small>
                                                                            {(emp.submission_date || emp.initiation_date) && (
                                                                                <>
                                                                                    <br />
                                                                                    <small className="text-warning">
                                                                                        Date: {emp.submission_date || emp.initiation_date}
                                                                                    </small>
                                                                                </>
                                                                            )}
                                                                        </div>
                                                                    ))
                                                                ) : (
                                                                    <div className="p-3 text-center text-muted">
                                                                        {separationSearch.trim() ? 'No separations match your search' : 'No separations found'}
                                                                    </div>
                                                                )}
                                                            </div>

                                                            {/* Show filtered count */}
                                                            {separationSearch.trim() && (
                                                                <small className="text-muted mt-2 d-block">
                                                                    Showing {filteredSeparations.length} of {newcomerData.separations.count} separations
                                                                </small>
                                                            )}
                                                        </Col>
                                                    )}

                                                    {/* Show message when no data is available */}
                                                    {!showNewcomers && !showSeparations && (
                                                        <Col md={12}>
                                                            <div className="text-center py-4">
                                                                <IconifyIcon icon="solar:file-broken" className="fs-48 text-muted mb-3" />
                                                                <h6 className="text-muted">No Data Available</h6>
                                                                <p className="text-muted mb-0">
                                                                    No newcomers or separations found for the selected date range and filters.
                                                                </p>
                                                            </div>
                                                        </Col>
                                                    )}
                                                </>
                                            );
                                        })()}
                                    </Row>
                                </div>
                            )}
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleNewcomerModalClose}>
                            Close
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Appointment Letter Generation Modal */}
                <Modal
                    show={showAppointmentLetterModal}
                    onHide={handleAppointmentLetterClose}
                    size="lg"
                    centered
                >
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-add-broken" className="me-2" />
                            Generate Appointment Letter
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {!appointmentLetterSuccess ? (
                            <div>
                                {/* Step 1: Type Selection */}
                                {appointmentLetterStep === 'type' && (
                                    <div>
                                        <Alert variant="info" className="mb-4">
                                            <h6 className="alert-heading">
                                                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                                Appointment Letter Generation
                                            </h6>
                                            <p className="mb-0">
                                                Select whether you&apos;re generating a letter for an existing employee or creating a new employee with an appointment letter.
                                            </p>
                                        </Alert>

                                        <Row className="g-3">
                                            <Col md={6}>
                                                <Card
                                                    className="h-100 cursor-pointer border-2 hover-card text-center"
                                                    onClick={() => handleTypeSelection('existing')}
                                                    style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                                                >
                                                    <CardBody className="p-4">
                                                        <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-48 text-primary mb-3" />
                                                        <h5 className="mb-2">Existing Employee</h5>
                                                        <p className="text-muted mb-0">
                                                            Generate appointment letter for an employee already in the system
                                                        </p>
                                                    </CardBody>
                                                </Card>
                                            </Col>
                                            <Col md={6}>
                                                <Card
                                                    className="h-100 cursor-pointer border-2 hover-card text-center"
                                                    onClick={() => handleTypeSelection('new')}
                                                    style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                                                >
                                                    <CardBody className="p-4">
                                                        <IconifyIcon icon="solar:user-plus-broken" className="fs-48 text-success mb-3" />
                                                        <h5 className="mb-2">New Employee</h5>
                                                        <p className="text-muted mb-0">
                                                            Create a new employee and generate their appointment letter
                                                        </p>
                                                    </CardBody>
                                                </Card>
                                            </Col>
                                        </Row>
                                    </div>
                                )}

                                {/* Step 2: Details Form */}
                                {appointmentLetterStep === 'details' && (
                                    <div>
                                        {/* Error Display */}
                                        {appointmentLetterError && (
                                            <Alert variant="danger" className="mb-3">
                                                <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                                {appointmentLetterError}
                                            </Alert>
                                        )}

                                        {/* Back Button */}
                                        <Button
                                            variant="outline-secondary"
                                            size="sm"
                                            onClick={handleBackToTypeSelection}
                                            className="mb-3"
                                        >
                                            <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                                            Back to Selection
                                        </Button>

                                        {/* Existing Employee Form */}
                                        {appointmentLetterType === 'existing' && (
                                            <div>
                                                <h6 className="mb-3">Select Employee and Template</h6>

                                                {/* Search Employees */}
                                                <Row className="mb-3">
                                                    <Col md={12}>
                                                        <Form.Group>
                                                            <Form.Label>Search Employee</Form.Label>
                                                            <InputGroup>
                                                                <InputGroup.Text>
                                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                                </InputGroup.Text>
                                                                <Form.Control
                                                                    type="text"
                                                                    placeholder="Search by name, ID, department..."
                                                                    value={employeeSearchTerm}
                                                                    onChange={(e) => setEmployeeSearchTerm(e.target.value)}
                                                                    disabled={appointmentLetterLoading}
                                                                />
                                                            </InputGroup>
                                                        </Form.Group>
                                                    </Col>
                                                </Row>

                                                {/* Employee List */}
                                                <Row className="mb-3">
                                                    <Col md={12}>
                                                        <Form.Group>
                                                            <Form.Label>
                                                                Select Employees <span className="text-danger">*</span>
                                                                <Badge bg="info" className="ms-2">
                                                                    {existingEmployeeLetterData.employee_ids?.length || 0} selected
                                                                </Badge>
                                                            </Form.Label>
                                                            <div
                                                                className="border rounded"
                                                                style={{ maxHeight: '300px', overflowY: 'auto' }}
                                                            >
                                                                {filteredEmployeesForLetter.length > 0 ? (
                                                                    filteredEmployeesForLetter.map((employee) => (
                                                                        <div
                                                                            key={employee.employee_id}
                                                                            className={`p-3 border-bottom cursor-pointer hover-bg-light ${existingEmployeeLetterData.employee_ids?.includes(employee.employee_id)
                                                                                ? 'bg-primary bg-opacity-10'
                                                                                : ''
                                                                                }`}
                                                                            onClick={() => handleSelectExistingEmployee(employee.employee_id)}
                                                                            style={{ cursor: 'pointer' }}
                                                                        >
                                                                            <div className="d-flex align-items-center">
                                                                                <Form.Check
                                                                                    type="checkbox"
                                                                                    checked={existingEmployeeLetterData.employee_ids?.includes(employee.employee_id)}
                                                                                    onChange={() => { }}
                                                                                    className="me-3"
                                                                                    onClick={(e) => e.stopPropagation()}
                                                                                />
                                                                                {employee.employee_photo ? (
                                                                                    <Image
                                                                                        src={employee.employee_photo}
                                                                                        alt="employee"
                                                                                        className="avatar-sm rounded-circle me-3"
                                                                                        width={40}
                                                                                        height={40}
                                                                                    />
                                                                                ) : (
                                                                                    <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-3">
                                                                                        <IconifyIcon icon="solar:user-broken" className="text-primary fs-18" />
                                                                                    </div>
                                                                                )}
                                                                                <div className="flex-grow-1">
                                                                                    <div className="fw-medium">{employee.employee_full_name}</div>
                                                                                    <small className="text-muted">
                                                                                        ID: {employee.employee_id} |
                                                                                        {employee.employee_department_name} |
                                                                                        {employee.employee_designation_name}
                                                                                    </small>
                                                                                    <br />
                                                                                    <small className="text-muted">
                                                                                        {employee.employee_company_name}
                                                                                    </small>
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    ))
                                                                ) : (
                                                                    <div className="p-4 text-center text-muted">
                                                                        <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-48 mb-2" />
                                                                        <p className="mb-0">
                                                                            {employeeSearchTerm
                                                                                ? 'No employees match your search'
                                                                                : 'No employees available'}
                                                                        </p>
                                                                    </div>
                                                                )}
                                                            </div>
                                                            {employeeSearchTerm && (
                                                                <Form.Text className="text-muted">
                                                                    Showing {filteredEmployeesForLetter.length} of {employeeData.length} employees
                                                                </Form.Text>
                                                            )}
                                                        </Form.Group>
                                                    </Col>
                                                </Row>

                                                {/* Template Selection */}
                                                <Row>
                                                    <Col md={12}>
                                                        <Form.Group>
                                                            <Form.Label>Template <span className="text-danger">*</span></Form.Label>
                                                            <Form.Select
                                                                value={existingEmployeeLetterData.template}
                                                                onChange={(e) => setExistingEmployeeLetterData(prev => ({
                                                                    ...prev,
                                                                    template: e.target.value
                                                                }))}
                                                                disabled={appointmentLetterLoading || templatesLoading}
                                                            >
                                                                <option value="">Select Template...</option>
                                                                {templates.map(template => (
                                                                    <option key={template.id} value={template.id}>
                                                                        {template.name}
                                                                    </option>
                                                                ))}
                                                            </Form.Select>
                                                        </Form.Group>
                                                    </Col>
                                                </Row>
                                            </div>
                                        )}

                                        {/* New Employee Form */}
                                        {appointmentLetterType === 'new' && (
                                            <div>
                                                <h6 className="mb-3">New Employee Details</h6>

                                                {/* Template Selection - FIRST */}
                                                <Row className="mb-4">
                                                    <Col md={12}>
                                                        <Alert variant="warning" className="mb-3">
                                                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                                            <strong>Step 1:</strong> Please select a template first before entering employee details
                                                        </Alert>
                                                        <Form.Group>
                                                            <Form.Label>Template <span className="text-danger">*</span></Form.Label>
                                                            <Form.Select
                                                                value={newEmployeeLetterData.template}
                                                                onChange={(e) => setNewEmployeeLetterData(prev => ({
                                                                    ...prev,
                                                                    template: e.target.value
                                                                }))}
                                                                disabled={appointmentLetterLoading || templatesLoading}
                                                            >
                                                                <option value="">Select Template...</option>
                                                                {templates.map(template => (
                                                                    <option key={template.id} value={template.id}>
                                                                        {template.name}
                                                                    </option>
                                                                ))}
                                                            </Form.Select>
                                                        </Form.Group>
                                                    </Col>
                                                </Row>

                                                {/* Rest of the form - only show if template is selected */}
                                                {newEmployeeLetterData.template && (
                                                    <>
                                                        {/* Basic Information */}
                                                        <h6 className="mb-3 mt-4">Basic Information</h6>
                                                        <Row>
                                                            <Col md={4}>
                                                                <Form.Group className="mb-3">
                                                                    <Form.Label>First Name <span className="text-danger">*</span></Form.Label>
                                                                    <Form.Control
                                                                        type="text"
                                                                        value={newEmployeeLetterData.employee_first_name}
                                                                        onChange={(e) => setNewEmployeeLetterData(prev => ({
                                                                            ...prev,
                                                                            employee_first_name: e.target.value
                                                                        }))}
                                                                        disabled={appointmentLetterLoading}
                                                                    />
                                                                </Form.Group>
                                                            </Col>
                                                            <Col md={4}>
                                                                <Form.Group className="mb-3">
                                                                    <Form.Label>Middle Name</Form.Label>
                                                                    <Form.Control
                                                                        type="text"
                                                                        value={newEmployeeLetterData.employee_middle_name}
                                                                        onChange={(e) => setNewEmployeeLetterData(prev => ({
                                                                            ...prev,
                                                                            employee_middle_name: e.target.value
                                                                        }))}
                                                                        disabled={appointmentLetterLoading}
                                                                    />
                                                                </Form.Group>
                                                            </Col>
                                                            <Col md={4}>
                                                                <Form.Group className="mb-3">
                                                                    <Form.Label>Last Name <span className="text-danger">*</span></Form.Label>
                                                                    <Form.Control
                                                                        type="text"
                                                                        value={newEmployeeLetterData.employee_last_name}
                                                                        onChange={(e) => setNewEmployeeLetterData(prev => ({
                                                                            ...prev,
                                                                            employee_last_name: e.target.value
                                                                        }))}
                                                                        disabled={appointmentLetterLoading}
                                                                    />
                                                                </Form.Group>
                                                            </Col>
                                                        </Row>

                                                        {/* Contact Information */}
                                                        <h6 className="mb-3">Contact Information</h6>
                                                        <Row>
                                                            <Col md={6}>
                                                                <Form.Group className="mb-3">
                                                                    <Form.Label>Personal Phone <span className="text-danger">*</span></Form.Label>
                                                                    <Form.Control
                                                                        type="text"
                                                                        value={newEmployeeLetterData.employee_personal_phone_no}
                                                                        onChange={(e) => setNewEmployeeLetterData(prev => ({
                                                                            ...prev,
                                                                            employee_personal_phone_no: e.target.value
                                                                        }))}
                                                                        disabled={appointmentLetterLoading}
                                                                    />
                                                                </Form.Group>
                                                            </Col>
                                                            <Col md={6}>
                                                                <Form.Group className="mb-3">
                                                                    <Form.Label>Email</Form.Label>
                                                                    <Form.Control
                                                                        type="email"
                                                                        value={newEmployeeLetterData.employee_email}
                                                                        onChange={(e) => setNewEmployeeLetterData(prev => ({
                                                                            ...prev,
                                                                            employee_email: e.target.value
                                                                        }))}
                                                                        disabled={appointmentLetterLoading}
                                                                    />
                                                                </Form.Group>
                                                            </Col>
                                                        </Row>

                                                        <Row>
                                                            <Col md={12}>
                                                                <Form.Group className="mb-3">
                                                                    <Form.Label>Present Address</Form.Label>
                                                                    <Form.Control
                                                                        as="textarea"
                                                                        rows={2}
                                                                        value={newEmployeeLetterData.employee_present_address}
                                                                        onChange={(e) => setNewEmployeeLetterData(prev => ({
                                                                            ...prev,
                                                                            employee_present_address: e.target.value
                                                                        }))}
                                                                        disabled={appointmentLetterLoading}
                                                                    />
                                                                </Form.Group>
                                                            </Col>
                                                        </Row>

                                                        {/* Company Information */}
                                                        <h6 className="mb-3">Company Information</h6>
                                                        <Row>
                                                            <Col md={6}>
                                                                <Form.Group className="mb-3">
                                                                    <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                                                    <Form.Select
                                                                        value={newEmployeeLetterData.employee_company}
                                                                        onChange={(e) => setNewEmployeeLetterData(prev => ({
                                                                            ...prev,
                                                                            employee_company: e.target.value,
                                                                            employee_department: '',
                                                                            employee_designation: '',
                                                                            employee_working_location: '',
                                                                            employee_appointment_location: ''
                                                                        }))}
                                                                        disabled={appointmentLetterLoading}
                                                                    >
                                                                        <option value="">Select Company...</option>
                                                                        {companies.map(company => (
                                                                            <option key={company.id} value={company.id}>
                                                                                {company.name}
                                                                            </option>
                                                                        ))}
                                                                    </Form.Select>
                                                                </Form.Group>
                                                            </Col>
                                                            <Col md={6}>
                                                                <Form.Group className="mb-3">
                                                                    <Form.Label>Department <span className="text-danger">*</span></Form.Label>
                                                                    <Form.Select
                                                                        value={newEmployeeLetterData.employee_department}
                                                                        onChange={(e) => setNewEmployeeLetterData(prev => ({
                                                                            ...prev,
                                                                            employee_department: e.target.value
                                                                        }))}
                                                                        disabled={!newEmployeeLetterData.employee_company || appointmentLetterLoading}
                                                                    >
                                                                        <option value="">Select Department...</option>
                                                                        {departments
                                                                            .filter(dept => dept.company?.toString() === newEmployeeLetterData.employee_company)
                                                                            .map(dept => (
                                                                                <option key={dept.id} value={dept.id}>
                                                                                    {dept.name}
                                                                                </option>
                                                                            ))}
                                                                    </Form.Select>
                                                                </Form.Group>
                                                            </Col>
                                                        </Row>

                                                        <Row>
                                                            <Col md={6}>
                                                                <Form.Group className="mb-3">
                                                                    <Form.Label>Designation <span className="text-danger">*</span></Form.Label>
                                                                    <Form.Select
                                                                        value={newEmployeeLetterData.employee_designation}
                                                                        onChange={(e) => setNewEmployeeLetterData(prev => ({
                                                                            ...prev,
                                                                            employee_designation: e.target.value
                                                                        }))}
                                                                        disabled={!newEmployeeLetterData.employee_company || appointmentLetterLoading}
                                                                    >
                                                                        <option value="">Select Designation...</option>
                                                                        {designations
                                                                            .filter(desig => desig.company?.toString() === newEmployeeLetterData.employee_company)
                                                                            .map(desig => (
                                                                                <option key={desig.id} value={desig.id}>
                                                                                    {desig.title}
                                                                                </option>
                                                                            ))}
                                                                    </Form.Select>
                                                                </Form.Group>
                                                            </Col>
                                                            <Col md={6}>
                                                                <Form.Group className="mb-3">
                                                                    <Form.Label>Reports To</Form.Label>
                                                                    <Form.Select
                                                                        value={newEmployeeLetterData.reports_to}
                                                                        onChange={(e) => setNewEmployeeLetterData(prev => ({
                                                                            ...prev,
                                                                            reports_to: e.target.value
                                                                        }))}
                                                                        disabled={appointmentLetterLoading}
                                                                    >
                                                                        <option value="">Select Manager...</option>
                                                                        {employeeData
                                                                            .filter(emp => emp.employee_company?.toString() === newEmployeeLetterData.employee_company)
                                                                            .map(emp => (
                                                                                <option key={emp.id} value={emp.id}>
                                                                                    {emp.employee_full_name} ({emp.employee_id})
                                                                                </option>
                                                                            ))}
                                                                    </Form.Select>
                                                                </Form.Group>
                                                            </Col>
                                                        </Row>

                                                        <Row>
                                                            <Col md={6}>
                                                                <Form.Group className="mb-3">
                                                                    <Form.Label>Working Location <span className="text-danger">*</span></Form.Label>
                                                                    <Form.Select
                                                                        value={newEmployeeLetterData.employee_working_location}
                                                                        onChange={(e) => setNewEmployeeLetterData(prev => ({
                                                                            ...prev,
                                                                            employee_working_location: e.target.value
                                                                        }))}
                                                                        disabled={!newEmployeeLetterData.employee_company || appointmentLetterLoading}
                                                                    >
                                                                        <option value="">Select Location...</option>
                                                                        {locations
                                                                            .filter(loc => loc.company?.toString() === newEmployeeLetterData.employee_company)
                                                                            .map(loc => (
                                                                                <option key={loc.id} value={loc.id}>
                                                                                    {loc.name} - {loc.location_type}
                                                                                </option>
                                                                            ))}
                                                                    </Form.Select>
                                                                </Form.Group>
                                                            </Col>
                                                            <Col md={6}>
                                                                <Form.Group className="mb-3">
                                                                    <Form.Label>Appointment Location</Form.Label>
                                                                    <Form.Select
                                                                        value={newEmployeeLetterData.employee_appointment_location}
                                                                        onChange={(e) => setNewEmployeeLetterData(prev => ({
                                                                            ...prev,
                                                                            employee_appointment_location: e.target.value
                                                                        }))}
                                                                        disabled={!newEmployeeLetterData.employee_company || appointmentLetterLoading}
                                                                    >
                                                                        <option value="">Select Location...</option>
                                                                        {locations
                                                                            .filter(loc => loc.company?.toString() === newEmployeeLetterData.employee_company)
                                                                            .map(loc => (
                                                                                <option key={loc.id} value={loc.id}>
                                                                                    {loc.name} - {loc.location_type}
                                                                                </option>
                                                                            ))}
                                                                    </Form.Select>
                                                                </Form.Group>
                                                            </Col>
                                                        </Row>

                                                        {/* Dates */}
                                                        <h6 className="mb-3">Employment Dates</h6>
                                                        <Row>
                                                            <Col md={6}>
                                                                <Form.Group className="mb-3">
                                                                    <Form.Label>Joining Date <span className="text-danger">*</span></Form.Label>
                                                                    <Form.Control
                                                                        type="date"
                                                                        value={newEmployeeLetterData.employee_joining_date}
                                                                        onChange={(e) => setNewEmployeeLetterData(prev => ({
                                                                            ...prev,
                                                                            employee_joining_date: e.target.value
                                                                        }))}
                                                                        disabled={appointmentLetterLoading}
                                                                    />
                                                                </Form.Group>
                                                            </Col>
                                                            <Col md={6}>
                                                                <Form.Group className="mb-3">
                                                                    <Form.Label>Hiring Date</Form.Label>
                                                                    <Form.Control
                                                                        type="date"
                                                                        value={newEmployeeLetterData.employee_hiring_date}
                                                                        onChange={(e) => setNewEmployeeLetterData(prev => ({
                                                                            ...prev,
                                                                            employee_hiring_date: e.target.value
                                                                        }))}
                                                                        disabled={appointmentLetterLoading}
                                                                    />
                                                                    <Form.Text className="text-muted">
                                                                        Leave empty to use joining date
                                                                    </Form.Text>
                                                                </Form.Group>
                                                            </Col>
                                                        </Row>

                                                        {/* Salary Information */}
                                                        <h6 className="mb-3">Salary Information</h6>
                                                        <Row>
                                                            <Col md={6}>
                                                                <Form.Group className="mb-3">
                                                                    <Form.Label>Salary Structure <span className="text-danger">*</span></Form.Label>
                                                                    <Form.Select
                                                                        value={newEmployeeLetterData.salary_structure}
                                                                        onChange={(e) => setNewEmployeeLetterData(prev => ({
                                                                            ...prev,
                                                                            salary_structure: e.target.value
                                                                        }))}
                                                                        disabled={appointmentLetterLoading || salaryStructuresLoading}
                                                                    >
                                                                        <option value="">Select Salary Structure...</option>
                                                                        {salaryStructures.map(structure => (
                                                                            <option key={structure.id} value={structure.id}>
                                                                                {structure.name}
                                                                            </option>
                                                                        ))}
                                                                    </Form.Select>
                                                                </Form.Group>
                                                            </Col>
                                                            <Col md={6}>
                                                                <Form.Group className="mb-3">
                                                                    <Form.Label>Custom Base Salary</Form.Label>
                                                                    <Form.Control
                                                                        type="number"
                                                                        value={newEmployeeLetterData.custom_base_salary}
                                                                        onChange={(e) => setNewEmployeeLetterData(prev => ({
                                                                            ...prev,
                                                                            custom_base_salary: e.target.value
                                                                        }))}
                                                                        disabled={appointmentLetterLoading}
                                                                        placeholder="Leave empty to use structure default"
                                                                    />
                                                                </Form.Group>
                                                            </Col>
                                                        </Row>

                                                        {/* Additional Benefits */}
                                                        <h6 className="mb-3">Additional Benefits</h6>
                                                        <Row>
                                                            <Col md={6}>
                                                                <Form.Group className="mb-3">
                                                                    <Form.Label>Mobile Bill</Form.Label>
                                                                    <Form.Control
                                                                        type="number"
                                                                        value={newEmployeeLetterData.mobile_bill}
                                                                        onChange={(e) => setNewEmployeeLetterData(prev => ({
                                                                            ...prev,
                                                                            mobile_bill: e.target.value
                                                                        }))}
                                                                        disabled={appointmentLetterLoading}
                                                                    />
                                                                </Form.Group>
                                                            </Col>
                                                            <Col md={6}>
                                                                <Form.Group className="mb-3">
                                                                    <Form.Label>Overtime</Form.Label>
                                                                    <Form.Control
                                                                        type="text"
                                                                        value={newEmployeeLetterData.overtime}
                                                                        onChange={(e) => setNewEmployeeLetterData(prev => ({
                                                                            ...prev,
                                                                            overtime: e.target.value
                                                                        }))}
                                                                        disabled={appointmentLetterLoading}
                                                                        placeholder="e.g., No overtime is considered"
                                                                    />
                                                                </Form.Group>
                                                            </Col>
                                                        </Row>

                                                        {/* Notes */}
                                                        <Row>
                                                            <Col md={12}>
                                                                <Form.Group className="mb-3">
                                                                    <Form.Label>Notes</Form.Label>
                                                                    <Form.Control
                                                                        as="textarea"
                                                                        rows={2}
                                                                        value={newEmployeeLetterData.notes}
                                                                        onChange={(e) => setNewEmployeeLetterData(prev => ({
                                                                            ...prev,
                                                                            notes: e.target.value
                                                                        }))}
                                                                        disabled={appointmentLetterLoading}
                                                                    />
                                                                </Form.Group>
                                                            </Col>
                                                        </Row>
                                                    </>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        ) : (
                            // Success Display
                            <div>
                                <Alert variant="success">
                                    <h6 className="alert-heading">
                                        <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                                        Appointment Letter Generated Successfully!
                                    </h6>
                                    <p className="mb-2">
                                        The appointment letter has been generated and saved.
                                    </p>
                                    {appointmentLetterSuccess.document_number && (
                                        <p className="mb-0">
                                            <strong>Document Number:</strong> {appointmentLetterSuccess.document_number}
                                        </p>
                                    )}
                                </Alert>

                                <div className="text-center mt-3">
                                    <Button variant="primary" onClick={handleAppointmentLetterClose}>
                                        Close
                                    </Button>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    {!appointmentLetterSuccess && appointmentLetterStep === 'details' && (
                        <Modal.Footer>
                            <Button variant="secondary" onClick={handleAppointmentLetterClose}>
                                Cancel
                            </Button>
                            <Button
                                variant="primary"
                                onClick={handleGenerateAppointmentLetter}
                                disabled={appointmentLetterLoading}
                            >
                                {appointmentLetterLoading ? (
                                    <>
                                        <div className="spinner-border spinner-border-sm me-2" />
                                        Generating...
                                    </>
                                ) : (
                                    <>
                                        <IconifyIcon icon="solar:document-add-broken" className="me-1" />
                                        Generate Letter
                                    </>
                                )}
                            </Button>
                        </Modal.Footer>
                    )}
                </Modal>
            </>
        </PageAccessGuard>
    );
};

// Helper function to get status badge classes
const getStatusBadgeClass = (status) => {
    switch (status) {
        case 'Active':
            return 'bg-success text-white';
        case 'Inactive':
            return 'bg-secondary text-white';
        case 'On Leave':
            return 'bg-warning text-dark';
        case 'Resigned':
            return 'bg-info text-white';
        case 'Terminated':
            return 'bg-danger text-white';
        case 'Retired':
            return 'bg-dark text-white';
        default:
            return 'bg-light text-dark';
    }
};

export default EmployeeListPage;