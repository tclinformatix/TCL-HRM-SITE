'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form,
    Modal, InputGroup, Alert, Badge, Table, Spinner, Nav, ProgressBar, ButtonGroup
} from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { useSearchParams, useRouter } from 'next/navigation';

// Searchable Payroll Run Dropdown Component
const SearchablePayrollRunDropdown = ({
    payrollRuns,
    selectedRuns,
    onSelect,
    onRemove,
    placeholder = "Search and select payroll runs...",
    baseRunId = null
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    const filteredRuns = useMemo(() => {
        if (!searchTerm) return payrollRuns;
        return payrollRuns.filter(run =>
            run.run_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            run.pay_period_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            run.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            run.status?.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [payrollRuns, searchTerm]);

    // Filter out base run and already selected runs
    const availableRuns = useMemo(() => {
        return filteredRuns.filter(run =>
            run.id !== baseRunId &&
            !selectedRuns.includes(run.id.toString())
        );
    }, [filteredRuns, baseRunId, selectedRuns]);

    const handleSelect = (run) => {
        onSelect(run.id.toString());
        setIsOpen(false);
        setSearchTerm('');
    };

    const getStatusColor = (status) => {
        const statusColors = {
            'DRAFT': 'secondary',
            'PROCESSING': 'warning',
            'CALCULATED': 'info',
            'APPROVED': 'primary',
            'FINALIZED': 'success',
            'PAID': 'success',
            'CANCELLED': 'danger'
        };
        return statusColors[status] || 'secondary';
    };

    return (
        <div className="position-relative">
            <div
                className="form-control d-flex align-items-center justify-content-between"
                style={{ cursor: 'pointer', minHeight: '38px' }}
                onClick={() => setIsOpen(!isOpen)}
            >
                <span className="text-muted">
                    {placeholder}
                </span>
                <IconifyIcon icon={isOpen ? "solar:alt-arrow-up-broken" : "solar:alt-arrow-down-broken"} />
            </div>

            {isOpen && (
                <div
                    className="dropdown-menu show w-100 shadow-lg"
                    style={{
                        position: 'absolute',
                        top: '100%',
                        left: 0,
                        right: 0,
                        zIndex: 1050,
                        maxHeight: '300px',
                        overflow: 'auto'
                    }}
                >
                    <div className="p-2">
                        <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Search by run name, period, company, or status..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            autoFocus
                        />
                    </div>

                    {availableRuns.length === 0 ? (
                        <div className="dropdown-item-text text-muted text-center py-3">
                            {filteredRuns.length === 0 ? "No payroll runs found" : "No more runs available for comparison"}
                        </div>
                    ) : (
                        availableRuns.map(run => (
                            <button
                                key={run.id}
                                type="button"
                                className="dropdown-item d-flex align-items-center py-2"
                                onClick={() => handleSelect(run)}
                            >
                                <div className="me-2">
                                    <div className="avatar-xs bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                        <IconifyIcon icon="solar:calculator-broken" className="text-primary fs-12" />
                                    </div>
                                </div>
                                <div className="flex-grow-1">
                                    <div className="fw-medium">{run.run_name}</div>
                                    <small className="text-muted">
                                        {run.pay_period_name} • {run.company_name}
                                    </small>
                                </div>
                                <div className="d-flex flex-column align-items-end">
                                    <Badge bg={getStatusColor(run.status)} className="fs-10 mb-1">
                                        {run.status}
                                    </Badge>
                                    <small className="text-muted">
                                        {run.total_employees || 0} emp
                                    </small>
                                </div>
                            </button>
                        ))
                    )}
                </div>
            )}

            {/* Selected Runs Display */}
            {selectedRuns.length > 0 && (
                <div className="mt-2">
                    <div className="d-flex flex-wrap gap-2">
                        {selectedRuns.map(runId => {
                            const run = payrollRuns.find(r => r.id.toString() === runId.toString());
                            return run ? (
                                <Badge
                                    key={runId}
                                    bg="secondary"
                                    className="d-flex align-items-center gap-1 px-2 py-1"
                                    style={{ fontSize: '0.75rem' }}
                                >
                                    <span>{run.run_name}</span>
                                    <button
                                        type="button"
                                        className="btn-close btn-close-white"
                                        style={{ fontSize: '0.6rem' }}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onRemove(runId);
                                        }}
                                        aria-label="Remove payroll run"
                                    />
                                </Badge>
                            ) : null;
                        })}
                    </div>
                </div>
            )}
        </div>
    );
};

const PayrollRunManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // ✅ PERMISSIONS
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('payroll-run-management', [
        'view', 'create', 'update', 'delete', 'approve', 'generate', 'export', 'finalize', 'mark-as-pay', 'calculate', 'excel_export', 'export-system-generated'
    ]);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canApprove: hasPermission('approve'),
        canGenerate: hasPermission('generate'),
        canExport: hasPermission('export'),
        canExportExcel: hasPermission('excel_export'), // ADD THIS LINE
        canSystemGenerated: hasPermission('export-system-generated'),
        canCalculate: hasPermission('calculate'),
        canFinalize: hasPermission('finalize'),
        canMarkAsPay: hasPermission('mark-as-pay'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete', 'approve']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // States
    const [loading, setLoading] = useState(true);
    const [payrollRuns, setPayrollRuns] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [payPeriods, setPayPeriods] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [employeesWithLoan, setEmployeesWithLoan] = useState([]);
    const [cameFromCalculationModal, setCameFromCalculationModal] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [loadingExcelView, setLoadingExcelView] = useState(false);
    // Add these state variables
    const [employeeDisbursementStatus, setEmployeeDisbursementStatus] = useState({});
    const [selectedEmployeesForDisbursement, setSelectedEmployeesForDisbursement] = useState([]);
    const [isDisbursing, setIsDisbursing] = useState(false);
    const [showDisbursementModal, setShowDisbursementModal] = useState(false);

    const searchParams = useSearchParams();
    const router = useRouter();
    const [urlFilteredRunId, setUrlFilteredRunId] = useState(null);

    // Add these new states after the existing calculationData state
    const [rebateEmployees, setRebateEmployees] = useState([]);
    const [rebateFilters, setRebateFilters] = useState({
        company: '',
        location: '',
        department: ''
    });
    const [rebateSearchTerm, setRebateSearchTerm] = useState('');
    const [departments, setDepartments] = useState([]);

    const [showBulkUpdateResultsModal, setShowBulkUpdateResultsModal] = useState(false);
    const [detailedBulkResults, setDetailedBulkResults] = useState(null);
    const [payrollSettings, setPayrollSettings] = useState([]);

    const [showDeductionBreakdownModal, setShowDeductionBreakdownModal] = useState(false);

    const [showOutstandingModal, setShowOutstandingModal] = useState(false);
    const [selectedOutstandingItems, setSelectedOutstandingItems] = useState([]);
    const [selectedEmployeeForOutstanding, setSelectedEmployeeForOutstanding] = useState('');
    const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
    const [systemGenerated, setSystemGenerated] = useState(false);
    const [includeZeroTaxEmployees, setIncludeZeroTaxEmployees] = useState(false);


    // View states
    const [currentView, setCurrentView] = useState('list'); // 'list' or 'excel'
    const [currentPayrollRun, setCurrentPayrollRun] = useState(null);

    // Filter states
    const [filters, setFilters] = useState({
        companyId: '',
        locationIds: [], // CHANGED: Make it an array for multi-select
        status: '',
        startDate: '',
        endDate: ''
    });

    // Modal states
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showCalculationModal, setShowCalculationModal] = useState(false);
    const [showApprovalModal, setShowApprovalModal] = useState(false);
    const [showSummaryModal, setShowSummaryModal] = useState(false);
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [confirmAction, setConfirmAction] = useState(null);
    const [selectedPayrollRun, setSelectedPayrollRun] = useState(null);
    const [payrollSummary, setPayrollSummary] = useState(null);
    const [exportFormat, setExportFormat] = useState('pdf'); // CHANGE from 'excel' to 'pdf'

    const [exportType, setExportType] = useState('basic_export');
    const [comparePayrollRuns, setComparePayrollRuns] = useState([]);
    const [selectedCompareRuns, setSelectedCompareRuns] = useState([]);

    const [showVerificationModal, setShowVerificationModal] = useState(false);
    const [verificationData, setVerificationData] = useState(null);
    const [verifying, setVerifying] = useState(false);
    const [includeSearchTerm, setIncludeSearchTerm] = useState('');
    const [excludeSearchTerm, setExcludeSearchTerm] = useState('');

    // Form states
    const [formData, setFormData] = useState({
        company: '',
        pay_period: '',
        run_name: '',
        notes: '',
        location: [] // ADD THIS
    });

    // Calculation states
    const [calculationData, setCalculationData] = useState({
        include_overtime: true,
        include_bonuses: true,
        include_loans: true,
        include_advances: true,
        allowance_taxable: true,
        overtime_taxable: true,
        bonus_taxable: true,
        employee_ids: [],
        override_rebate_requirement: false,
        apply_rebate_for_employees: [],
        skip_loan_for_employee: false,
        skip_loans_for_employees: []
    });

    const [loanSkipEmployees, setLoanSkipEmployees] = useState([]);
    const [loanSkipSearchTerm, setLoanSkipSearchTerm] = useState('');

    // Excel-like data for payroll calculation results
    const [excelData, setExcelData] = useState([]);
    const [originalExcelData, setOriginalExcelData] = useState([]);
    const [hasExcelChanges, setHasExcelChanges] = useState(false);
    const [locations, setLocations] = useState([]);

    const [showLineItemsModal, setShowLineItemsModal] = useState(false);
    const [selectedRecordLineItems, setSelectedRecordLineItems] = useState(null);
    const [selectedEmployeeName, setSelectedEmployeeName] = useState('');

    const [showUpdateErrorModal, setShowUpdateErrorModal] = useState(false);
    const [updateErrorData, setUpdateErrorData] = useState(null);

    // Add these new states (around line 50-100):
    const [showExportModal, setShowExportModal] = useState(false);
    const [exportPayrollRun, setExportPayrollRun] = useState(null);
    const [exportLocations, setExportLocations] = useState([]);
    const [exporting, setExporting] = useState(false);
    const [editedRecords, setEditedRecords] = useState(new Set());

    const [validationErrors, setValidationErrors] = useState({});
    const [showBackConfirmAlert, setShowBackConfirmAlert] = useState(false);

    // Processing states
    const [submitting, setSubmitting] = useState(false);
    const [calculating, setCalculating] = useState(false);


    // Add these new states to the main component (around line 50-100)
    const [showBulkUpdateModal, setShowBulkUpdateModal] = useState(false);
    const [bulkUpdateFile, setBulkUpdateFile] = useState(null);
    const [bulkUpdating, setBulkUpdating] = useState(false);
    const [bulkUpdateResults, setBulkUpdateResults] = useState(null);
    const [showApprovalStatusModal, setShowApprovalStatusModal] = useState(false);
    const [approvalStatusData, setApprovalStatusData] = useState(null);
    const [loadingApprovalStatus, setLoadingApprovalStatus] = useState(false);

    // Alert state
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Active tab
    const [activeTab, setActiveTab] = useState('list');

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    const filteredExcelData = useMemo(() => {
        if (!searchTerm.trim()) return excelData;

        const search = searchTerm.toLowerCase().trim();
        return excelData.filter(record =>
            record.employee_name?.toLowerCase().includes(search) ||
            record.employee_id_display?.toLowerCase().includes(search)
        );
    }, [excelData, searchTerm]);


    // Helper function to parse progressive tax breakdown
    const parseProgressiveTaxBreakdown = (description) => {
        try {
            // Extract JSON from the description
            const jsonMatch = description.match(/\[.*\]/);
            if (!jsonMatch) return null;

            // Replace Python Decimal syntax with regular numbers
            const cleanedJson = jsonMatch[0]
                .replace(/Decimal\('([^']+)'\)/g, '$1')
                .replace(/'/g, '"');

            return JSON.parse(cleanedJson);
        } catch (error) {
            return null;
        }
    };

    const getStatusBadge = (status) => {
        const statusColors = {
            // Payroll Run Statuses
            'DRAFT': 'secondary',
            'PROCESSING': 'warning',
            'CALCULATED': 'info',
            'APPROVED': 'primary',
            'FINALIZED': 'success',
            'PAID': 'success',
            'CANCELLED': 'danger',

            // Approval Statuses (case-insensitive)
            'pending': 'warning',
            'approved': 'success',
            'rejected': 'danger'
        };

        // Check both original case and lowercase
        return statusColors[status] || statusColors[status?.toLowerCase()] || 'secondary';
    };

    const handleCloseApprovalStatusModal = () => {
        setShowApprovalStatusModal(false);
        setApprovalStatusData(null);
    };

    // Helper function to check if overtime hours should be shown
    const shouldShowOvertimeHours = useMemo(() => {
        return filteredExcelData.some(record => {
            const hours = parseFloat(record.overtime_hours);
            return !isNaN(hours) && hours > 0;
        });
    }, [filteredExcelData]);

    // Sorting function for employee data
    const handleSort = (key) => {
        let direction = 'asc';
        if (sortConfig.key === key && sortConfig.direction === 'asc') {
            direction = 'desc';
        }
        setSortConfig({ key, direction });
    };

    // Filter employees for loan skip based on payroll run
    const filteredLoanSkipEmployees = useMemo(() => {
        if (!calculationData.skip_loan_for_employee || !selectedPayrollRun) return [];

        // Ensure employeesWithLoan is an array
        if (!Array.isArray(employeesWithLoan)) return [];

        // Get payroll run location names for matching
        const payrollRunLocationIds = Array.isArray(selectedPayrollRun.location)
            ? selectedPayrollRun.location.map(loc => loc.toString())
            : selectedPayrollRun.location
                ? [selectedPayrollRun.location.toString()]
                : [];

        // Get location names from IDs
        const payrollRunLocationNames = payrollRunLocationIds
            .map(locId => {
                const location = locations.find(loc => loc.id.toString() === locId);
                return location ? (location.name || location.location_name) : null;
            })
            .filter(Boolean);

        // Match by company name and location name (since API returns names, not IDs)
        const matchingEmployees = employeesWithLoan.filter(emp => {
            const matchesCompany = emp.employee_company_name === selectedPayrollRun.company_name;
            const matchesLocation = payrollRunLocationNames.length === 0 ||
                payrollRunLocationNames.includes(emp.employee_working_location_name);
            return matchesCompany && matchesLocation;
        });

        // Apply search filter
        if (!loanSkipSearchTerm) return matchingEmployees;

        const searchLower = loanSkipSearchTerm.toLowerCase();
        return matchingEmployees.filter(emp =>
            emp.employee_full_name?.toLowerCase().includes(searchLower) ||
            (emp.emloyee_id || emp.employee_id)?.toLowerCase().includes(searchLower) || // Handle typo in API
            emp.employee_department_name?.toLowerCase().includes(searchLower) ||
            emp.employee_designation_name?.toLowerCase().includes(searchLower)
        );
    }, [employeesWithLoan, loanSkipSearchTerm, selectedPayrollRun, calculationData.skip_loan_for_employee, locations]);

    // Apply sorting to filtered data
    const sortedAndFilteredExcelData = useMemo(() => {
        let sortableData = [...filteredExcelData];
        if (sortConfig.key) {
            sortableData.sort((a, b) => {
                let aValue, bValue;

                if (sortConfig.key === 'employee_id') {
                    // Extract numeric part from employee ID for proper sorting
                    aValue = a.employee_id_display || a.employee_id || '';
                    bValue = b.employee_id_display || b.employee_id || '';

                    // Try to extract numbers for proper numeric sorting
                    const aNum = parseInt(aValue.replace(/\D/g, '')) || 0;
                    const bNum = parseInt(bValue.replace(/\D/g, '')) || 0;

                    if (aNum !== bNum) {
                        return sortConfig.direction === 'asc' ? aNum - bNum : bNum - aNum;
                    }
                    // Fallback to string comparison if numbers are same
                    return sortConfig.direction === 'asc'
                        ? aValue.localeCompare(bValue)
                        : bValue.localeCompare(aValue);
                }

                return 0;
            });
        }
        return sortableData;
    }, [filteredExcelData, sortConfig]);

    const formatComments = useCallback((comments) => {
        if (!comments || typeof comments !== 'object' || Object.keys(comments).length === 0) {
            return '-';
        }

        // Get the latest comment (most recent timestamp)
        const timestamps = Object.keys(comments).sort().reverse();
        const latestTimestamp = timestamps[0];
        const latestComment = comments[latestTimestamp];

        if (timestamps.length === 1) {
            return `${latestComment} (${latestTimestamp})`;
        } else {
            return `${latestComment} (${latestTimestamp}) +${timestamps.length - 1} more`;
        }
    }, []);

    const getAllCommentsFormatted = useCallback((comments) => {
        if (!comments || typeof comments !== 'object' || Object.keys(comments).length === 0) {
            return [];
        }

        // Sort by timestamp descending (newest first)
        return Object.keys(comments)
            .sort()
            .reverse()
            .map(timestamp => ({
                timestamp,
                comment: comments[timestamp]
            }));
    }, []);

    // Filtered locations based on selected company for rebate
    const filteredRebateLocations = useMemo(() => {
        if (!rebateFilters.company) return [];
        return locations.filter(location =>
            location.company.toString() === rebateFilters.company.toString()
        );
    }, [locations, rebateFilters.company]);

    // Filtered departments based on selected company and location for rebate
    const filteredRebateDepartments = useMemo(() => {
        if (!rebateFilters.company) return [];

        let filtered = departments.filter(dept =>
            dept.company.toString() === rebateFilters.company.toString()
        );

        if (rebateFilters.location) {
            filtered = filtered.filter(dept =>
                dept.location?.toString() === rebateFilters.location.toString()
            );
        }

        return filtered;
    }, [departments, rebateFilters.company, rebateFilters.location]);

    // Filtered employees based on rebate filters and search
    const filteredRebateEmployees = useMemo(() => {
        if (!rebateFilters.company) return [];

        // Get payroll run locations for filtering
        const payrollRunLocations = selectedPayrollRun ? (
            Array.isArray(selectedPayrollRun.location)
                ? selectedPayrollRun.location.map(loc => loc.toString())
                : selectedPayrollRun.location
                    ? [selectedPayrollRun.location.toString()]
                    : []
        ) : [];

        let filtered = employees.filter(emp => {
            const matchesCompany = emp.employee_company?.toString() === rebateFilters.company.toString();

            // If override is enabled, filter by payroll run locations
            const matchesLocation = calculationData.override_rebate_requirement
                ? payrollRunLocations.length === 0 || payrollRunLocations.includes(emp.employee_working_location?.toString())
                : !rebateFilters.location || emp.employee_working_location?.toString() === rebateFilters.location.toString();

            return matchesCompany && matchesLocation;
        });

        if (rebateFilters.department) {
            filtered = filtered.filter(emp =>
                emp.employee_department?.toString() === rebateFilters.department.toString()
            );
        }

        if (rebateSearchTerm) {
            const search = rebateSearchTerm.toLowerCase();
            filtered = filtered.filter(emp =>
                emp.employee_full_name?.toLowerCase().includes(search) ||
                emp.employee_id?.toLowerCase().includes(search)
            );
        }

        return filtered;
    }, [employees, rebateFilters, rebateSearchTerm, selectedPayrollRun, calculationData.override_rebate_requirement]);

    // ==================== API FUNCTIONS ====================

    const fetchDepartments = useCallback(async () => {
        try {
            let url = `${API_BASE_URL}/api/business_company/company-department/fetch-all/`;

            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setDepartments(data || []);
            }
        } catch (error) {
            console.error('Error fetching departments:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchPayrollSettings = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-settings/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setPayrollSettings(data || []);
            }
        } catch (error) {
            // console.error('Error fetching payroll settings:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchApprovalStatusForPayrollRun = async (payrollRunId) => {
        if (!payrollRunId) return null;

        setLoadingApprovalStatus(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-approval/fetch-all-approval-status/?payroll_run_id=${payrollRunId}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                setApprovalStatusData(data);
                setShowApprovalStatusModal(true);
                return data;
            } else {
                throw new Error('Failed to fetch approval status');
            }
        } catch (error) {
            console.error('Error fetching approval status:', error);
            showAlert('Failed to load approval status information', 'warning');
            return null;
        } finally {
            setLoadingApprovalStatus(false);
        }
    };

    // Add this bulk update function
    const handleBulkUpdateFromExcel = async () => {
        if (!bulkUpdateFile) {
            showAlert('Please select an Excel file', 'warning');
            return;
        }

        try {
            setBulkUpdating(true);

            const formData = new FormData();
            formData.append('file', bulkUpdateFile);

            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-records/bulk-update/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: formData
            });

            if (response.ok) {
                const results = await response.json();
                setDetailedBulkResults(results); // Store detailed results
                setShowBulkUpdateResultsModal(true); // Show detailed results modal

                // Apply successful changes directly to Excel data
                if (results.updated_records && results.updated_records.length > 0) {
                    setExcelData(prevData => {
                        return prevData.map(record => {
                            // Find if this record was updated
                            const updatedRecord = results.updated_records.find(
                                ur => ur.payroll_record_id === record.id.toString()
                            );

                            if (updatedRecord) {
                                const updatedRecordData = { ...record };

                                // Apply each field update
                                updatedRecord.updated_fields.forEach(fieldUpdate => {
                                    const fieldName = fieldUpdate.field;
                                    const newValue = fieldUpdate.new_value;

                                    // Map Excel column names to record structure
                                    switch (fieldName) {
                                        // Direct field mappings
                                        case 'Days Worked':
                                            updatedRecordData.days_worked = newValue;
                                            break;
                                        case 'Days Present':
                                        case 'Present':
                                            updatedRecordData.days_present = newValue;
                                            break;
                                        case 'Days Late':
                                        case 'Late':
                                            updatedRecordData.days_late = newValue;
                                            break;
                                        case 'Days Half Day':
                                        case 'Half Day':
                                            updatedRecordData.days_half_day = newValue;
                                            break;
                                        case 'Days Absent':
                                        case 'Absent':
                                            updatedRecordData.days_absent = newValue;
                                            break;
                                        case 'Days on Leave':
                                            updatedRecordData.days_on_leave = newValue;
                                            break;
                                        case 'Total Days in Month':
                                            updatedRecordData.total_days_in_the_month = newValue;
                                            break;
                                        case 'Overtime Hours':
                                            updatedRecordData.overtime_hours = newValue;
                                            break;
                                        case 'Remarks':
                                            updatedRecordData.remarks = newValue;
                                            break;

                                        // Dictionary field mappings - check which dictionary the field belongs to
                                        default:
                                            // Check allowances
                                            if (updatedRecordData.allowances && fieldName in updatedRecordData.allowances) {
                                                if (!updatedRecordData.allowances) updatedRecordData.allowances = {};
                                                updatedRecordData.allowances[fieldName] = newValue;
                                            }
                                            // Check overtime
                                            else if (updatedRecordData.overtime && fieldName in updatedRecordData.overtime) {
                                                if (!updatedRecordData.overtime) updatedRecordData.overtime = {};
                                                updatedRecordData.overtime[fieldName] = newValue;
                                            }
                                            // Check bonuses
                                            else if (updatedRecordData.bonuses && fieldName in updatedRecordData.bonuses) {
                                                if (!updatedRecordData.bonuses) updatedRecordData.bonuses = {};
                                                updatedRecordData.bonuses[fieldName] = newValue;
                                            }
                                            // Check regular deductions
                                            else if (updatedRecordData.regular_deductions && fieldName in updatedRecordData.regular_deductions) {
                                                if (!updatedRecordData.regular_deductions) updatedRecordData.regular_deductions = {};
                                                updatedRecordData.regular_deductions[fieldName] = newValue;
                                            }
                                            // Check tax deductions
                                            else if (updatedRecordData.tax_deductions && fieldName in updatedRecordData.tax_deductions) {
                                                if (!updatedRecordData.tax_deductions) updatedRecordData.tax_deductions = {};
                                                updatedRecordData.tax_deductions[fieldName] = newValue;
                                            }
                                            // Check remaining tax
                                            else if (updatedRecordData.remaining_amount_after_company_tax_policy && fieldName in updatedRecordData.remaining_amount_after_company_tax_policy) {
                                                if (!updatedRecordData.remaining_amount_after_company_tax_policy) updatedRecordData.remaining_amount_after_company_tax_policy = {};
                                                updatedRecordData.remaining_amount_after_company_tax_policy[fieldName] = newValue;
                                            }
                                            // Check loan deductions
                                            else if (updatedRecordData.loan_deductions && fieldName in updatedRecordData.loan_deductions) {
                                                if (!updatedRecordData.loan_deductions) updatedRecordData.loan_deductions = {};
                                                updatedRecordData.loan_deductions[fieldName] = newValue;
                                            }
                                            // Check advance deductions
                                            else if (updatedRecordData.advance_deductions && fieldName in updatedRecordData.advance_deductions) {
                                                if (!updatedRecordData.advance_deductions) updatedRecordData.advance_deductions = {};
                                                updatedRecordData.advance_deductions[fieldName] = newValue;
                                            }
                                            // Check outstanding deductions
                                            else if (updatedRecordData.outstanding_deductions && fieldName in updatedRecordData.outstanding_deductions) {
                                                if (!updatedRecordData.outstanding_deductions) updatedRecordData.outstanding_deductions = {};
                                                updatedRecordData.outstanding_deductions[fieldName] = newValue;
                                            }
                                            // Check outstanding deductions for current month
                                            else if (updatedRecordData.outstanding_deductions_for_current_month && fieldName in updatedRecordData.outstanding_deductions_for_current_month) {
                                                if (!updatedRecordData.outstanding_deductions_for_current_month) updatedRecordData.outstanding_deductions_for_current_month = {};
                                                updatedRecordData.outstanding_deductions_for_current_month[fieldName] = newValue;
                                            }
                                            // Check attendance deductions
                                            else if (updatedRecordData.attendance_deductions && fieldName in updatedRecordData.attendance_deductions) {
                                                if (!updatedRecordData.attendance_deductions) updatedRecordData.attendance_deductions = {};
                                                updatedRecordData.attendance_deductions[fieldName] = newValue;
                                            }
                                            break;
                                    }
                                });

                                // Recalculate totals for this record after updates
                                const allowancesTotal = Object.values(updatedRecordData.allowances || {}).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);
                                const overtimeTotal = Object.values(updatedRecordData.overtime || {}).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);
                                const bonusesTotal = Object.values(updatedRecordData.bonuses || {}).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);
                                const remainingTaxTotal = Object.values(updatedRecordData.remaining_amount_after_company_tax_policy || {}).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);

                                updatedRecordData.total_allowances = allowancesTotal + overtimeTotal + bonusesTotal + remainingTaxTotal;

                                const regularTotal = Object.values(updatedRecordData.regular_deductions || {}).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);
                                const taxTotal = Object.values(updatedRecordData.tax_deductions || {}).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);
                                const loanTotal = Object.values(updatedRecordData.loan_deductions || {}).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);
                                const advanceTotal = Object.values(updatedRecordData.advance_deductions || {}).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);
                                const attendanceTotal = Object.values(updatedRecordData.attendance_deductions || {}).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);
                                const outstandingTotal = Object.values(updatedRecordData.outstanding_deductions || {}).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);

                                updatedRecordData.total_deductions = regularTotal + taxTotal + loanTotal + advanceTotal + attendanceTotal + outstandingTotal;

                                // Recalculate salary components
                                const baseSalary = parseFloat(updatedRecordData.base_salary) || 0;
                                const totalAllowances = parseFloat(updatedRecordData.total_allowances) || 0;
                                const totalDeductions = parseFloat(updatedRecordData.total_deductions) || 0;

                                updatedRecordData.gross_salary = baseSalary + totalAllowances;
                                updatedRecordData.net_salary = updatedRecordData.gross_salary - totalDeductions;

                                // Round to 2 decimal places
                                updatedRecordData.gross_salary = Math.round(updatedRecordData.gross_salary * 100) / 100;
                                updatedRecordData.net_salary = Math.round(updatedRecordData.net_salary * 100) / 100;

                                // Ensure non-negative values
                                updatedRecordData.gross_salary = Math.max(0, updatedRecordData.gross_salary);
                                updatedRecordData.net_salary = Math.max(0, updatedRecordData.net_salary);

                                return updatedRecordData;
                            }

                            return record; // Return unchanged record if not updated
                        });
                    });

                    // Mark as having changes so the user can see what was updated and choose to save
                    setHasExcelChanges(true);
                    setValidationErrors({});

                    // Mark the updated records as edited so they show as changed in the UI
                    setEditedRecords(prev => {
                        const newEditedRecords = new Set(prev);
                        results.updated_records.forEach(updatedRecord => {
                            newEditedRecords.add(parseInt(updatedRecord.payroll_record_id));
                        });
                        return newEditedRecords;
                    });

                    // DON'T update originalExcelData yet - keep it as the baseline so changes show as pending
                }

                // Show summary alert
                showAlert(
                    `Bulk update completed: ${results.successful || 0} successful, ${results.failed || 0} failed`,
                    results.successful > 0 ? 'success' : 'warning'
                );
            } else {
                const error = await response.json();
                showAlert(error.error || 'Bulk update failed', 'danger');
            }
        } catch (error) {
            console.error('Error during bulk update:', error);
            showAlert('Bulk update failed', 'danger');
        } finally {
            setBulkUpdating(false);
            setShowBulkUpdateModal(false);
            setBulkUpdateFile(null);
        }
    };

    // Add this function to download Excel template
    const downloadExcelTemplate = async () => {
        if (!currentPayrollRun) return;

        try {
            // Get all locations for this payroll run
            let payrollRunLocationIds = [];
            if (Array.isArray(currentPayrollRun.location)) {
                payrollRunLocationIds = currentPayrollRun.location.map(loc => loc.toString());
            } else if (currentPayrollRun.location) {
                payrollRunLocationIds = [currentPayrollRun.location.toString()];
            }

            const params = new URLSearchParams({
                type: 'excel',
                company: currentPayrollRun.company.toString(),
                payroll_run: currentPayrollRun.id.toString()
            });

            if (payrollRunLocationIds.length > 0) {
                params.append('locations', payrollRunLocationIds.join(','));
            }

            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-records/export-template/?${params}`, {
                method: 'GET',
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
                let filename = `payroll_template_${currentPayrollRun.run_name}_${new Date().toISOString().split('T')[0]}.xlsx`;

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

                showAlert('Template downloaded successfully', 'success');
            } else {
                showAlert('Failed to download template', 'danger');
            }
        } catch (error) {
            console.error('Error downloading template:', error);
            showAlert('Failed to download template', 'danger');
        }
    };

    const fetchPayrollRunDetails = async (payrollRunId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-runs/${payrollRunId}/fetch-payroll-run/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                return data;
            }
            return null;
        } catch (error) {
            // console.error('Error fetching payroll run details:', error);
            return null;
        }
    };

    const fetchPayrollRuns = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-runs/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setPayrollRuns(data || []);
            }
        } catch (error) {
            // console.error('Error fetching payroll runs:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchCompanies = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setCompanies(data || []);
            }
        } catch (error) {
            // console.error('Error fetching companies:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchLocations = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setLocations(data || []);
            }
        } catch (error) {
            // console.error('Error fetching locations:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchPayPeriods = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/pay-periods/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setPayPeriods(data || []);
            }
        } catch (error) {
            // console.error('Error fetching pay periods:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchEmployees = useCallback(async (companyId = null) => {
        try {
            // If no companyId provided, fetch all employees
            const url = companyId
                ? `${API_BASE_URL}/api/employee/employees/fetch-all/?company_id=${companyId}`
                : `${API_BASE_URL}/api/employee/employees/fetch-all/`;

            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setEmployees(data || []);
            }
        } catch (error) {
            // console.error('Error fetching employees:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchEmployeesWithLoans = useCallback(async (companyId = null) => {
        try {
            const url = `${API_BASE_URL}/api/service_payroll/payroll-runs/fetch-employees-with-loans/`;

            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                // Convert object with numeric keys to array
                const employeesArray = Array.isArray(data) ? data : Object.values(data || {});
                setEmployeesWithLoan(employeesArray);
            }
        } catch (error) {
            // console.error('Error fetching employees:', error);
            setEmployeesWithLoan([]);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchInitialData = useCallback(async () => {
        try {
            setLoading(true);
            // Fetch all data once, filtering will be done client-side
            await Promise.all([
                fetchPayrollRuns(),
                fetchCompanies(),
                fetchPayPeriods(),
                fetchLocations(),
                fetchDepartments(), // Remove companyId parameter
                fetchPayrollSettings(),
                fetchEmployeesWithLoans(),
                fetchEmployees() // Remove companyId parameter to fetch all employees
            ]);
        } catch (error) {
            // console.error('Error fetching initial data:', error);
            showAlert('Failed to load initial data', 'danger');
        } finally {
            setLoading(false);
        }
    }, [fetchCompanies, fetchDepartments, fetchLocations, fetchPayPeriods, fetchPayrollRuns, fetchPayrollSettings, fetchEmployeesWithLoans, fetchEmployees, showAlert]);


    // Add this new export handler function
    const handleAdvancedExport = async () => {
        if (!exportPayrollRun) {
            showAlert('Please select a payroll run', 'warning');
            return;
        }

        try {
            setExporting(true);
            let url = '';
            let params = new URLSearchParams();

            switch (exportType) {
                case 'basic_export':
                    if (exportLocations.length === 0) {
                        showAlert('Please select at least one location', 'warning');
                        return;
                    }
                    params.append('type', exportFormat);
                    params.append('company', exportPayrollRun.company.toString());
                    params.append('locations', exportLocations.join(','));
                    params.append('payroll_run', exportPayrollRun.id.toString());
                    params.append('system_generated', systemGenerated.toString()); // ADD THIS LINE
                    url = `${API_BASE_URL}/api/service_payroll/payroll-runs/export-payroll/?${params}`;
                    break;

                case 'main_report':
                    params.append('type', exportFormat);
                    params.append('company', exportPayrollRun.company.toString());
                    params.append('payroll_run', exportPayrollRun.id.toString());
                    params.append('system_generated', systemGenerated.toString()); // ADD THIS LINE
                    if (exportLocations.length > 0) {
                        params.append('locations', exportLocations.join(','));
                    }
                    url = `${API_BASE_URL}/api/service_payroll/payroll-runs/export-main-report/?${params}`;
                    break;

                case 'location_reports':
                    params.append('type', exportFormat);
                    params.append('company', exportPayrollRun.company.toString());
                    params.append('payroll_run', exportPayrollRun.id.toString());
                    params.append('system_generated', systemGenerated.toString()); // ADD THIS LINE
                    if (exportLocations.length > 0) {
                        params.append('locations', exportLocations.join(','));
                    }
                    url = `${API_BASE_URL}/api/service_payroll/payroll-runs/export-location-reports/?${params}`;
                    break;

                case 'tax_report':
                    params.append('company', exportPayrollRun.company.toString());
                    params.append('payroll_run', exportPayrollRun.id.toString());
                    params.append('system_generated', systemGenerated.toString()); // ADD THIS LINE
                    params.append('include_zero_tax', includeZeroTaxEmployees.toString()); // ADD THIS LINE
                    if (exportLocations.length > 0) {
                        params.append('locations', exportLocations.join(','));
                    }
                    if (exportFormat) {
                        params.append('export_format', exportFormat);
                    }
                    url = `${API_BASE_URL}/api/service_payroll/payroll-runs/get-tax-report-by-location/?${params}`;
                    break;

                case 'compare_payroll':
                    if (selectedCompareRuns.length === 0) {
                        showAlert('Please select payroll runs to compare', 'warning');
                        return;
                    }

                    // Use URL parameters instead of body for GET request
                    params.append('base_payroll_run', exportPayrollRun.id.toString());
                    params.append('comparison_runs', selectedCompareRuns.join(','));
                    params.append('export_format', exportFormat);
                    params.append('system_generated', systemGenerated.toString()); // ADD THIS LINE
                    url = `${API_BASE_URL}/api/service_payroll/payroll-runs/compare-payroll-runs/?${params}`;
                    break;
            }

            // const response = await fetch(url, {
            //     method: 'GET',
            //     headers: {
            //         'Authorization': `Bearer ${API_TOKEN}`,
            //     },
            //     // Remove body and Content-Type header for GET request
            // });

            // if (response.ok) {
            //     const blob = await response.blob();
            //     const downloadUrl = window.URL.createObjectURL(blob);
            //     const a = document.createElement('a');
            //     a.href = downloadUrl;

            //     // Try to get filename from response headers, fallback to generated name
            //     const contentDisposition = response.headers.get('content-disposition');
            //     let filename = `payroll_comparison_${exportPayrollRun.run_name}_${new Date().toISOString().split('T')[0]}.${exportFormat === 'excel' ? 'xlsx' : exportFormat}`;

            //     if (contentDisposition) {
            //         const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
            //         if (filenameMatch && filenameMatch[1]) {
            //             filename = filenameMatch[1].replace(/['"]/g, '');
            //         }
            //     }

            //     a.download = filename;
            //     document.body.appendChild(a);
            //     a.click();
            //     window.URL.revokeObjectURL(downloadUrl);
            //     document.body.removeChild(a);

            //     showAlert('Export completed successfully', 'success');
            //     setShowExportModal(false);
            //     resetExportModal();
            // } else {
            //     const error = await response.json();
            //     showAlert(error.error || 'Export failed', 'danger');
            // }




            if (exportType !== 'compare_payroll') {
                const response = await fetch(url, {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                    },
                });

                if (response.ok) {
                    const contentType = response.headers.get('content-type');

                    if (contentType && contentType.includes('application/json')) {
                        // Handle JSON response for reports
                        const data = await response.json();
                        const jsonBlob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                        const url = window.URL.createObjectURL(jsonBlob);
                        const a = document.createElement('a');
                        a.href = url;
                        // Try to get filename from response headers, fallback to generated name
                        const contentDisposition = response.headers.get('content-disposition');
                        let filename = `${exportType}_${exportPayrollRun.run_name}_${new Date().toISOString().split('T')[0]}.${exportFormat === 'excel' ? 'xlsx' : exportFormat}`;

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
                        // Handle file download
                        const blob = await response.blob();
                        const url = window.URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;

                        // Try to get filename from response headers, fallback to generated name
                        const contentDisposition = response.headers.get('content-disposition');
                        let filename = `${exportType}_${exportPayrollRun.run_name}_${new Date().toISOString().split('T')[0]}.${exportFormat === 'excel' ? 'xlsx' : exportFormat}`;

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
                    }

                    showAlert('Export completed successfully', 'success');
                    setShowExportModal(false);
                    resetExportModal();
                } else {
                    const error = await response.json();
                    showAlert(error.error || 'Export failed', 'danger');
                }
            } else {
                // For compare_payroll, the export is already handled above
                const response = await fetch(url, {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                    },
                });

                if (!response.ok) {
                    const error = await response.json();
                    showAlert(error.error || 'Export failed', 'danger');
                }
                else {
                    // Handle file download
                    const blob = await response.blob();
                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;

                    // Try to get filename from response headers, fallback to generated name
                    const contentDisposition = response.headers.get('content-disposition');
                    let filename = `payroll_comparison_${exportPayrollRun.run_name}_${new Date().toISOString().split('T')[0]}.${exportFormat === 'excel' ? 'xlsx' : exportFormat}`;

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

                    showAlert('Export completed successfully', 'success');
                    setShowExportModal(false);
                    resetExportModal();
                }
            }

        } catch (error) {
            console.error('Error exporting:', error);
            showAlert('Export failed', 'danger');
        } finally {
            setExporting(false);
        }
    };

    // Add this reset function
    const resetExportModal = () => {
        setExportLocations([]);
        setExportFormat('pdf'); // CHANGE from 'excel' to 'pdf'
        setExportPayrollRun(null);
        setExportType('basic_export');
        setSelectedCompareRuns([]);
        setSystemGenerated(false);
        setIncludeZeroTaxEmployees(false);
    };

    // Add this function to fetch compare runs
    const fetchComparePayrollRuns = useCallback(async (companyId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-runs/fetch-all/?company_id=${companyId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setComparePayrollRuns(data || []);
            }
        } catch (error) {
            console.error('Error fetching compare payroll runs:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const createPayrollRun = async () => {
        if (!uiPermissions.canCreate && !selectedPayrollRun) {
            showAlert('You do not have permission to create payroll runs', 'warning');
            return;
        }

        if (!uiPermissions.canUpdate && selectedPayrollRun) {
            showAlert('You do not have permission to update payroll runs', 'warning');
            return;
        }

        // Both create and update go through verification
        try {
            setVerifying(true);
            const verifyPayload = {
                company_id: formData.company,
                pay_period_id: formData.pay_period,
                run_name: formData.run_name,
                notes: formData.notes,
                location_ids: formData.location
            };

            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-runs/verify/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(verifyPayload)
            });

            if (response.ok) {
                const data = await response.json();
                setVerificationData(data);
                setShowCreateModal(false);
                setShowVerificationModal(true);
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to verify payroll run', 'danger');
            }
        } catch (error) {
            showAlert('Failed to verify payroll run', 'danger');
        } finally {
            setVerifying(false);
        }
    };

    const confirmCreatePayrollRun = async () => {
        try {
            setSubmitting(true);
            const url = selectedPayrollRun
                ? `${API_BASE_URL}/api/service_payroll/payroll-runs/${selectedPayrollRun.id}/update/`
                : `${API_BASE_URL}/api/service_payroll/payroll-runs/create/`;

            const method = selectedPayrollRun ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                showAlert(`Payroll run ${selectedPayrollRun ? 'updated' : 'created'} successfully`, 'success');
                setShowVerificationModal(false);
                resetForm();
                setSelectedPayrollRun(null);
                setVerificationData(null);
                setIncludeSearchTerm('');
                setExcludeSearchTerm('');
                fetchPayrollRuns();
                window.location.href = '/payroll/payroll-run-management';
            } else {
                const error = await response.json();
                showAlert(error.error || `Failed to ${selectedPayrollRun ? 'update' : 'create'} payroll run`, 'danger');
            }
        } catch (error) {
            showAlert(`Failed to ${selectedPayrollRun ? 'update' : 'create'} payroll run`, 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const filteredIncludedEmployees = useMemo(() => {
        if (!verificationData?.successful_employees) return [];
        if (!includeSearchTerm.trim()) return verificationData.successful_employees;

        const search = includeSearchTerm.toLowerCase().trim();
        return verificationData.successful_employees.filter(emp =>
            emp.employee_full_name?.toLowerCase().includes(search) ||
            emp.employee_id?.toLowerCase().includes(search)
        );
    }, [verificationData?.successful_employees, includeSearchTerm]);

    const filteredExcludedEmployees = useMemo(() => {
        if (!verificationData?.unsuccessful_employees) return [];
        if (!excludeSearchTerm.trim()) return verificationData.unsuccessful_employees;

        const search = excludeSearchTerm.toLowerCase().trim();
        return verificationData.unsuccessful_employees.filter(emp =>
            emp.employee_full_name?.toLowerCase().includes(search) ||
            emp.employee_id?.toLowerCase().includes(search)
        );
    }, [verificationData?.unsuccessful_employees, excludeSearchTerm]);

    const handleExport = async () => {
        if (!exportPayrollRun || exportLocations.length === 0) {
            showAlert('Please select at least one location', 'warning');
            return;
        }

        try {
            setExporting(true);

            const params = new URLSearchParams({
                type: exportFormat,
                company: exportPayrollRun.company.toString(),
                locations: exportLocations.join(','),
                payroll_run: exportPayrollRun.id.toString()
            });

            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-runs/export-payroll/?${params}`, {
                method: 'GET',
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
                let filename = `payroll_export_${exportPayrollRun.run_name}_${new Date().toISOString().split('T')[0]}.${exportFormat === 'excel' ? 'xlsx' : exportFormat}`;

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

                showAlert('Export completed successfully', 'success');
                setShowExportModal(false);
                setExportLocations([]);
                setExportFormat('excel');
                setExportPayrollRun(null);
            } else {
                const error = await response.json();
                showAlert(error.error || 'Export failed', 'danger');
            }
        } catch (error) {
            // console.error('Error exporting:', error);
            showAlert('Export failed', 'danger');
        } finally {
            setExporting(false);
        }
    };

    const getAvailableExportLocations = () => {
        if (!exportPayrollRun) return [];

        // Get locations that the payroll run was created with
        let payrollRunLocationIds = [];
        if (Array.isArray(exportPayrollRun.location)) {
            payrollRunLocationIds = exportPayrollRun.location.map(loc => loc.toString());
        } else if (exportPayrollRun.location) {
            payrollRunLocationIds = [exportPayrollRun.location.toString()];
        }

        // Filter locations to only show those that the payroll run was created with
        return locations.filter(location =>
            payrollRunLocationIds.includes(location.id.toString()) &&
            !exportLocations.includes(location.id.toString())
        );
    };

    // Validation function for working days equation
    const validateWorkingDaysEquation = (recordId, updatedData = {}) => {
        const record = excelData.find(r => r.id === recordId);
        if (!record) return true;

        // Get current or updated values
        const totalWorkingDays = updatedData.total_working_days !== undefined
            ? parseFloat(updatedData.total_working_days) || 0
            : parseFloat(record.total_working_days) || 0;

        const daysPresent = updatedData.days_present !== undefined
            ? parseFloat(updatedData.days_present) || 0
            : parseFloat(record.days_present) || 0;

        const daysHalfDay = updatedData.days_half_day !== undefined
            ? parseFloat(updatedData.days_half_day) || 0
            : parseFloat(record.days_half_day) || 0;

        const daysLate = updatedData.days_late !== undefined
            ? parseFloat(updatedData.days_late) || 0
            : parseFloat(record.days_late) || 0;

        // NEW EQUATION: Work Days = Present + Half Day + Late
        const calculatedWorkDays = daysPresent + daysHalfDay + daysLate;
        const isValidWorkDays = Math.abs(totalWorkingDays - calculatedWorkDays) < 0.01;

        return {
            isValid: isValidWorkDays,
            totalWorkingDays,
            calculatedWorkDays,
            daysPresent,
            daysHalfDay,
            daysLate,
            isValidWorkDays
        };
    };

    // Enhanced validation function that only checks total days equation
    const validateAttendanceAndLeaveEquation = (recordId, updatedData = {}) => {
        const record = excelData.find(r => r.id === recordId);
        if (!record) return { isValid: true };

        // Get current or updated values
        const totalDaysInMonth = updatedData.total_days_in_the_month !== undefined
            ? parseFloat(updatedData.total_days_in_the_month) || 0
            : parseFloat(record.total_days_in_the_month) || 0;

        const totalWorkingDays = updatedData.total_working_days !== undefined
            ? parseFloat(updatedData.total_working_days) || 0
            : parseFloat(record.total_working_days) || 0;

        const daysAbsent = updatedData.days_absent !== undefined
            ? parseFloat(updatedData.days_absent) || 0
            : parseFloat(record.days_absent) || 0;

        // Calculate total leave
        const leaveData = updatedData.leave || record.leave || {};
        const totalLeave = Object.values(leaveData).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);

        // Calculate holidays
        const weeklyHolidays = parseFloat(record.weekly_holidays) || 0;
        const specialHolidays = parseFloat(record.special_holidays) || 0;
        const totalHolidays = weeklyHolidays + specialHolidays;

        // Total Days = Work Days + Absent + Leave + Holiday
        const calculatedTotalDays = totalWorkingDays + daysAbsent + totalLeave + totalHolidays;
        const isValidTotalDays = Math.abs(totalDaysInMonth - calculatedTotalDays) < 0.01;

        return {
            isValid: isValidTotalDays,
            totalWorkingDays,
            totalDaysInMonth,
            calculatedTotalDays,
            isValidTotalDays
        };
    };

    // Update validation errors state with enhanced validation
    const updateValidationErrorsEnhanced = (recordId, field, value, additionalData = {}) => {
        const updatedData = { [field]: value, ...additionalData };
        const validation = validateAttendanceAndLeaveEquation(recordId, updatedData);

        setValidationErrors(prev => {
            const newErrors = { ...prev };

            // Clear all validation errors for this record first
            const keysToDelete = Object.keys(newErrors).filter(key => key.startsWith(`${recordId}_`));
            keysToDelete.forEach(key => delete newErrors[key]);

            if (!validation.isValid) {
                // Only check total days validation
                if (!validation.isValidTotalDays) {
                    const errorMessage = `Total Days (${validation.totalDaysInMonth}) ≠ Work + Absent + Leave + Holiday (${validation.calculatedTotalDays})`;
                    // Only highlight Total Days field
                    newErrors[`${recordId}_total_days`] = errorMessage;
                }
            }

            return newErrors;
        });

        return validation.isValid;
    };

    const calculatePayroll = async (payrollRunId, customCalculationData = null) => {
        if (!uiPermissions.canGenerate) {
            showAlert('You do not have permission to calculate payroll', 'warning');
            return;
        }

        try {
            setCalculating(true);

            // Use custom calculation data if provided, otherwise use current state
            const dataToSend = customCalculationData || calculationData;

            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-runs/${payrollRunId}/calculate/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(dataToSend)
            });

            if (response.ok) {
                const result = await response.json();
                showAlert('Payroll calculated successfully', 'success');

                // Load calculation results into Excel view
                await loadCalculationResults(payrollRunId);
                const payrollRun = payrollRuns.find(run => run.id === payrollRunId);
                setCurrentPayrollRun(payrollRun);
                setCurrentView('excel');
                fetchPayrollRuns();
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to calculate payroll', 'danger');
            }
        } catch (error) {
            // console.error('Error calculating payroll:', error);
            showAlert('Failed to calculate payroll', 'danger');
        } finally {
            setCalculating(false);
            setShowCalculationModal(false);
            setShowConfirmModal(false);
        }
    };

    // Fetch employee disbursement status
    const fetchEmployeeDisbursementStatus = async (payrollRunId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-runs/fetch-payroll-employees/?id=${payrollRunId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                // Convert to a map of employee_id -> is_paid status
                const statusMap = {};
                Object.keys(data).forEach(employeeId => {
                    statusMap[employeeId] = data[employeeId].is_paid;
                });
                setEmployeeDisbursementStatus(statusMap);
            }
        } catch (error) {
            console.error('Error fetching disbursement status:', error);
        }
    };

    const loadCalculationResults = async (payrollRunId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-records/fetch-all/?payroll_run_id=${payrollRunId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setExcelData(data || []);

                // IMPORTANT: Deep clone to avoid reference issues
                setOriginalExcelData(JSON.parse(JSON.stringify(data || [])));

                setHasExcelChanges(false);
                console.log(`Loaded ${data.length} records and set original data`);

                // Fetch disbursement status after loading records
                await fetchEmployeeDisbursementStatus(payrollRunId);
            }
        } catch (error) {
            console.error('Error loading calculation results:', error);
        }
    };

    const updatePayrollRun = async (payrollRunId, updateData) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update payroll runs', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-runs/${payrollRunId}/update/`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(updateData)
            });

            if (response.ok) {
                showAlert('Payroll run updated successfully', 'success');
                fetchPayrollRuns();
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to update payroll run', 'danger');
            }
        } catch (error) {
            // console.error('Error updating payroll run:', error);
            showAlert('Failed to update payroll run', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const deletePayrollRun = async (payrollRunId) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete payroll runs', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-runs/${payrollRunId}/delete/`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                showAlert('Payroll run deleted successfully', 'success');
                fetchPayrollRuns();
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to delete payroll run', 'danger');
            }
        } catch (error) {
            // console.error('Error deleting payroll run:', error);
            showAlert('Failed to delete payroll run', 'danger');
        } finally {
            setSubmitting(false);
            setShowConfirmModal(false);
        }
    };

    const approvePayroll = async (payrollRunId) => {
        if (!uiPermissions.canApprove) {
            showAlert('You do not have permission to approve payroll', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const username = localStorage.getItem('username') || localStorage.getItem('user_name') || 'CURRENT_USER';

            const approverData = {
                approved_by: username,
                approval_notes: 'Approved via system'
            };

            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-runs/${payrollRunId}/approve/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(approverData)
            });

            if (response.ok) {
                showAlert('Payroll approved successfully', 'success');
                fetchPayrollRuns();
                // Update current payroll run if in excel view
                if (currentView === 'excel' && currentPayrollRun?.id === payrollRunId) {
                    const updatedRun = { ...currentPayrollRun, status: 'APPROVED' };
                    setCurrentPayrollRun(updatedRun);
                }
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to approve payroll', 'danger');
            }
        } catch (error) {
            // console.error('Error approving payroll:', error);
            showAlert('Failed to approve payroll', 'danger');
        } finally {
            setSubmitting(false);
            setShowConfirmModal(false);
        }
    };

    const finalizePayroll = async (payrollRunId) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to finalize payroll', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-runs/${payrollRunId}/finalize/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                showAlert('Payroll finalized successfully', 'success');
                fetchPayrollRuns();
                // Update current payroll run if in excel view
                if (currentView === 'excel' && currentPayrollRun?.id === payrollRunId) {
                    const updatedRun = { ...currentPayrollRun, status: 'FINALIZED' };
                    setCurrentPayrollRun(updatedRun);
                }
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to finalize payroll', 'danger');
            }
        } catch (error) {
            // console.error('Error finalizing payroll:', error);
            showAlert('Failed to finalize payroll', 'danger');
        } finally {
            setSubmitting(false);
            setShowConfirmModal(false);
        }
    };

    const markAsPaid = async (payrollRunId, employeeIds = null, sendIndividualNotifications = false) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to mark payroll as paid', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            setIsDisbursing(true);

            // Build request body
            const requestBody = {
                payment_date: new Date().toISOString().split('T')[0],
                send_emails: sendIndividualNotifications
            };

            // Add employee_ids only if provided (for individual/batch disbursement)
            if (employeeIds && employeeIds.length > 0) {
                requestBody.employee_ids = employeeIds;
            }

            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-runs/${payrollRunId}/mark-paid/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(requestBody)
            });

            if (response.ok) {
                const result = await response.json();
                showAlert(result.message || 'Payroll marked as paid successfully', 'success');

                // Refresh disbursement status
                await fetchEmployeeDisbursementStatus(payrollRunId);

                // Clear selection
                setSelectedEmployeesForDisbursement([]);

                // Refresh payroll runs list
                fetchPayrollRuns();

                // Update current payroll run if needed
                if (currentView === 'excel' && currentPayrollRun?.id === payrollRunId) {
                    // Check if all employees are now paid
                    const allPaid = excelData.every(record =>
                        employeeDisbursementStatus[record.employee_id] ||
                        (employeeIds && employeeIds.includes(record.employee_id))
                    );

                    if (allPaid && !employeeIds) {
                        const updatedRun = { ...currentPayrollRun, status: 'PAID' };
                        setCurrentPayrollRun(updatedRun);
                    }
                }
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to mark payroll as paid', 'danger');
            }
        } catch (error) {
            console.error('Error marking payroll as paid:', error);
            showAlert('Failed to mark payroll as paid', 'danger');
        } finally {
            setSubmitting(false);
            setIsDisbursing(false);
            setShowConfirmModal(false);
        }
    };

    const handleDisbursementCheckbox = (employeeId) => {
        // Validate employee ID
        if (!employeeId) {
            console.warn('Invalid employee ID:', employeeId);
            return;
        }

        // Convert to string for consistent comparison
        const employeeIdStr = employeeId.toString();

        // If already paid (is_paid: true), do nothing (cannot uncheck)
        if (employeeDisbursementStatus[employeeId] === true) {
            showAlert('This employee has already been paid', 'info');
            return;
        }

        // Toggle selection for employees with is_paid: false
        setSelectedEmployeesForDisbursement(prev => {
            // Ensure all IDs in the array are strings for comparison
            const prevStrings = prev.map(id => id?.toString()).filter(Boolean);

            if (prevStrings.includes(employeeIdStr)) {
                // Remove from selection
                return prev.filter(id => id?.toString() !== employeeIdStr);
            } else {
                // Add to selection
                return [...prev, employeeId];
            }
        });
    };

    const handleDisbursementSave = async () => {
        if (searchTerm && searchTerm.trim() !== '') {
            showAlert('Please clear the search filter before disbursing', 'warning');
            return;
        }

        if (selectedEmployeesForDisbursement.length === 0) {
            showAlert('Please select at least one employee to disburse', 'warning');
            return;
        }

        // Filter to only include employees with is_paid: false (not yet paid)
        const eligibleEmployees = selectedEmployeesForDisbursement.filter(
            employeeId => employeeDisbursementStatus[employeeId] !== true
        );

        if (eligibleEmployees.length === 0) {
            showAlert('All selected employees have already been paid', 'warning');
            return;
        }

        // Show the confirmation modal instead of window.confirm
        setShowDisbursementModal(true);
    };

    const confirmDisbursement = async () => {
        // Filter to only include employees with is_paid: false (not yet paid)
        const eligibleEmployees = selectedEmployeesForDisbursement.filter(
            employeeId => employeeDisbursementStatus[employeeId] !== true
        );

        // Close modal and process disbursement
        setShowDisbursementModal(false);

        // Call API with only eligible employees (is_paid: false)
        await markAsPaid(currentPayrollRun.id, eligibleEmployees, true);
    };

    const getEmployeeDetailsById = (employeeId) => {
        const record = sortedAndFilteredExcelData.find(r =>
            (r.employee_id_display || r.employee_id) === employeeId
        );

        if (!record) return null;

        return {
            id: employeeId,
            name: record.employee_name || 'Unknown',
            designation: record.employee_designation || '-',
            netSalary: record.net_salary || 0,
            isPaid: employeeDisbursementStatus[employeeId] === true
        };
    };

    const handleSelectAllUnpaidForDisbursement = () => {
        // Get all employees who are not paid (is_paid: false)
        const unpaidEmployees = sortedAndFilteredExcelData
            .filter(record => {
                const empId = record.employee_id_display || record.employee_id;
                return empId && employeeDisbursementStatus[empId] !== true;
            })
            .map(record => record.employee_id_display || record.employee_id);

        if (unpaidEmployees.length === 0) {
            showAlert('All employees have been paid', 'info');
            return;
        }

        setSelectedEmployeesForDisbursement(unpaidEmployees);
        showAlert(`Selected ${unpaidEmployees.length} unpaid employee(s) for disbursement`, 'success');
    };

    const handleDeselectAllForDisbursement = () => {
        setSelectedEmployeesForDisbursement([]);
        showAlert('All selections cleared', 'info');
    };

    const fetchPayrollSummary = async (payrollRunId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-runs/${payrollRunId}/summary/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setPayrollSummary(data);
                setShowSummaryModal(true);
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to fetch payroll summary', 'danger');
            }
        } catch (error) {
            // console.error('Error fetching payroll summary:', error);
            showAlert('Failed to fetch payroll summary', 'danger');
        }
    };

    // ==================== HELPER FUNCTIONS ====================

    const resetForm = () => {
        setFormData({
            company: '',
            pay_period: '',
            run_name: '',
            notes: '',
            location: []
        });
        setSelectedPayrollRun(null);
    };

    const handleFilterChange = (e) => {
        const { name, value } = e.target;

        if (name === 'companyId') {
            // Clear location filters when company changes
            setFilters(prev => ({
                ...prev,
                [name]: value,
                locationIds: []
            }));
        } else {
            setFilters(prev => ({
                ...prev,
                [name]: value
            }));
        }
    };

    const handleFormChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleCalculationChange = (e) => {
        const { name, value, type, checked } = e.target;
        setCalculationData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    // Helper function to get subcategory value (returns 0 if not exists)
    const getSubcategoryValue = (record, category, subcategory) => {
        if (!record[category] || typeof record[category] !== 'object') return 0;
        return parseFloat(record[category][subcategory] || 0);
    };


    const getLeaveValue = (record, leaveType) => {
        if (!record.leave || typeof record.leave !== 'object') return 0;
        return parseFloat(record.leave[leaveType] || 0);
    };

    const getSubcategoryKeys = (data, category) => {
        const keys = new Set();
        data.forEach(record => {
            if (record[category] && typeof record[category] === 'object') {
                Object.keys(record[category]).forEach(key => keys.add(key));
            }
        });
        return Array.from(keys).sort();
    };

    // Helper function for calculating total income
    const calculateTotalIncome = (record) => {
        const grossSalary = parseFloat(record.gross_salary) || 0;
        const attendanceDeductions = Object.values(record.attendance_deductions || {}).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);
        return grossSalary - attendanceDeductions;
    };

    // Helper function to get advance/loan totals (always show)
    const getAdvanceTotal = (record) => {
        return Object.values(record.advance_deductions || {}).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);
    };

    const getLoanTotal = (record) => {
        return Object.values(record.loan_deductions || {}).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);
    };

    // Helper function to calculate work days equation (keeping for backward compatibility)
    const validateWorkDaysEquation = (record) => {
        const validation = validateAttendanceAndLeaveEquation(record.id);
        return validation.isValidWorkDays;
    };

    // Helper function to ensure a record has all subcategory keys with default values
    const ensureSubcategoryStructure = (record, category, allKeys) => {
        if (!record[category] || typeof record[category] !== 'object') {
            record[category] = {};
        }

        allKeys.forEach(key => {
            if (!(key in record[category])) {
                record[category][key] = 0;
            }
        });

        return record[category];
    };

    // Helper function to show outstanding items modal
    const handleShowOutstandingItems = (record) => {
        setSelectedOutstandingItems(record.outstanding_items || []);
        setSelectedEmployeeForOutstanding(record.employee_name);
        setShowOutstandingModal(true);
    };

    // Add debounce utility function at the top of the file (after imports)
    const debounce = (func, wait) => {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    };

    // Optimized version of handleExcelDataUpdateEnhanced
    const handleExcelDataUpdateEnhanced = (recordId, field, value, subcategory = null) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update payroll records', 'warning');
            return;
        }

        // Track that this record has been edited
        setEditedRecords(prev => new Set(prev).add(recordId));

        // Handle direct field updates (including remarks)
        if (field === 'remarks') {
            setExcelData(prev => {
                return prev.map(record => {
                    if (record.id === recordId) {
                        return { ...record, remarks: value };
                    }
                    return record;
                });
            });
            setHasExcelChanges(true);
            return;
        }

        // For leave subcategory updates
        if (field === 'leave' && subcategory) {
            const currentRecord = excelData.find(r => r.id === recordId);
            if (!currentRecord) return;

            setExcelData(prev => {
                return prev.map(record => {
                    if (record.id === recordId) {
                        const updatedRecord = { ...record };
                        if (!updatedRecord.leave || typeof updatedRecord.leave !== 'object') {
                            updatedRecord.leave = {};
                        }
                        updatedRecord.leave[subcategory] = parseFloat(value) || 0;
                        return updatedRecord;
                    }
                    return record;
                });
            });

            const currentLeave = currentRecord.leave || {};
            const updatedLeaveData = { ...currentLeave, [subcategory]: parseFloat(value) || 0 };
            updateValidationErrorsEnhanced(recordId, 'leave', updatedLeaveData);
            setHasExcelChanges(true);
            return;
        }

        // Handle outstanding_deductions_for_current_month updates
        if (field === 'outstanding_deductions_for_current_month' && subcategory) {
            setExcelData(prev => {
                return prev.map(record => {
                    if (record.id === recordId) {
                        const updatedRecord = { ...record };
                        if (!updatedRecord.outstanding_deductions_for_current_month || typeof updatedRecord.outstanding_deductions_for_current_month !== 'object') {
                            updatedRecord.outstanding_deductions_for_current_month = {};
                        }
                        updatedRecord.outstanding_deductions_for_current_month[subcategory] = parseFloat(value) || 0;
                        return updatedRecord;
                    }
                    return record;
                });
            });
            setHasExcelChanges(true);
            return;
        }

        // Get current record to calculate new total_working_days
        const currentRecord = excelData.find(r => r.id === recordId);
        if (!currentRecord) return;

        // Track if this is an attendance field change vs deduction field change
        const isAttendanceFieldChange = ['days_present', 'days_absent', 'days_on_leave', 'days_half_day', 'days_late'].includes(field);
        const isAttendanceDeductionChange = field === 'attendance_deductions' &&
            (subcategory === 'Absent Deduction' || subcategory === 'Late Deduction');

        // Calculate new total_working_days BEFORE updating state
        let calculatedWorkingDays = currentRecord.total_working_days;
        if (['days_present', 'days_half_day', 'days_late'].includes(field)) {
            const daysPresent = field === 'days_present' ? (parseFloat(value) || 0) : (parseFloat(currentRecord.days_present) || 0);
            const daysHalfDay = field === 'days_half_day' ? (parseFloat(value) || 0) : (parseFloat(currentRecord.days_half_day) || 0);
            const daysLate = field === 'days_late' ? (parseFloat(value) || 0) : (parseFloat(currentRecord.days_late) || 0);

            calculatedWorkingDays = daysPresent + daysHalfDay + daysLate;
        }

        // Update state with new values including calculated total_working_days
        setExcelData(prev => {
            return prev.map(record => {
                if (record.id === recordId) {
                    const updatedRecord = { ...record };

                    // Update the field first
                    if (subcategory) {
                        if (!updatedRecord[field] || typeof updatedRecord[field] !== 'object') {
                            updatedRecord[field] = {};
                        }
                        updatedRecord[field][subcategory] = parseFloat(value) || 0;
                    } else {
                        updatedRecord[field] = parseFloat(value) || 0;
                    }

                    // Set the calculated total_working_days
                    if (['days_present', 'days_half_day', 'days_late'].includes(field)) {
                        updatedRecord.total_working_days = calculatedWorkingDays;
                    }

                    return updatedRecord;
                }
                return record;
            });
        });

        setHasExcelChanges(true);

        // NOW trigger validation with the calculated working days
        if (['days_present', 'days_half_day', 'days_late', 'days_absent', 'total_days_in_the_month'].includes(field)) {
            // Pass the calculated total_working_days to validation
            const updatedData = { [field]: value };
            if (['days_present', 'days_half_day', 'days_late'].includes(field)) {
                updatedData.total_working_days = calculatedWorkingDays;
            }
            updateValidationErrorsEnhanced(recordId, field, value, updatedData);
        }

        // Debounced calculation for complex calculations
        debouncedCalculateRecordEnhanced(recordId, field, value, subcategory, isAttendanceFieldChange, isAttendanceDeductionChange);
    };

    // Create debounced calculation function
    const debouncedCalculateRecordEnhanced = useMemo(() => debounce((recordId, field, value, subcategory, isAttendanceFieldChange, isAttendanceDeductionChange) => {
        setExcelData(prev => {
            return prev.map(record => {
                if (record.id === recordId) {
                    const updatedRecord = { ...record };

                    // Field value is already updated in the immediate update above
                    // NO NEED to recalculate total_working_days here - it's done synchronously above

                    // ATTENDANCE DEDUCTION LOGIC
                    if (isAttendanceFieldChange && !isAttendanceDeductionChange) {
                        // If attendance fields changed, recalculate deductions
                        const baseSalary = parseFloat(updatedRecord.base_salary) || 0;
                        const daysAbsent = parseFloat(updatedRecord.days_absent) || 0;
                        const daysLate = parseFloat(updatedRecord.days_late) || 0;

                        const companyPayrollSettings = payrollSettings.find(ps => ps.company === currentPayrollRun?.company);

                        let absentDeduction = 0;
                        let lateDeduction = 0;

                        if (companyPayrollSettings) {
                            let totalWorkingDaysInCurrentMonth;
                            if (companyPayrollSettings.use_fixed_30_days) {
                                totalWorkingDaysInCurrentMonth = 30;
                            } else {
                                totalWorkingDaysInCurrentMonth = parseFloat(updatedRecord.total_days_in_the_month) || 30;
                            }

                            const salaryPerDayThisMonth = totalWorkingDaysInCurrentMonth > 0
                                ? Math.round(baseSalary / totalWorkingDaysInCurrentMonth)
                                : 0;

                            absentDeduction = daysAbsent > 0 ? Math.round(salaryPerDayThisMonth * daysAbsent) : 0;

                            if (daysLate > 0 && companyPayrollSettings.allow_late_penalty) {
                                const lateDaysThreshold = parseFloat(companyPayrollSettings.late_days_threshold) || 1;
                                const lateDaysAmount = parseFloat(companyPayrollSettings.late_days_amount) || 1;
                                const latePenaltyPercentage = parseFloat(companyPayrollSettings.late_penalty_percentage) || 100;

                                const penaltyDays = Math.floor(daysLate / lateDaysThreshold);

                                if (penaltyDays > 0) {
                                    const penaltyPerDay = salaryPerDayThisMonth * lateDaysAmount * (latePenaltyPercentage / 100);
                                    lateDeduction = Math.round(penaltyPerDay * penaltyDays);
                                } else {
                                    lateDeduction = 0;
                                }
                            }
                        }

                        if (!updatedRecord.attendance_deductions) {
                            updatedRecord.attendance_deductions = {};
                        }
                        updatedRecord.attendance_deductions['Absent Deduction'] = absentDeduction;
                        updatedRecord.attendance_deductions['Late Deduction'] = lateDeduction;
                    }

                    // Recalculate totals for allowance categories
                    if (['allowances', 'overtime', 'bonuses', 'remaining_amount_after_company_tax_policy'].includes(field)) {
                        const allowancesTotal = Object.values(updatedRecord.allowances || {}).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);
                        const overtimeTotal = Object.values(updatedRecord.overtime || {}).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);
                        const bonusesTotal = Object.values(updatedRecord.bonuses || {}).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);
                        const remainingTaxTotal = Object.values(updatedRecord.remaining_amount_after_company_tax_policy || {}).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);

                        updatedRecord.total_allowances = allowancesTotal + overtimeTotal + bonusesTotal + remainingTaxTotal;
                    }

                    // Recalculate totals for deduction categories
                    if (['regular_deductions', 'tax_deductions', 'loan_deductions', 'advance_deductions', 'outstanding_deductions', 'attendance_deductions'].includes(field) || isAttendanceFieldChange) {
                        const regularTotal = Object.values(updatedRecord.regular_deductions || {}).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);
                        const taxTotal = Object.values(updatedRecord.tax_deductions || {}).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);
                        const loanTotal = Object.values(updatedRecord.loan_deductions || {}).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);
                        const advanceTotal = Object.values(updatedRecord.advance_deductions || {}).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);
                        const attendanceTotal = Object.values(updatedRecord.attendance_deductions || {}).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);
                        const outstandingTotal = Object.values(updatedRecord.outstanding_deductions || {}).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);

                        updatedRecord.total_deductions = regularTotal + taxTotal + loanTotal + advanceTotal + attendanceTotal + outstandingTotal;
                    }

                    // Recalculate salary components
                    if (['base_salary', 'total_allowances', 'total_deductions', 'days_present', 'days_absent', 'days_on_leave', 'days_half_day', 'days_late'].includes(field) || subcategory || isAttendanceFieldChange) {
                        const baseSalary = parseFloat(updatedRecord.base_salary) || 0;
                        const totalAllowances = parseFloat(updatedRecord.total_allowances) || 0;
                        const totalDeductions = parseFloat(updatedRecord.total_deductions) || 0;

                        updatedRecord.gross_salary = baseSalary + totalAllowances;
                        updatedRecord.net_salary = updatedRecord.gross_salary - totalDeductions;

                        updatedRecord.gross_salary = Math.round(updatedRecord.gross_salary * 100) / 100;
                        updatedRecord.net_salary = Math.round(updatedRecord.net_salary * 100) / 100;

                        updatedRecord.gross_salary = Math.max(0, updatedRecord.gross_salary);
                        updatedRecord.net_salary = Math.max(0, updatedRecord.net_salary);
                    }

                    return updatedRecord;
                }
                return record;
            });
        });
    }, 300), [payrollSettings, currentPayrollRun?.company]);

    const saveExcelChanges = async () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update payroll records', 'warning');
            return;
        }

        // Check for validation errors
        const hasValidationErrors = Object.keys(validationErrors).length > 0;
        if (hasValidationErrors) {
            showAlert('Please fix validation errors before saving. Check the working days equation for highlighted fields.', 'danger');
            return;
        }

        try {
            setSubmitting(true);

            // Only send records that have been edited
            const changedRecords = excelData.filter(record => editedRecords.has(record.id));

            if (changedRecords.length === 0) {
                showAlert('No changes to save', 'info');
                return;
            }

            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-records/update/`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify({
                    payroll_records: changedRecords, // Only changed rows
                }),
            });

            if (!response.ok) {
                const errorData = await response.json();

                if (errorData.failed_updates && Array.isArray(errorData.failed_updates)) {
                    setUpdateErrorData(errorData);
                    setShowUpdateErrorModal(true);

                    showAlert(
                        `${errorData.successful_updates || 0} records updated successfully. ${errorData.failed_updates.length} records failed. Check error details for more information.`,
                        errorData.successful_updates > 0 ? 'warning' : 'danger'
                    );
                } else {
                    throw new Error(errorData.error || 'Failed to save changes');
                }
            } else {
                const updatedRecords = await response.json();
                await loadCalculationResults(currentPayrollRun.id);

                showAlert(
                    `${changedRecords.length} payroll record${changedRecords.length > 1 ? 's' : ''} updated successfully`,
                    'success'
                );

                setHasExcelChanges(false);
                setValidationErrors({});
                setEditedRecords(new Set());
            }

        } catch (error) {
            showAlert(error.message || 'Failed to save changes', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleConfirmAction = (action, payrollRun, fromCalculationModal = false) => {
        setConfirmAction(action);
        setSelectedPayrollRun(payrollRun);

        // If coming from calculation modal, close it first
        if (fromCalculationModal) {
            setShowCalculationModal(false);
            setCameFromCalculationModal(true);
        }

        setShowConfirmModal(true);
    };

    // Add a new function to handle confirmation modal cancel
    const handleConfirmCancel = () => {
        setShowConfirmModal(false);

        // If we came from calculation modal, reopen it
        if (cameFromCalculationModal && confirmAction?.type === 'calculate') {
            setCameFromCalculationModal(false);
            setShowCalculationModal(true);
        }

        // Reset states
        setConfirmAction(null);
        setSelectedPayrollRun(null);
    };

    const executeConfirmAction = () => {
        if (!confirmAction || !selectedPayrollRun) return;

        // Reset the flag since we're proceeding
        setCameFromCalculationModal(false);

        switch (confirmAction.type) {
            case 'calculate':
                calculatePayroll(selectedPayrollRun.id, confirmAction.updatedCalculationData);
                break;
            case 'approve':
                approvePayroll(selectedPayrollRun.id);
                break;
            case 'finalize':
                finalizePayroll(selectedPayrollRun.id);
                break;
            case 'markPaid':
                // Check if employee IDs were provided for individual/batch disbursement
                const employeeIds = confirmAction.employeeIds || null;
                markAsPaid(selectedPayrollRun.id, employeeIds, true);
                break;
            case 'delete':
                deletePayrollRun(selectedPayrollRun.id);
                break;
            default:
                setShowConfirmModal(false);
        }
    };

    const goBackToList = () => {
        if (hasExcelChanges) {
            setShowBackConfirmAlert(true);
        } else {
            setCurrentView('list');
            setCurrentPayrollRun(null);
            setExcelData([]);
            setOriginalExcelData([]);
            setHasExcelChanges(false);
            setSearchTerm(''); // Add this line
            fetchPayrollRuns();
        }
    };

    // Add function to handle back confirmation
    const handleBackConfirmation = (confirmed) => {
        setShowBackConfirmAlert(false);
        if (confirmed) {
            setCurrentView('list');
            setCurrentPayrollRun(null);
            setExcelData([]);
            setOriginalExcelData([]);
            setHasExcelChanges(false);
            setValidationErrors({});
            setSearchTerm(''); // Add this line
            fetchPayrollRuns();
        }
    };

    const getStatusColor = (status) => {
        const statusColors = {
            'DRAFT': 'secondary',
            'PROCESSING': 'warning',
            'CALCULATED': 'info',
            'APPROVED': 'primary',
            'FINALIZED': 'success',
            'PAID': 'success',
            'CANCELLED': 'danger'
        };
        return statusColors[status] || 'secondary';
    };

    const formatCurrency = (amount) => {
        // if (!amount) return '৳0.00';
        // return `৳${parseFloat(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

        if (amount === null || amount === undefined || amount === '') return '৳0';
        const num = parseFloat(amount);
        if (isNaN(num)) return '৳0';
        return `৳${new Intl.NumberFormat('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(num)}`;
    };

    const formatUpdateCurrency = (amount) => {
        if (amount === null || amount === undefined || amount === '') return '0';
        const num = parseFloat(amount);
        if (isNaN(num)) return '0';
        return `${new Intl.NumberFormat('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(num)}`;
    };



    // Calculate totals for footer
    const calculateTotalsEnhanced = () => {
        return sortedAndFilteredExcelData.reduce((totals, record) => {
            // Calculate subcategory totals dynamically with non-negative values
            const allowancesTotal = Object.values(record.allowances || {}).reduce((sum, val) => sum + Math.max(0, parseFloat(val) || 0), 0);
            const overtimeTotal = Object.values(record.overtime || {}).reduce((sum, val) => sum + Math.max(0, parseFloat(val) || 0), 0);
            const bonusesTotal = Object.values(record.bonuses || {}).reduce((sum, val) => sum + Math.max(0, parseFloat(val) || 0), 0);
            const remainingTaxTotal = Object.values(record.remaining_amount_after_company_tax_policy || {}).reduce((sum, val) => sum + Math.max(0, parseFloat(val) || 0), 0);

            const regularDeductionsTotal = Object.values(record.regular_deductions || {}).reduce((sum, val) => sum + Math.max(0, parseFloat(val) || 0), 0);
            const taxDeductionsTotal = Object.values(record.tax_deductions || {}).reduce((sum, val) => sum + Math.max(0, parseFloat(val) || 0), 0);
            const loanDeductionsTotal = Object.values(record.loan_deductions || {}).reduce((sum, val) => sum + Math.max(0, parseFloat(val) || 0), 0);
            const advanceDeductionsTotal = Object.values(record.advance_deductions || {}).reduce((sum, val) => sum + Math.max(0, parseFloat(val) || 0), 0);
            const outstandingDeductionsTotal = Object.values(record.outstanding_deductions || {}).reduce((sum, val) => sum + Math.max(0, parseFloat(val) || 0), 0);

            // Attendance deductions
            // Attendance deductions
            const absentDeduction = Math.max(0, getSubcategoryValue(record, 'attendance_deductions', 'Absent Deduction') || 0);
            const lateDeduction = Math.max(0, getSubcategoryValue(record, 'attendance_deductions', 'Late Deduction') || 0); // Changed from 'Late Penalty' to 'Late Deduction'
            const attendanceDeductionsTotal = absentDeduction + lateDeduction;

            // Outstanding this month
            const outstandingThisMonthTotal = Object.values(record.outstanding_deductions_for_current_month || {}).reduce((sum, val) => sum + Math.max(0, parseFloat(val) || 0), 0);

            const totalBenefits = allowancesTotal + overtimeTotal + bonusesTotal + remainingTaxTotal;
            const totalOtherDeductions = regularDeductionsTotal + taxDeductionsTotal + loanDeductionsTotal + advanceDeductionsTotal + outstandingDeductionsTotal;

            // Calculate total income (gross pay - attendance deductions)
            const grossPay = Math.max(0, parseFloat(record.gross_salary) || 0);
            const totalIncomeForRecord = Math.max(0, grossPay - attendanceDeductionsTotal);

            return {
                totalGross: totals.totalGross + grossPay,
                totalNet: totals.totalNet + Math.max(0, parseFloat(record.net_salary) || 0),
                totalBenefits: totals.totalBenefits + totalBenefits,
                totalAllowances: totals.totalAllowances + allowancesTotal,
                totalOvertime: totals.totalOvertime + overtimeTotal,
                totalBonuses: totals.totalBonuses + bonusesTotal,
                totalRemainingTax: totals.totalRemainingTax + remainingTaxTotal,
                totalAttendanceDeductions: totals.totalAttendanceDeductions + attendanceDeductionsTotal,
                totalAbsentDeductions: totals.totalAbsentDeductions + absentDeduction,
                totalLateDeductions: totals.totalLateDeductions + lateDeduction,
                totalIncome: totals.totalIncome + totalIncomeForRecord,
                totalRegularDeductions: totals.totalRegularDeductions + regularDeductionsTotal,
                totalTaxDeductions: totals.totalTaxDeductions + taxDeductionsTotal,
                totalLoanDeductions: totals.totalLoanDeductions + loanDeductionsTotal,
                totalAdvanceDeductions: totals.totalAdvanceDeductions + advanceDeductionsTotal,
                totalOutstandingDeductions: totals.totalOutstandingDeductions + outstandingDeductionsTotal,
                totalOtherDeductions: totals.totalOtherDeductions + totalOtherDeductions,
                totalOutstandingThisMonth: totals.totalOutstandingThisMonth + outstandingThisMonthTotal,
            };
        }, {
            totalGross: 0, totalNet: 0, totalBenefits: 0, totalAllowances: 0, totalOvertime: 0,
            totalBonuses: 0, totalRemainingTax: 0, totalAttendanceDeductions: 0, totalAbsentDeductions: 0,
            totalLateDeductions: 0, totalIncome: 0, totalRegularDeductions: 0, totalTaxDeductions: 0,
            totalLoanDeductions: 0, totalAdvanceDeductions: 0, totalOutstandingDeductions: 0,
            totalOtherDeductions: 0, totalOutstandingThisMonth: 0
        });
    };

    const handleShowLineItems = (record) => {
        setSelectedRecordLineItems(record.line_items || []);
        setSelectedEmployeeName(record.employee_name);
        setShowLineItemsModal(true);
    };

    const getLocationDisplayText = (locationIds) => {
        if (!locationIds || locationIds.length === 0) return 'No locations';

        const locationNames = locationIds.map(id => {
            const location = locations.find(loc => loc.id.toString() === id.toString());
            return location ? location.location_name : `Location ${id}`;
        });

        if (locationNames.length === 1) {
            return locationNames[0];
        } else if (locationNames.length === 2) {
            return locationNames.join(', ');
        } else {
            return `${locationNames[0]} +${locationNames.length - 1} more`;
        }
    };

    // Helper function to format decimal hours to "X hours Y minutes"
    const formatOvertimeHours = (decimalHours) => {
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


    const handleLocationAdd = (locationId) => {
        if (locationId && !formData.location.includes(locationId)) {
            setFormData(prev => ({
                ...prev,
                location: [...prev.location, locationId]
            }));
        }
    };

    const handleLocationRemove = (locationId) => {
        setFormData(prev => ({
            ...prev,
            location: prev.location.filter(id => id !== locationId)
        }));
    };

    const getAvailableLocations = () => {
        return locations.filter(location =>
            formData.company &&
            location.company.toString() === formData.company.toString() &&
            !formData.location.includes(location.id.toString())
        );
    };

    const getSelectedLocations = () => {
        return formData.location.map(locationId => {
            return locations.find(loc => loc.id.toString() === locationId.toString());
        }).filter(Boolean);
    };

    // Filter data
    const filteredPayrollRuns = useMemo(() => {
        let filtered = payrollRuns;

        // First, check if there's a URL parameter filter
        if (urlFilteredRunId) {
            filtered = filtered.filter(run => run.id.toString() === urlFilteredRunId.toString());
            return filtered; // Return early if URL filter is active
        }

        // Regular filters only apply if no URL filter
        // Filter by company
        if (filters.companyId) {
            const selectedCompany = companies.find(company => company.id.toString() === filters.companyId);
            if (selectedCompany) {
                filtered = filtered.filter(run => run.company_name === selectedCompany.name);
            }
        }

        // Filter by multiple locations (client-side)
        if (filters.locationIds && filters.locationIds.length > 0) {
            filtered = filtered.filter(run => {
                if (!run.location) return false;

                let runLocationIds = [];
                if (Array.isArray(run.location)) {
                    runLocationIds = run.location.map(loc => loc.toString());
                } else {
                    runLocationIds = [run.location.toString()];
                }

                return filters.locationIds.some(filterId =>
                    runLocationIds.includes(filterId.toString())
                );
            });
        }

        // Filter by status
        if (filters.status) {
            filtered = filtered.filter(run => run.status === filters.status);
        }

        return filtered;
    }, [payrollRuns, filters, companies, urlFilteredRunId]);


    // Pagination
    const totalPages = Math.ceil(filteredPayrollRuns.length / itemsPerPage);
    const currentData = useMemo(() => {
        const start = (currentPage - 1) * itemsPerPage;
        const end = start + itemsPerPage;
        return filteredPayrollRuns.slice(start, end);
    }, [filteredPayrollRuns, currentPage, itemsPerPage]);

    // Effects
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchInitialData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchInitialData]);

    // Handle URL parameter for filtering by ID
    useEffect(() => {
        const runId = searchParams.get('id');
        if (runId) {
            setUrlFilteredRunId(runId);
        } else {
            setUrlFilteredRunId(null);
        }
    }, [searchParams]);

    // Separate useEffect to handle clearing locations when company changes
    useEffect(() => {
        // Clear locations when company changes (but keep current selections if just adding locations)
        setFormData(prev => ({
            ...prev,
            location: prev.location.filter(locationId => {
                const location = locations.find(loc => loc.id.toString() === locationId.toString());
                return location && location.company.toString() === prev.company.toString();
            })
        }));
    }, [formData.company, locations]);

    useEffect(() => {
        if (selectedPayrollRun && showCreateModal) {
            // console.log('Setting form data for edit:', selectedPayrollRun);
            setFormData({
                company: selectedPayrollRun.company.toString(),
                pay_period: selectedPayrollRun.pay_period.toString(),
                run_name: selectedPayrollRun.run_name,
                notes: selectedPayrollRun.notes || '',
                location: Array.isArray(selectedPayrollRun.location)
                    ? selectedPayrollRun.location.map(loc => loc.toString())
                    : (selectedPayrollRun.location ? [selectedPayrollRun.location.toString()] : [])
            });
        }
    }, [selectedPayrollRun, showCreateModal]);

    // Add this useEffect after the existing useEffects
    useEffect(() => {
        if (!showCalculationModal) {
            // Reset rebate-related states when modal closes
            setRebateEmployees([]);
            setRebateFilters({
                company: '',
                location: '',
                department: ''
            });
            setRebateSearchTerm('');
            setDepartments([]);

            // Reset loan skip states
            setLoanSkipEmployees([]);
            setLoanSkipSearchTerm('');

            // Reset calculationData override settings
            setCalculationData(prev => ({
                ...prev,
                override_rebate_requirement: false,
                apply_rebate_for_employees: [],
                skip_loan_for_employee: false,
                skip_loans_for_employees: []
            }));
        }
    }, [showCalculationModal]);

    // Add this useEffect after existing useEffects
    useEffect(() => {
        if (excelData.length > 0) {
            // Ensure all records have consistent subcategory structure
            const categories = [
                'allowances', 'overtime', 'bonuses', 'remaining_amount_after_company_tax_policy',
                'regular_deductions', 'tax_deductions', 'loan_deductions', 'advance_deductions',
                'attendance_deductions', 'outstanding_deductions'
            ];

            const updatedData = excelData.map(record => {
                const updatedRecord = { ...record };

                categories.forEach(category => {
                    const allKeysForCategory = getSubcategoryKeys(excelData, category);
                    ensureSubcategoryStructure(updatedRecord, category, allKeysForCategory);
                });

                return updatedRecord;
            });

            // Only update if there are differences
            const hasChanges = JSON.stringify(updatedData) !== JSON.stringify(excelData);
            if (hasChanges) {
                setExcelData(updatedData);
                setOriginalExcelData(JSON.parse(JSON.stringify(updatedData)));
            }
        }
    }, [excelData]); // Only run when data length changes (new data loaded)



    // Loading states
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Payroll Management" title="Payroll Run Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <Spinner animation="border" variant="primary" />
                                    <span className="ms-2">Checking permissions...</span>
                                </div>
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
                <PageTitle subName="Payroll Management" title="Payroll Run Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading payroll data...</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }


    // Excel View (Replace the existing Excel View section)
    if (currentView === 'excel' && currentPayrollRun) {
        const totals = calculateTotalsEnhanced();

        const isPaid = currentPayrollRun.status === 'PAID';
        const isApproved = currentPayrollRun.status === 'APPROVED';

        const columnWidths = {
            serialNo: '40px',
            employee: '80px',
            employeeName: '150px',
            designation: '80px',
            joiningDate: '80px',
            baseSalary: '120px',
            totalDays: '100px',
            workDays: '100px',
            present: '80px',
            halfDay: '80px',
            late: '80px',
            absent: '80px',
            leave: '120px',
            totalLeave: '100px',
            weeklyHolidays: '100px',
            specialHolidays: '100px',
            allowances: '120px',
            totalAllowances: '120px',
            overtime: '120px',
            bonuses: '120px',
            grossSalary: '120px',
            totalDeductions: '120px',
            regularDeductions: '120px',
            taxDeductions: '120px',
            loan_deductions: '120px',
            advance_deductions: '120px',
            outstandingDeductions: '120px',
            totalOutstanding: '120px',
            details: '100px',
            disbursed: '80px',  // ADD THIS LINE
            remarks: '200px'
        };

        return (
            <PageAccessGuard featureName="payroll-run-management" requiredAction="view">
                <>
                    {/* Alert */}
                    {alert.show && (
                        <div className="position-fixed top-0 start-50 translate-middle-x" style={{ zIndex: 9999, marginTop: '20px' }}>
                            <Alert variant={alert.type} dismissible onClose={() => setAlert({ show: false, message: '', type: '' })}>
                                {alert.message}
                            </Alert>
                        </div>
                    )}

                    {/* Back Confirmation Alert */}
                    {showBackConfirmAlert && (
                        <div className="position-fixed top-0 start-50 translate-middle-x" style={{ zIndex: 9999, marginTop: '60px' }}>
                            <Alert variant="warning" className="d-flex align-items-center justify-content-between" style={{ minWidth: '400px' }}>
                                <div>
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                    You have unsaved changes. Are you sure you want to go back? All changes will be lost.
                                </div>
                                <div className="d-flex gap-2 ms-3">
                                    <Button
                                        variant="outline-secondary"
                                        size="sm"
                                        onClick={() => handleBackConfirmation(false)}
                                    >
                                        Stay
                                    </Button>
                                    <Button
                                        variant="danger"
                                        size="sm"
                                        onClick={() => handleBackConfirmation(true)}
                                    >
                                        Leave
                                    </Button>
                                </div>
                            </Alert>
                        </div>
                    )}

                    <Row>
                        <Col xl={12}>
                            <Card style={{ height: 'calc(100vh - 140px)' }}>
                                {/* Fixed Card Header */}
                                <CardHeader className="border-bottom" style={{
                                    position: 'sticky',
                                    top: 0,
                                    zIndex: 120,
                                    padding: '1rem 1.5rem',
                                    backgroundColor: 'var(--bs-tertiary-bg)',
                                    borderBottom: '1px solid var(--bs-border-color)'
                                }}>
                                    <div className="d-flex align-items-center justify-content-between mb-3">
                                        <div className="d-flex align-items-center">
                                            <Button
                                                variant="outline-secondary"
                                                onClick={goBackToList}
                                                className="me-3"
                                                size="sm"
                                            >
                                                <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                                                Back
                                            </Button>
                                            <div>
                                                <CardTitle as="h5" className="mb-1">{currentPayrollRun.run_name}</CardTitle>
                                                <div className="text-muted small">
                                                    <span>{currentPayrollRun.company_name}</span>
                                                    <span className="mx-2">•</span>
                                                    <span>{currentPayrollRun.pay_period_name}</span>
                                                    <span className="mx-2">•</span>
                                                    <Badge bg={getStatusColor(currentPayrollRun.status)}>
                                                        {currentPayrollRun.status}
                                                    </Badge>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="d-flex align-items-center gap-2">
                                            {hasExcelChanges && (
                                                <Badge bg="warning" text="dark">
                                                    <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                                    Changes Pending
                                                </Badge>
                                            )}

                                            {/* Export Button - Always visible if user has permission */}
                                            {uiPermissions.canExport && currentPayrollRun.status !== 'DRAFT' && (
                                                <Button
                                                    variant="outline-success"
                                                    size="sm"
                                                    onClick={() => {
                                                        if (hasExcelChanges) {
                                                            showAlert('You have unsaved changes. Please save them before exporting.', 'warning');
                                                            return;
                                                        }
                                                        setExportPayrollRun(currentPayrollRun);
                                                        setShowExportModal(true);
                                                    }}
                                                    title="Export"
                                                    disabled={submitting}
                                                >
                                                    <IconifyIcon icon="solar:download-broken" className="me-1" />
                                                    Export Data
                                                </Button>
                                            )}

                                            {/* Bulk Update Button */}
                                            {uiPermissions.canUpdate && currentPayrollRun.status !== 'DRAFT' && !isPaid && !isApproved && (
                                                <Button
                                                    variant="outline-info"
                                                    size="sm"
                                                    onClick={() => setShowBulkUpdateModal(true)}
                                                    disabled={hasExcelChanges}
                                                    title="Bulk Update from Excel"
                                                >
                                                    <IconifyIcon icon="solar:upload-broken" className="me-1" />
                                                    Bulk Update
                                                </Button>
                                            )}

                                            {/* Action Buttons */}
                                            {hasExcelChanges && uiPermissions.canUpdate && !isPaid && !isApproved && (
                                                <>
                                                    <Button
                                                        variant="outline-secondary"
                                                        size="sm"
                                                        onClick={() => {
                                                            setExcelData(JSON.parse(JSON.stringify(originalExcelData)));
                                                            setHasExcelChanges(false);
                                                            setValidationErrors({});
                                                            setShowBackConfirmAlert(false);
                                                        }}
                                                        disabled={submitting}
                                                    >
                                                        <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                        Reset
                                                    </Button>
                                                    <Button
                                                        variant="primary"
                                                        size="sm"
                                                        onClick={saveExcelChanges}
                                                        disabled={submitting}
                                                    >
                                                        {submitting ? (
                                                            <>
                                                                <Spinner animation="border" size="sm" className="me-1" />
                                                                Saving...
                                                            </>
                                                        ) : (
                                                            <>
                                                                <IconifyIcon icon="solar:diskette-broken" className="me-1" />
                                                                Save Changes
                                                            </>
                                                        )}
                                                    </Button>
                                                </>
                                            )}

                                            {/* Save Disbursement Changes Button - Only for APPROVED */}
                                            {isApproved && selectedEmployeesForDisbursement.length > 0 && (
                                                <>
                                                    <Button
                                                        variant="outline-primary"
                                                        size="sm"
                                                        onClick={handleSelectAllUnpaidForDisbursement}
                                                        disabled={isDisbursing}
                                                    >
                                                        <IconifyIcon icon="solar:check-square-broken" className="me-1" />
                                                        Select All Unpaid
                                                    </Button>

                                                    <Button
                                                        variant="outline-secondary"
                                                        size="sm"
                                                        onClick={handleDeselectAllForDisbursement}
                                                        disabled={isDisbursing || selectedEmployeesForDisbursement.length === 0}
                                                    >
                                                        <IconifyIcon icon="solar:close-square-broken" className="me-1" />
                                                        Deselect All
                                                    </Button>

                                                    <Button
                                                        variant="success"
                                                        size="sm"
                                                        onClick={handleDisbursementSave}
                                                        disabled={isDisbursing}
                                                        className="d-flex align-items-center"
                                                    >
                                                        {isDisbursing ? (
                                                            <>
                                                                <Spinner animation="border" size="sm" className="me-2" />
                                                                Disbursing...
                                                            </>
                                                        ) : (
                                                            <>
                                                                <IconifyIcon icon="solar:wallet-money-broken" className="me-2" />
                                                                Disburse Selected ({
                                                                    selectedEmployeesForDisbursement.filter(
                                                                        id => employeeDisbursementStatus[id] !== true
                                                                    ).length
                                                                }) {selectedEmployeesForDisbursement.some(id => employeeDisbursementStatus[id] === true) &&
                                                                    `(${selectedEmployeesForDisbursement.filter(id => employeeDisbursementStatus[id] === true).length} already paid)`
                                                                }
                                                            </>
                                                        )}
                                                    </Button>
                                                </>
                                            )}
                                        </div>
                                    </div>

                                    {/* Search Bar */}
                                    <div className="d-flex align-items-center justify-content-between">
                                        <div className="d-flex align-items-center gap-3">
                                            <div className="position-relative" style={{ minWidth: '300px' }}>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search by employee name or ID..."
                                                    value={searchTerm}
                                                    onChange={(e) => setSearchTerm(e.target.value)}
                                                    size="sm"
                                                    style={{
                                                        paddingLeft: '2.5rem',
                                                        border: '1px solid var(--bs-border-color)',
                                                        borderRadius: '6px'
                                                    }}
                                                />
                                                <IconifyIcon
                                                    icon="solar:magnifer-broken"
                                                    className="position-absolute top-50 translate-middle-y text-muted"
                                                    style={{ left: '0.75rem', fontSize: '16px' }}
                                                />
                                                {searchTerm && (
                                                    <Button
                                                        variant="link"
                                                        size="sm"
                                                        className="position-absolute top-50 translate-middle-y p-0 text-muted"
                                                        style={{ right: '0.5rem', fontSize: '14px' }}
                                                        onClick={() => setSearchTerm('')}
                                                        title="Clear search"
                                                    >
                                                        <IconifyIcon icon="solar:close-circle-broken" />
                                                    </Button>
                                                )}
                                            </div>
                                            {searchTerm && (selectedEmployeesForDisbursement.length > 0 || hasExcelChanges) && (
                                                <Badge bg="warning" className="d-flex align-items-center gap-1 px-3 py-2">
                                                    <IconifyIcon icon="solar:danger-triangle-broken" />
                                                    Clear search before saving/disbursing
                                                </Badge>
                                            )}

                                            {searchTerm && (
                                                <div className="text-muted small">
                                                    {filteredExcelData.length} of {excelData.length} employees
                                                    {filteredExcelData.length === 0 && (
                                                        <span className="text-danger ms-1">(No matches found)</span>
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        <div className="text-muted small">
                                            Total: {excelData.length} employees
                                        </div>
                                    </div>
                                    {isApproved && (
                                        <Alert variant="info" className="mb-0 mt-3">
                                            <div className="d-flex align-items-start">
                                                <IconifyIcon icon="solar:info-circle-broken" className="me-2 fs-20 flex-shrink-0" />
                                                <div className="flex-grow-1">
                                                    <strong>Important:</strong>
                                                    <ul className="mb-0 mt-1" style={{ fontSize: '13px' }}>
                                                        <li>To disburse individually, <strong>swipe right to the &quot;Disbursed&quot; column</strong> and select employees</li>
                                                        <li className="mt-1">After selecting or making changes, <strong>clear the search before saving/disbursing</strong></li>
                                                    </ul>
                                                </div>
                                            </div>
                                        </Alert>
                                    )}
                                </CardHeader>


                                {/* Scrollable Table Content */}
                                <CardBody className="p-0" style={{
                                    height: 'calc(100vh - 300px)',
                                    overflow: 'hidden' // Remove auto overflow from parent
                                }}>
                                    <div
                                        className="table-responsive"
                                        style={{
                                            height: '100%',
                                            overflowX: 'scroll', // Always show horizontal scroll
                                            overflowY: 'auto',   // Auto vertical scroll
                                            scrollbarWidth: 'thin', // For Firefox
                                            WebkitScrollbarTrack: {
                                                background: '#f1f1f1'
                                            },
                                            WebkitScrollbarThumb: {
                                                background: '#c1c1c1',
                                                borderRadius: '10px'
                                            }
                                        }}
                                    >
                                        <table className="table table-hover mb-0" style={{
                                            minWidth: 'max-content',
                                            tableLayout: 'fixed',
                                            width: 'auto'
                                        }}>
                                            {/* Sticky Column Headers */}
                                            <thead className="table-light" style={{
                                                position: 'sticky',
                                                top: 0,
                                                zIndex: 101
                                            }}>

                                                {/* First header row - Group headers */}
                                                <tr>
                                                    {/* General Information Group */}
                                                    <th colSpan="5" style={{
                                                        backgroundColor: '#f8f9fa',
                                                        color: '#495057',
                                                        padding: '8px 12px',
                                                        fontSize: '12px',
                                                        fontWeight: '600',
                                                        textAlign: 'center',
                                                        borderBottom: '2px solid #495057',
                                                        position: 'sticky',
                                                        top: 0,
                                                        left: 0,
                                                        zIndex: 102
                                                    }}>General Information</th>

                                                    <th rowSpan="2" style={{
                                                        width: columnWidths.baseSalary,
                                                        backgroundColor: '#f8f9fa',
                                                        color: '#055160',
                                                        padding: '8px 12px',
                                                        fontSize: '12px',
                                                        fontWeight: '600',
                                                        textAlign: 'center',
                                                        verticalAlign: 'middle',
                                                        minWidth: columnWidths.baseSalary,
                                                        position: 'sticky',
                                                        top: 0,
                                                        zIndex: 101
                                                    }}>Gross Salary</th>

                                                    {/* Attendance Group */}
                                                    <th colSpan="8" style={{
                                                        backgroundColor: '#fff3cd',
                                                        color: '#856404',
                                                        padding: '8px 12px',
                                                        fontSize: '12px',
                                                        fontWeight: '600',
                                                        textAlign: 'center',
                                                        borderBottom: '2px solid #856404',
                                                        position: 'sticky',
                                                        top: 0,
                                                        zIndex: 101
                                                    }}>Attendance</th>

                                                    {/* Leave Group */}
                                                    <th colSpan={getSubcategoryKeys(excelData, 'leave').length + 1} style={{
                                                        backgroundColor: '#d1ecf1',
                                                        color: '#0c5460',
                                                        padding: '8px 12px',
                                                        fontSize: '12px',
                                                        fontWeight: '600',
                                                        textAlign: 'center',
                                                        borderBottom: '2px solid #0c5460',
                                                        position: 'sticky',
                                                        top: 0,
                                                        zIndex: 101
                                                    }}>Leave</th>

                                                    {/* Allowances Group */}
                                                    <th colSpan={
                                                        getSubcategoryKeys(excelData, 'allowances').length +
                                                        getSubcategoryKeys(excelData, 'overtime').length +
                                                        getSubcategoryKeys(excelData, 'bonuses').length +
                                                        getSubcategoryKeys(excelData, 'remaining_amount_after_company_tax_policy').length +
                                                        1 // +1 for Total column
                                                    } style={{
                                                        backgroundColor: '#e7f3ff',
                                                        color: '#0066cc',
                                                        padding: '8px 12px',
                                                        fontSize: '12px',
                                                        fontWeight: '600',
                                                        textAlign: 'center',
                                                        borderBottom: '2px solid #0066cc',
                                                        position: 'sticky',
                                                        top: 0,
                                                        zIndex: 101
                                                    }}>Allowances & Benefits</th>

                                                    <th rowSpan="2" style={{
                                                        width: columnWidths.grossSalary,
                                                        backgroundColor: '#d2cbff',
                                                        color: '#055160',
                                                        padding: '8px 12px',
                                                        fontSize: '12px',
                                                        fontWeight: '600',
                                                        textAlign: 'center',
                                                        verticalAlign: 'middle',
                                                        minWidth: columnWidths.grossSalary,
                                                        position: 'sticky',
                                                        top: 0,
                                                        zIndex: 101
                                                    }}>Gross Pay</th>

                                                    {/* Attendance Deductions Group */}
                                                    <th colSpan="2" style={{
                                                        backgroundColor: '#ffe7e7',
                                                        color: '#cc0000',
                                                        padding: '8px 12px',
                                                        fontSize: '12px',
                                                        fontWeight: '600',
                                                        textAlign: 'center',
                                                        borderBottom: '2px solid #cc0000',
                                                        position: 'sticky',
                                                        top: 0,
                                                        zIndex: 101
                                                    }}>Attendance Deductions</th>

                                                    <th rowSpan="2" style={{
                                                        width: columnWidths.totalIncome,
                                                        backgroundColor: '#e2f4ff',
                                                        color: '#004085',
                                                        padding: '8px 12px',
                                                        fontSize: '12px',
                                                        fontWeight: '600',
                                                        textAlign: 'center',
                                                        verticalAlign: 'middle',
                                                        minWidth: columnWidths.totalIncome,
                                                        position: 'sticky',
                                                        top: 0,
                                                        zIndex: 101
                                                    }}>Total Income</th>

                                                    {/* Other Deductions Group */}
                                                    <th colSpan={
                                                        getSubcategoryKeys(excelData, 'regular_deductions').length +
                                                        getSubcategoryKeys(excelData, 'tax_deductions').length +
                                                        getSubcategoryKeys(excelData, 'loan_deductions').length +
                                                        getSubcategoryKeys(excelData, 'advance_deductions').length +
                                                        getSubcategoryKeys(excelData, 'outstanding_deductions').length +
                                                        1 // +1 for Adjust column
                                                    } style={{
                                                        backgroundColor: '#f8d7da',
                                                        color: '#721c24',
                                                        padding: '8px 12px',
                                                        fontSize: '12px',
                                                        fontWeight: '600',
                                                        textAlign: 'center',
                                                        borderBottom: '2px solid #721c24',
                                                        position: 'sticky',
                                                        top: 0,
                                                        zIndex: 101
                                                    }}>Other Deductions</th>

                                                    <th rowSpan="2" style={{
                                                        width: columnWidths.totalDeductions,
                                                        backgroundColor: '#ffe7e7',
                                                        color: '#cc0000',
                                                        padding: '8px 12px',
                                                        fontSize: '12px',
                                                        fontWeight: '600',
                                                        textAlign: 'center',
                                                        verticalAlign: 'middle',
                                                        minWidth: columnWidths.totalDeductions,
                                                        position: 'sticky',
                                                        top: 0,
                                                        zIndex: 101
                                                    }}>Total Deductions</th>

                                                    <th rowSpan="2" style={{
                                                        width: columnWidths.netSalary,
                                                        backgroundColor: '#d1e7dd',
                                                        color: '#0f5132',
                                                        padding: '8px 12px',
                                                        fontSize: '12px',
                                                        fontWeight: '600',
                                                        textAlign: 'center',
                                                        verticalAlign: 'middle',
                                                        minWidth: columnWidths.netSalary,
                                                        position: 'sticky',
                                                        top: 0,
                                                        zIndex: 101
                                                    }}>Net Wages</th>

                                                    {/* Outstanding This Month Group - Always show total */}
                                                    <th colSpan={getSubcategoryKeys(excelData, 'outstanding_deductions_for_current_month').length + 1} style={{
                                                        backgroundColor: '#fff2cc',
                                                        color: '#b45309',
                                                        padding: '8px 12px',
                                                        fontSize: '12px',
                                                        fontWeight: '600',
                                                        textAlign: 'center',
                                                        borderBottom: '2px solid #b45309',
                                                        position: 'sticky',
                                                        top: 0,
                                                        zIndex: 101
                                                    }}>Outstanding This Month</th>

                                                    <th rowSpan="2" style={{
                                                        width: columnWidths.totalOutstanding,
                                                        padding: '8px 12px',
                                                        fontSize: '12px',
                                                        fontWeight: '600',
                                                        textAlign: 'center',
                                                        verticalAlign: 'middle',
                                                        minWidth: columnWidths.totalOutstanding,
                                                        position: 'sticky',
                                                        top: 0,
                                                        zIndex: 101
                                                    }}>Outstanding Items</th>

                                                    <th rowSpan="2" style={{
                                                        width: columnWidths.details,
                                                        padding: '8px 12px',
                                                        fontSize: '12px',
                                                        fontWeight: '600',
                                                        textAlign: 'center',
                                                        verticalAlign: 'middle',
                                                        minWidth: columnWidths.details,
                                                        position: 'sticky',
                                                        top: 0,
                                                        zIndex: 101
                                                    }}>Line Items</th>

                                                    {/* ADD THIS NEW COLUMN */}
                                                    {isApproved && (
                                                        <th rowSpan="2" style={{
                                                            width: '80px',
                                                            padding: '8px 12px',
                                                            fontSize: '12px',
                                                            fontWeight: '600',
                                                            textAlign: 'center',
                                                            verticalAlign: 'middle',
                                                            minWidth: '80px',
                                                            position: 'sticky',
                                                            top: 0,
                                                            zIndex: 101,
                                                            backgroundColor: '#f0fdf4'
                                                        }}>Disbursed</th>
                                                    )}

                                                    <th rowSpan="2" style={{
                                                        width: '200px',
                                                        padding: '8px 12px',
                                                        fontSize: '12px',
                                                        fontWeight: '600',
                                                        textAlign: 'center',
                                                        verticalAlign: 'middle',
                                                        minWidth: '200px',
                                                        position: 'sticky',
                                                        top: 0,
                                                        zIndex: 101
                                                    }}>Remarks</th>
                                                </tr>

                                                {/* Second header row for sub-columns */}
                                                <tr style={{
                                                    position: 'sticky',

                                                    zIndex: 110
                                                }}>
                                                    {/* General Information columns */}
                                                    <th style={{
                                                        width: columnWidths.serialNo,
                                                        backgroundColor: '#f8f9fa',
                                                        padding: '6px 8px',
                                                        fontSize: '10px',
                                                        fontWeight: '500',
                                                        textAlign: 'center',
                                                        position: 'sticky',
                                                        left: 0,
                                                        zIndex: 110,
                                                    }}>S/N</th>

                                                    <th style={{
                                                        width: columnWidths.employee,
                                                        backgroundColor: '#f8f9fa',
                                                        padding: '6px 8px',
                                                        fontSize: '10px',
                                                        fontWeight: '500',
                                                        textAlign: 'center',
                                                        position: 'sticky',
                                                        left: '42px', // Changed from 42px
                                                        zIndex: 109,
                                                    }}>Employee ID</th>

                                                    <th style={{
                                                        width: columnWidths.employeeName,
                                                        backgroundColor: '#f8f9fa',
                                                        padding: '6px 8px',
                                                        fontSize: '10px',
                                                        fontWeight: '500',
                                                        textAlign: 'center',
                                                        position: 'sticky',
                                                        left: '123px', // Changed from 123px
                                                        zIndex: 108,
                                                    }}>Name</th>

                                                    <th style={{
                                                        width: columnWidths.designation,
                                                        backgroundColor: '#f8f9fa',
                                                        padding: '6px 8px',
                                                        fontSize: '10px',
                                                        fontWeight: '500',
                                                        textAlign: 'center',
                                                        position: 'sticky',
                                                        left: '273px', // Changed from 273px
                                                        zIndex: 107,
                                                    }}>Designation</th>

                                                    <th style={{
                                                        width: columnWidths.joiningDate,
                                                        backgroundColor: '#f8f9fa',
                                                        padding: '6px 8px',
                                                        fontSize: '10px',
                                                        fontWeight: '500',
                                                        textAlign: 'center',
                                                        position: 'sticky',
                                                        left: '350px', // Changed from 370px
                                                        zIndex: 106,
                                                    }}>Joining Date</th>


                                                    {/* Attendance sub-columns */}
                                                    <th style={{
                                                        width: '100px',
                                                        backgroundColor: '#fef8f0',
                                                        padding: '6px 8px',
                                                        fontSize: '10px',
                                                        fontWeight: '500',
                                                        textAlign: 'center'
                                                    }}>Total Days</th>
                                                    <th style={{
                                                        width: '80px',
                                                        backgroundColor: '#fff3cd', // Same color as other work-related columns
                                                        padding: '6px 8px',
                                                        fontSize: '10px',
                                                        fontWeight: '500',
                                                        textAlign: 'center'
                                                    }}>Work Days</th>
                                                    <th style={{
                                                        width: '80px',
                                                        backgroundColor: '#fff3cd', // Same color
                                                        padding: '6px 8px',
                                                        fontSize: '10px',
                                                        fontWeight: '500',
                                                        textAlign: 'center'
                                                    }}>Present</th>
                                                    <th style={{
                                                        width: '80px',
                                                        backgroundColor: '#fff3cd', // Same color
                                                        padding: '6px 8px',
                                                        fontSize: '10px',
                                                        fontWeight: '500',
                                                        textAlign: 'center'
                                                    }}>Half Day</th>
                                                    <th style={{
                                                        width: '80px',
                                                        backgroundColor: '#fff3cd', // Same color
                                                        padding: '6px 8px',
                                                        fontSize: '10px',
                                                        fontWeight: '500',
                                                        textAlign: 'center'
                                                    }}>Late</th>
                                                    <th style={{
                                                        width: '80px',
                                                        backgroundColor: '#fef8f0',
                                                        padding: '6px 8px',
                                                        fontSize: '10px',
                                                        fontWeight: '500',
                                                        textAlign: 'center'
                                                    }}>Absent</th>
                                                    <th style={{
                                                        width: '80px',
                                                        backgroundColor: '#fef8f0',
                                                        padding: '6px 8px',
                                                        fontSize: '10px',
                                                        fontWeight: '500',
                                                        textAlign: 'center'
                                                    }}>Holiday</th>

                                                    <th style={{
                                                        width: '100px',
                                                        backgroundColor: '#fff3cd',
                                                        padding: '6px 8px',
                                                        fontSize: '10px',
                                                        fontWeight: '500',
                                                        textAlign: 'center'
                                                    }}>Overtime Hours</th>

                                                    {/* Leave sub-columns */}
                                                    {getSubcategoryKeys(excelData, 'leave').map(key => (
                                                        <th key={`leave_${key}`} style={{
                                                            width: '90px',
                                                            backgroundColor: '#d1ecf1',
                                                            padding: '6px 8px',
                                                            fontSize: '10px',
                                                            fontWeight: '500',
                                                            textAlign: 'center',
                                                            minWidth: '90px',
                                                            whiteSpace: 'nowrap',
                                                            overflow: 'hidden',
                                                            textOverflow: 'ellipsis'
                                                        }}>{key}</th>
                                                    ))}

                                                    <th style={{
                                                        width: '100px',
                                                        backgroundColor: '#d1ecf1',
                                                        color: '#0c5460',
                                                        padding: '6px 8px',
                                                        fontSize: '10px',
                                                        fontWeight: '600',
                                                        textAlign: 'center',
                                                        position: 'sticky',
                                                        top: 0,
                                                        zIndex: 101
                                                    }}>Total Leave</th>

                                                    {/* Allowances sub-columns */}
                                                    {getSubcategoryKeys(excelData, 'allowances').map(key => (
                                                        <th key={`allowances_${key}`} style={{
                                                            width: columnWidths.allowances,
                                                            backgroundColor: '#f0f8ff',
                                                            padding: '6px 8px',
                                                            fontSize: '10px',
                                                            fontWeight: '500',
                                                            textAlign: 'center',
                                                            minWidth: columnWidths.allowances,
                                                            whiteSpace: 'nowrap',
                                                            overflow: 'hidden',
                                                            textOverflow: 'ellipsis'
                                                        }}>{key}</th>
                                                    ))}
                                                    {/* Overtime sub-columns - only show if overtime subcategories exist */}
                                                    {getSubcategoryKeys(excelData, 'overtime').length > 0 && getSubcategoryKeys(excelData, 'overtime').map(key => (
                                                        <th key={`overtime_${key}`} style={{
                                                            width: columnWidths.overtime,
                                                            backgroundColor: '#f0f8ff',
                                                            padding: '6px 8px',
                                                            fontSize: '10px',
                                                            fontWeight: '500',
                                                            textAlign: 'center',
                                                            minWidth: columnWidths.overtime,
                                                            whiteSpace: 'nowrap',
                                                            overflow: 'hidden',
                                                            textOverflow: 'ellipsis'
                                                        }}>{key}</th>
                                                    ))}
                                                    {getSubcategoryKeys(excelData, 'bonuses').map(key => (
                                                        <th key={`bonuses_${key}`} style={{
                                                            width: columnWidths.bonuses,
                                                            backgroundColor: '#f0f8ff',
                                                            padding: '6px 8px',
                                                            fontSize: '10px',
                                                            fontWeight: '500',
                                                            textAlign: 'center',
                                                            minWidth: columnWidths.bonuses,
                                                            whiteSpace: 'nowrap',
                                                            overflow: 'hidden',
                                                            textOverflow: 'ellipsis'
                                                        }}>{key}</th>
                                                    ))}
                                                    {getSubcategoryKeys(excelData, 'remaining_amount_after_company_tax_policy').map(key => (
                                                        <th key={`remaining_tax_${key}`} style={{
                                                            width: columnWidths.remaining_amount_after_company_tax_policy,
                                                            backgroundColor: '#f0f8ff',
                                                            padding: '6px 8px',
                                                            fontSize: '10px',
                                                            fontWeight: '500',
                                                            textAlign: 'center',
                                                            minWidth: columnWidths.remaining_amount_after_company_tax_policy,
                                                            whiteSpace: 'nowrap',
                                                            overflow: 'hidden',
                                                            textOverflow: 'ellipsis'
                                                        }}>{key}</th>
                                                    ))}
                                                    <th style={{
                                                        width: columnWidths.totalAllowances,
                                                        backgroundColor: '#e7f3ff',
                                                        color: '#0066cc',
                                                        padding: '6px 8px',
                                                        fontSize: '10px',
                                                        fontWeight: '600',
                                                        textAlign: 'center',
                                                        minWidth: columnWidths.totalAllowances
                                                    }}>Total Benefits</th>

                                                    {/* Attendance Deductions */}
                                                    <th style={{
                                                        width: '120px',
                                                        backgroundColor: '#fff0f0',
                                                        padding: '6px 8px',
                                                        fontSize: '10px',
                                                        fontWeight: '500',
                                                        textAlign: 'center',
                                                        color: '#dc3545'
                                                    }}>Absent Deduction</th>
                                                    <th style={{
                                                        width: '120px',
                                                        backgroundColor: '#fff0f0',
                                                        padding: '6px 8px',
                                                        fontSize: '10px',
                                                        fontWeight: '500',
                                                        textAlign: 'center',
                                                        color: '#dc3545'
                                                    }}>Late Deduction</th>

                                                    {/* Other Deductions sub-columns */}
                                                    {getSubcategoryKeys(excelData, 'regular_deductions').map(key => (
                                                        <th key={`regular_${key}`} style={{
                                                            width: columnWidths.regularDeductions,
                                                            backgroundColor: '#fff0f0',
                                                            padding: '6px 8px',
                                                            fontSize: '10px',
                                                            fontWeight: '500',
                                                            textAlign: 'center',
                                                            minWidth: columnWidths.regularDeductions,
                                                            whiteSpace: 'nowrap',
                                                            overflow: 'hidden',
                                                            textOverflow: 'ellipsis'
                                                        }}>{key}</th>
                                                    ))}
                                                    {getSubcategoryKeys(excelData, 'tax_deductions').map(key => (
                                                        <th key={`tax_${key}`} style={{
                                                            width: columnWidths.taxDeductions,
                                                            backgroundColor: '#fff0f0',
                                                            padding: '6px 8px',
                                                            fontSize: '10px',
                                                            fontWeight: '500',
                                                            textAlign: 'center',
                                                            minWidth: columnWidths.taxDeductions,
                                                            whiteSpace: 'nowrap',
                                                            overflow: 'hidden',
                                                            textOverflow: 'ellipsis'
                                                        }}>{key}</th>
                                                    ))}
                                                    {getSubcategoryKeys(excelData, 'loan_deductions').map(key => (
                                                        <th key={`loan_${key}`} style={{
                                                            width: columnWidths.loan_deductions,
                                                            backgroundColor: '#fff0f0',
                                                            padding: '6px 8px',
                                                            fontSize: '10px',
                                                            fontWeight: '500',
                                                            textAlign: 'center',
                                                            minWidth: columnWidths.loan_deductions,
                                                            whiteSpace: 'nowrap',
                                                            overflow: 'hidden',
                                                            textOverflow: 'ellipsis'
                                                        }}>{key}</th>
                                                    ))}
                                                    {getSubcategoryKeys(excelData, 'advance_deductions').map(key => (
                                                        <th key={`advance_${key}`} style={{
                                                            width: columnWidths.advance_deductions,
                                                            backgroundColor: '#fff0f0',
                                                            padding: '6px 8px',
                                                            fontSize: '10px',
                                                            fontWeight: '500',
                                                            textAlign: 'center',
                                                            minWidth: columnWidths.advance_deductions,
                                                            whiteSpace: 'nowrap',
                                                            overflow: 'hidden',
                                                            textOverflow: 'ellipsis'
                                                        }}>{key}</th>
                                                    ))}
                                                    {getSubcategoryKeys(excelData, 'outstanding_deductions').map(key => (
                                                        <th key={`outstanding_${key}`} style={{
                                                            width: columnWidths.outstandingDeductions,
                                                            backgroundColor: '#fff0f0',
                                                            padding: '6px 8px',
                                                            fontSize: '10px',
                                                            fontWeight: '500',
                                                            textAlign: 'center',
                                                            minWidth: columnWidths.outstandingDeductions,
                                                            whiteSpace: 'nowrap',
                                                            overflow: 'hidden',
                                                            textOverflow: 'ellipsis'
                                                        }}>{key}</th>
                                                    ))}
                                                    <th style={{
                                                        width: '120px',
                                                        backgroundColor: '#fff0f0',
                                                        padding: '6px 8px',
                                                        fontSize: '10px',
                                                        fontWeight: '500',
                                                        textAlign: 'center',
                                                        color: '#dc3545'
                                                    }}>Adjust</th>

                                                    {/* Outstanding This Month sub-columns */}
                                                    {getSubcategoryKeys(excelData, 'outstanding_deductions_for_current_month').map(key => (
                                                        <th key={`outstanding_current_${key}`} style={{
                                                            width: '120px',
                                                            backgroundColor: '#fff2cc',
                                                            padding: '6px 8px',
                                                            fontSize: '10px',
                                                            fontWeight: '500',
                                                            textAlign: 'center',
                                                            minWidth: '120px',
                                                            whiteSpace: 'nowrap',
                                                            overflow: 'hidden',
                                                            textOverflow: 'ellipsis'
                                                        }}>{key}</th>
                                                    ))}
                                                    {/* Always show total column */}
                                                    <th style={{
                                                        width: '120px',
                                                        backgroundColor: '#fff2cc',
                                                        padding: '6px 8px',
                                                        fontSize: '10px',
                                                        fontWeight: '600',
                                                        textAlign: 'center',
                                                        color: '#b45309'
                                                    }}>Total Outstanding</th>
                                                </tr>
                                            </thead>

                                            {/* Data Rows */}
                                            <tbody>
                                                {sortedAndFilteredExcelData.map((record, index) => (
                                                    <tr key={record.id || index} style={{
                                                        height: '60px',
                                                        backgroundColor: index % 2 === 0 ? 'var(--bs-body-bg)' : 'var(--bs-white)'
                                                    }}>
                                                        {/* S/N - Sticky */}
                                                        <td style={{
                                                            width: columnWidths.serialNo, // 40px
                                                            position: 'sticky',
                                                            left: 0,
                                                            backgroundColor: index % 2 === 0 ? 'var(--bs-body-bg)' : 'var(--bs-white)',
                                                            zIndex: 12,
                                                            border: '1px solid var(--bs-border-color)',
                                                            padding: '8px',
                                                            verticalAlign: 'middle',
                                                            textAlign: 'center',
                                                            boxShadow: '1px 0 0 var(--bs-border-color)'
                                                        }}>
                                                            <div className="fw-medium" style={{ fontSize: '13px' }}>
                                                                {index + 1}
                                                            </div>
                                                        </td>

                                                        {/* Employee ID - Sticky */}
                                                        <td style={{
                                                            width: columnWidths.employee, // 80px
                                                            position: 'sticky',
                                                            left: '42px', // Changed from 42px to 40px
                                                            backgroundColor: index % 2 === 0 ? 'var(--bs-body-bg)' : 'var(--bs-white)',
                                                            zIndex: 11,
                                                            border: '1px solid var(--bs-border-color)',
                                                            padding: '8px',
                                                            verticalAlign: 'middle',
                                                            boxShadow: '1px 0 0 var(--bs-border-color)'
                                                        }}>
                                                            <div className="fw-medium" style={{ fontSize: '13px' }}>
                                                                {record.employee_id_display}
                                                            </div>
                                                        </td>

                                                        {/* Employee Name - Sticky */}
                                                        <td style={{
                                                            width: columnWidths.employeeName, // 150px
                                                            position: 'sticky',
                                                            left: '123px', // Changed from 123px to 120px (40px + 80px)
                                                            backgroundColor: index % 2 === 0 ? 'var(--bs-body-bg)' : 'var(--bs-white)',
                                                            zIndex: 10,
                                                            border: '1px solid var(--bs-border-color)',
                                                            padding: '8px',
                                                            verticalAlign: 'middle',
                                                            boxShadow: '1px 0 0 var(--bs-border-color)'
                                                        }}>
                                                            <div className="fw-medium" style={{ fontSize: '13px', lineHeight: '1.3' }}>
                                                                {record.employee_name}
                                                            </div>
                                                        </td>

                                                        {/* Designation - Sticky */}
                                                        <td style={{
                                                            width: columnWidths.designation, // 80px
                                                            position: 'sticky',
                                                            left: '273px', // Changed from 273px to 270px (40px + 80px + 150px)
                                                            backgroundColor: index % 2 === 0 ? 'var(--bs-body-bg)' : 'var(--bs-white)',
                                                            zIndex: 9,
                                                            border: '1px solid var(--bs-border-color)',
                                                            padding: '8px',
                                                            verticalAlign: 'middle',
                                                            boxShadow: '1px 0 0 var(--bs-border-color)'
                                                        }}>
                                                            <div style={{ fontSize: '12px' }}>
                                                                {record.employee_designation || '-'}
                                                            </div>
                                                        </td>

                                                        {/* Joining Date - Sticky */}
                                                        <td style={{
                                                            width: columnWidths.joiningDate, // 80px
                                                            position: 'sticky',
                                                            left: '350px', // Changed from 370px to 350px (40px + 80px + 150px + 80px)
                                                            backgroundColor: index % 2 === 0 ? 'var(--bs-body-bg)' : 'var(--bs-white)',
                                                            zIndex: 8,
                                                            border: '1px solid var(--bs-border-color)',
                                                            padding: '8px',
                                                            verticalAlign: 'middle',
                                                            boxShadow: '1px 0 0 var(--bs-border-color)'
                                                        }}>
                                                            <div style={{ fontSize: '12px' }}>
                                                                {record.employee_joining_date ? new Date(record.employee_joining_date).toLocaleDateString() : '-'}
                                                            </div>
                                                        </td>

                                                        {/* Gross Salary (Base Salary) */}
                                                        <td style={{
                                                            width: columnWidths.baseSalary,
                                                            border: '1px solid var(--bs-border-color)',
                                                            padding: '6px',
                                                            verticalAlign: 'middle'
                                                        }}>
                                                            <Form.Control
                                                                type="number"
                                                                size="sm"
                                                                value={record.base_salary || 0}
                                                                onChange={(e) => handleExcelDataUpdateEnhanced(record.id, 'base_salary', e.target.value)}
                                                                disabled={true}
                                                                autoComplete="off"
                                                                spellCheck={false}
                                                                style={{
                                                                    fontSize: '13px',
                                                                    border: '1px solid var(--bs-border-color)',
                                                                    borderRadius: '4px',
                                                                    textAlign: 'right',
                                                                    height: '36px',
                                                                    backgroundColor: 'var(--bs-secondary-bg)',
                                                                    color: 'var(--bs-body-color)'
                                                                }}
                                                                step="0.01"
                                                                min="0"
                                                            />
                                                        </td>

                                                        {/* Total Days in Month */}
                                                        <td style={{
                                                            width: '100px',
                                                            border: `1px solid ${validationErrors[`${record.id}_total_days`] ? '#dc3545' : 'var(--bs-border-color)'}`,
                                                            padding: '12px 8px',
                                                            verticalAlign: 'middle',
                                                            textAlign: 'center',
                                                            backgroundColor: validationErrors[`${record.id}_total_days`] ? '#fff5f5' : 'var(--bs-secondary-bg)'
                                                        }}>
                                                            <div style={{
                                                                fontSize: '13px',
                                                                color: validationErrors[`${record.id}_total_days`] ? '#dc3545' : 'var(--bs-body-color)'
                                                            }}>
                                                                {record.total_days_in_the_month || 0}
                                                            </div>
                                                            {validationErrors[`${record.id}_total_days`] && (
                                                                <div style={{ fontSize: '10px', color: '#dc3545', marginTop: '2px' }}>
                                                                    Exceeds total days in month
                                                                </div>
                                                            )}
                                                        </td>

                                                        {/* Work Days (Non-editable) - No validation styling */}
                                                        <td style={{
                                                            width: columnWidths.workDays,
                                                            border: '1px solid var(--bs-border-color)',
                                                            padding: '12px 8px',
                                                            verticalAlign: 'middle',
                                                            textAlign: 'center',
                                                            backgroundColor: '#fff8e1'
                                                        }}>
                                                            <div style={{ fontSize: '13px', color: 'var(--bs-body-color)' }}>
                                                                {record.total_working_days || 0}
                                                            </div>
                                                        </td>

                                                        {/* Present Days - No validation */}
                                                        <td style={{
                                                            width: columnWidths.present,
                                                            border: '1px solid var(--bs-border-color)',
                                                            padding: '6px',
                                                            verticalAlign: 'middle',
                                                            backgroundColor: '#fff8e1'
                                                        }}>
                                                            <Form.Control
                                                                type="number"
                                                                size="sm"
                                                                value={record.days_present || 0}
                                                                onChange={(e) => handleExcelDataUpdateEnhanced(record.id, 'days_present', e.target.value)}
                                                                disabled={uiPermissions.isReadOnly || isPaid || isApproved}
                                                                autoComplete="off"
                                                                spellCheck={false}
                                                                style={{
                                                                    fontSize: '13px',
                                                                    border: '1px solid var(--bs-border-color)',
                                                                    borderRadius: '4px',
                                                                    textAlign: 'center',
                                                                    height: '36px',
                                                                    backgroundColor: uiPermissions.isReadOnly || isPaid || isApproved ? 'var(--bs-secondary-bg)' : 'var(--bs-body-bg)',
                                                                    color: 'var(--bs-body-color)'
                                                                }}
                                                                min="0"
                                                                max="31"
                                                            />
                                                        </td>

                                                        {/* Half Day - No validation */}
                                                        <td style={{
                                                            width: columnWidths.halfDay,
                                                            border: '1px solid var(--bs-border-color)',
                                                            padding: '6px',
                                                            verticalAlign: 'middle',
                                                            backgroundColor: '#fff8e1'
                                                        }}>
                                                            <Form.Control
                                                                type="number"
                                                                size="sm"
                                                                value={record.days_half_day || 0}
                                                                onChange={(e) => handleExcelDataUpdateEnhanced(record.id, 'days_half_day', e.target.value)}
                                                                disabled={uiPermissions.isReadOnly || isPaid || isApproved}
                                                                autoComplete="off"
                                                                spellCheck={false}
                                                                style={{
                                                                    fontSize: '13px',
                                                                    border: '1px solid var(--bs-border-color)',
                                                                    borderRadius: '4px',
                                                                    textAlign: 'center',
                                                                    height: '36px',
                                                                    backgroundColor: uiPermissions.isReadOnly || isPaid || isApproved ? 'var(--bs-secondary-bg)' : 'var(--bs-body-bg)',
                                                                    color: 'var(--bs-body-color)'
                                                                }}
                                                                min="0"
                                                                max="31"
                                                            />
                                                        </td>

                                                        {/* Late Days - No validation */}
                                                        <td style={{
                                                            width: columnWidths.late,
                                                            border: '1px solid var(--bs-border-color)',
                                                            padding: '6px',
                                                            verticalAlign: 'middle',
                                                            backgroundColor: '#fff8e1'
                                                        }}>
                                                            <Form.Control
                                                                type="number"
                                                                size="sm"
                                                                value={record.days_late || 0}
                                                                onChange={(e) => handleExcelDataUpdateEnhanced(record.id, 'days_late', e.target.value)}
                                                                disabled={uiPermissions.isReadOnly || isPaid || isApproved}
                                                                autoComplete="off"
                                                                spellCheck={false}
                                                                style={{
                                                                    fontSize: '13px',
                                                                    border: '1px solid var(--bs-border-color)',
                                                                    borderRadius: '4px',
                                                                    textAlign: 'center',
                                                                    height: '36px',
                                                                    backgroundColor: uiPermissions.isReadOnly || isPaid || isApproved ? 'var(--bs-secondary-bg)' : 'var(--bs-body-bg)',
                                                                    color: 'var(--bs-body-color)'
                                                                }}
                                                                min="0"
                                                                max="31"
                                                            />
                                                        </td>

                                                        {/* Absent Days - Updated with validation */}
                                                        <td style={{
                                                            width: columnWidths.absent,
                                                            border: `1px solid ${validationErrors[`${record.id}_total_days`] ? '#dc3545' : 'var(--bs-border-color)'
                                                                }`,
                                                            padding: '6px',
                                                            verticalAlign: 'middle',
                                                            backgroundColor: validationErrors[`${record.id}_total_days`] ? '#fff5f5' : 'transparent'
                                                        }}>
                                                            <Form.Control
                                                                type="number"
                                                                size="sm"
                                                                value={record.days_absent || 0}
                                                                onChange={(e) => handleExcelDataUpdateEnhanced(record.id, 'days_absent', e.target.value)}
                                                                disabled={uiPermissions.isReadOnly || isPaid || isApproved}
                                                                autoComplete="off"
                                                                spellCheck={false}
                                                                style={{
                                                                    fontSize: '13px',
                                                                    border: validationErrors[`${record.id}_total_days`] ? '1px solid #dc3545' : '1px solid var(--bs-border-color)',
                                                                    borderRadius: '4px',
                                                                    textAlign: 'center',
                                                                    height: '36px',
                                                                    backgroundColor: uiPermissions.isReadOnly || isPaid || isApproved ? 'var(--bs-secondary-bg)' : 'var(--bs-body-bg)',
                                                                    color: 'var(--bs-body-color)'
                                                                }}
                                                                min="0"
                                                                max="31"
                                                            />
                                                        </td>

                                                        {/* Holiday (Weekly + Special) */}
                                                        <td style={{
                                                            width: columnWidths.holiday,
                                                            border: '1px solid var(--bs-border-color)',
                                                            padding: '12px 8px',
                                                            verticalAlign: 'middle',
                                                            textAlign: 'center',
                                                            backgroundColor: 'var(--bs-secondary-bg)'
                                                        }}>
                                                            <div style={{ fontSize: '13px', color: 'var(--bs-body-color)' }}>
                                                                {(record.weekly_holidays || 0) + (record.special_holidays || 0)}
                                                            </div>
                                                            {validationErrors[`${record.id}_total_days`] && (
                                                                <div style={{ fontSize: '10px', color: '#dc3545', marginTop: '2px' }}>
                                                                    Exceeds total days in month
                                                                </div>
                                                            )}
                                                        </td>

                                                        {/* Overtime Hours - Non-editable in Attendance section */}
                                                        <td style={{
                                                            width: '100px',
                                                            border: '1px solid var(--bs-border-color)',
                                                            padding: '12px 8px',
                                                            verticalAlign: 'middle',
                                                            textAlign: 'center',
                                                            backgroundColor: '#fff8e1'
                                                        }}>
                                                            <div style={{ fontSize: '13px', color: 'var(--bs-body-color)' }}>
                                                                {record.overtime_hours ? formatOvertimeHours(record.overtime_hours) : '0 hours'}
                                                            </div>
                                                        </td>

                                                        {/* Leave Subcategories */}
                                                        {getSubcategoryKeys(excelData, 'leave').map(key => (
                                                            <td key={`leave_${key}_${record.id}`} style={{
                                                                width: columnWidths.leave,
                                                                border: '1px solid var(--bs-border-color)',
                                                                padding: '12px 8px',
                                                                verticalAlign: 'middle',
                                                                textAlign: 'center',
                                                                backgroundColor: 'var(--bs-info-bg-subtle)'
                                                            }}>
                                                                <div style={{ fontSize: '13px', color: 'var(--bs-info-text-emphasis)' }}>
                                                                    {getLeaveValue(record, key)}
                                                                </div>
                                                            </td>
                                                        ))}

                                                        {/* Total Leave (Non-editable) */}
                                                        <td style={{
                                                            width: '100px',
                                                            border: '1px solid var(--bs-border-color)',
                                                            padding: '12px 8px',
                                                            verticalAlign: 'middle',
                                                            backgroundColor: '#e8f4fd',
                                                            textAlign: 'center'
                                                        }}>
                                                            <div className={`fw-bold ${validationErrors[`${record.id}_total_days`] ? 'text-danger' : 'text-info'}`} style={{ fontSize: '13px' }}>
                                                                {(() => {
                                                                    const totalLeave = Object.values(record.leave || {}).reduce((sum, val) => sum + (val || 0), 0);
                                                                    return totalLeave;
                                                                })()}
                                                            </div>
                                                            {validationErrors[`${record.id}_total_days`] && (
                                                                <div style={{ fontSize: '10px', color: '#dc3545', marginTop: '2px' }}>
                                                                    Exceeds total days in month
                                                                </div>
                                                            )}
                                                        </td>

                                                        {/* Allowances Subcategories - same as before */}
                                                        {getSubcategoryKeys(excelData, 'allowances').map(key => (
                                                            <td key={`allowances_${key}_${record.id}`} style={{
                                                                width: columnWidths.allowances,
                                                                border: '1px solid var(--bs-border-color)',
                                                                padding: '6px',
                                                                verticalAlign: 'middle'
                                                            }}>
                                                                <Form.Control
                                                                    type="number"
                                                                    size="sm"
                                                                    value={getSubcategoryValue(record, 'allowances', key)}
                                                                    onChange={(e) => handleExcelDataUpdateEnhanced(record.id, 'allowances', e.target.value, key)}
                                                                    disabled={uiPermissions.isReadOnly || isPaid || isApproved}
                                                                    autoComplete="off"
                                                                    spellCheck={false}
                                                                    style={{
                                                                        fontSize: '11px',
                                                                        border: '1px solid var(--bs-border-color)',
                                                                        borderRadius: '4px',
                                                                        textAlign: 'right',
                                                                        height: '32px',
                                                                        backgroundColor: uiPermissions.isReadOnly || isPaid || isApproved ? 'var(--bs-secondary-bg)' : 'var(--bs-body-bg)',
                                                                        color: 'var(--bs-body-color)'
                                                                    }}
                                                                    step="0.01"
                                                                    min="0"
                                                                />
                                                            </td>
                                                        ))}

                                                        {/* Overtime Subcategories - only show if overtime subcategories exist */}
                                                        {getSubcategoryKeys(excelData, 'overtime').length > 0 && getSubcategoryKeys(excelData, 'overtime').map(key => (
                                                            <td key={`overtime_${key}_${record.id}`} style={{
                                                                width: columnWidths.overtime,
                                                                border: '1px solid var(--bs-border-color)',
                                                                padding: '6px',
                                                                verticalAlign: 'middle'
                                                            }}>
                                                                <Form.Control
                                                                    type="number"
                                                                    size="sm"
                                                                    value={getSubcategoryValue(record, 'overtime', key)}
                                                                    onChange={(e) => handleExcelDataUpdateEnhanced(record.id, 'overtime', e.target.value, key)}
                                                                    disabled={uiPermissions.isReadOnly || isPaid || isApproved}
                                                                    autoComplete="off"
                                                                    spellCheck={false}
                                                                    style={{
                                                                        fontSize: '11px',
                                                                        border: '1px solid var(--bs-border-color)',
                                                                        borderRadius: '4px',
                                                                        textAlign: 'right',
                                                                        height: '32px',
                                                                        backgroundColor: uiPermissions.isReadOnly || isPaid || isApproved ? 'var(--bs-secondary-bg)' : 'var(--bs-body-bg)',
                                                                        color: 'var(--bs-body-color)'
                                                                    }}
                                                                    step="0.01"
                                                                    min="0"
                                                                />
                                                            </td>
                                                        ))}

                                                        {/* Bonuses Subcategories */}
                                                        {getSubcategoryKeys(excelData, 'bonuses').map(key => (
                                                            <td key={`bonuses_${key}_${record.id}`} style={{
                                                                width: columnWidths.bonuses,
                                                                border: '1px solid var(--bs-border-color)',
                                                                padding: '6px',
                                                                verticalAlign: 'middle'
                                                            }}>
                                                                <Form.Control
                                                                    type="number"
                                                                    size="sm"
                                                                    value={getSubcategoryValue(record, 'bonuses', key)}
                                                                    onChange={(e) => handleExcelDataUpdate(record.id, 'bonuses', e.target.value, key)}
                                                                    disabled={uiPermissions.isReadOnly || isPaid || isApproved}
                                                                    autoComplete="off"
                                                                    spellCheck={false}
                                                                    style={{
                                                                        fontSize: '11px',
                                                                        border: '1px solid var(--bs-border-color)',
                                                                        borderRadius: '4px',
                                                                        textAlign: 'right',
                                                                        height: '32px',
                                                                        backgroundColor: uiPermissions.isReadOnly || isPaid || isApproved ? 'var(--bs-secondary-bg)' : 'var(--bs-body-bg)',
                                                                        color: 'var(--bs-body-color)'
                                                                    }}
                                                                    step="0.01"
                                                                    min="0"
                                                                />
                                                            </td>
                                                        ))}

                                                        {/* Remaining Amount After Company Tax Policy Subcategories */}
                                                        {getSubcategoryKeys(excelData, 'remaining_amount_after_company_tax_policy').map(key => (
                                                            <td key={`remaining_tax_${key}_${record.id}`} style={{
                                                                width: columnWidths.remaining_tax,
                                                                border: '1px solid var(--bs-border-color)',
                                                                padding: '6px',
                                                                verticalAlign: 'middle'
                                                            }}>
                                                                <Form.Control
                                                                    type="number"
                                                                    size="sm"
                                                                    value={getSubcategoryValue(record, 'remaining_amount_after_company_tax_policy', key)}
                                                                    onChange={(e) => handleExcelDataUpdate(record.id, 'remaining_amount_after_company_tax_policy', e.target.value, key)}
                                                                    disabled={uiPermissions.isReadOnly || isPaid || isApproved}
                                                                    autoComplete="off"
                                                                    spellCheck={false}
                                                                    style={{
                                                                        fontSize: '11px',
                                                                        border: '1px solid var(--bs-border-color)',
                                                                        borderRadius: '4px',
                                                                        textAlign: 'right',
                                                                        height: '32px',
                                                                        backgroundColor: uiPermissions.isReadOnly || isPaid || isApproved ? 'var(--bs-secondary-bg)' : 'var(--bs-body-bg)',
                                                                        color: 'var(--bs-body-color)'
                                                                    }}
                                                                    step="0.01"
                                                                    min="0"
                                                                />
                                                            </td>
                                                        ))}

                                                        {/* Total Benefits (Non-editable) */}
                                                        <td style={{
                                                            width: columnWidths.totalAllowances,
                                                            border: '1px solid var(--bs-border-color)',
                                                            padding: '12px 8px',
                                                            verticalAlign: 'middle',
                                                            backgroundColor: '#f0f8ff',
                                                            textAlign: 'right'
                                                        }}>
                                                            <div className="fw-bold" style={{ fontSize: '13px', color: '#0066cc' }}>
                                                                {formatCurrency(
                                                                    Object.values(record.allowances || {}).reduce((sum, val) => sum + Math.max(0, parseFloat(val) || 0), 0) +
                                                                    Object.values(record.overtime || {}).reduce((sum, val) => sum + Math.max(0, parseFloat(val) || 0), 0) +
                                                                    Object.values(record.bonuses || {}).reduce((sum, val) => sum + Math.max(0, parseFloat(val) || 0), 0) +
                                                                    Object.values(record.remaining_amount_after_company_tax_policy || {}).reduce((sum, val) => sum + Math.max(0, parseFloat(val) || 0), 0)
                                                                )}
                                                            </div>
                                                        </td>

                                                        {/* Gross Pay (Non-editable) */}
                                                        <td style={{
                                                            width: columnWidths.grossSalary,
                                                            border: '1px solid var(--bs-border-color)',
                                                            padding: '12px 8px',
                                                            verticalAlign: 'middle',
                                                            backgroundColor: 'var(--bs-primary-bg-subtle)',
                                                            textAlign: 'right'
                                                        }}>
                                                            <div className="fw-bold" style={{ fontSize: '13px', color: 'var(--bs-primary-text-emphasis)' }}>
                                                                {formatCurrency(Math.max(0, parseFloat(record.gross_salary) || 0))}
                                                            </div>
                                                        </td>

                                                        {/* Attendance Deductions - Absent Deduction */}
                                                        <td style={{
                                                            width: '120px',
                                                            border: '1px solid var(--bs-border-color)',
                                                            padding: '6px',
                                                            verticalAlign: 'middle'
                                                        }}>
                                                            <Form.Control
                                                                type="number"
                                                                size="sm"
                                                                value={Math.max(0, getSubcategoryValue(record, 'attendance_deductions', 'Absent Deduction') || 0)}
                                                                onChange={(e) => handleExcelDataUpdateEnhanced(record.id, 'attendance_deductions', Math.max(0, parseFloat(e.target.value) || 0), 'Absent Deduction')}
                                                                disabled={uiPermissions.isReadOnly || isPaid || isApproved}
                                                                style={{
                                                                    fontSize: '11px',
                                                                    border: '1px solid var(--bs-border-color)',
                                                                    borderRadius: '4px',
                                                                    textAlign: 'right',
                                                                    height: '32px',
                                                                    backgroundColor: uiPermissions.isReadOnly || isPaid || isApproved ? 'var(--bs-secondary-bg)' : '#fff0f0'
                                                                }}
                                                                step="0.01"
                                                                min="0"
                                                            />
                                                        </td>

                                                        {/* Attendance Deductions - Late Deduction */}
                                                        <td style={{
                                                            width: '120px',
                                                            border: '1px solid var(--bs-border-color)',
                                                            padding: '6px',
                                                            verticalAlign: 'middle'
                                                        }}>
                                                            <Form.Control
                                                                type="number"
                                                                size="sm"
                                                                value={Math.max(0, getSubcategoryValue(record, 'attendance_deductions', 'Late Deduction') || 0)} // Changed from 'Late Penalty' to 'Late Deduction'
                                                                onChange={(e) => handleExcelDataUpdateEnhanced(record.id, 'attendance_deductions', Math.max(0, parseFloat(e.target.value) || 0), 'Late Deduction')} // Changed from 'Late Penalty' to 'Late Deduction'
                                                                disabled={uiPermissions.isReadOnly || isPaid || isApproved}
                                                                style={{
                                                                    fontSize: '11px',
                                                                    border: '1px solid var(--bs-border-color)',
                                                                    borderRadius: '4px',
                                                                    textAlign: 'right',
                                                                    height: '32px',
                                                                    backgroundColor: uiPermissions.isReadOnly || isPaid || isApproved ? 'var(--bs-secondary-bg)' : '#fff0f0'
                                                                }}
                                                                step="0.01"
                                                                min="0"
                                                            />
                                                        </td>

                                                        {/* Total Income (Non-editable) */}
                                                        <td style={{
                                                            width: columnWidths.totalIncome,
                                                            border: '1px solid var(--bs-border-color)',
                                                            padding: '12px 8px',
                                                            verticalAlign: 'middle',
                                                            backgroundColor: '#e2f4ff',
                                                            textAlign: 'right'
                                                        }}>
                                                            <div className="fw-bold" style={{ fontSize: '13px', color: '#004085' }}>
                                                                {formatCurrency(Math.max(0,
                                                                    (parseFloat(record.gross_salary) || 0) -
                                                                    (Math.max(0, getSubcategoryValue(record, 'attendance_deductions', 'Absent Deduction') || 0)) -
                                                                    (Math.max(0, getSubcategoryValue(record, 'attendance_deductions', 'Late Deduction') || 0)) // Changed from 'Late Penalty' to 'Late Deduction'
                                                                ))}
                                                            </div>
                                                        </td>

                                                        {/* Other Deductions - Regular Deductions */}
                                                        {getSubcategoryKeys(excelData, 'regular_deductions').map(key => (
                                                            <td key={`regular_${key}_${record.id}`} style={{
                                                                width: '120px',
                                                                border: '1px solid var(--bs-border-color)',
                                                                padding: '6px',
                                                                verticalAlign: 'middle'
                                                            }}>
                                                                <Form.Control
                                                                    type="number"
                                                                    size="sm"
                                                                    value={Math.max(0, getSubcategoryValue(record, 'regular_deductions', key) || 0)}
                                                                    onChange={(e) => handleExcelDataUpdateEnhanced(record.id, 'regular_deductions', Math.max(0, parseFloat(e.target.value) || 0), key)}
                                                                    disabled={uiPermissions.isReadOnly || isPaid || isApproved}
                                                                    style={{
                                                                        fontSize: '11px',
                                                                        border: '1px solid var(--bs-border-color)',
                                                                        borderRadius: '4px',
                                                                        textAlign: 'right',
                                                                        height: '32px',
                                                                        backgroundColor: uiPermissions.isReadOnly || isPaid || isApproved ? 'var(--bs-secondary-bg)' : 'var(--bs-body-bg)'
                                                                    }}
                                                                    step="0.01"
                                                                    min="0"
                                                                />
                                                            </td>
                                                        ))}

                                                        {/* Other Deductions - Tax Deductions */}
                                                        {getSubcategoryKeys(excelData, 'tax_deductions').map(key => (
                                                            <td key={`tax_${key}_${record.id}`} style={{
                                                                width: '120px',
                                                                border: '1px solid var(--bs-border-color)',
                                                                padding: '6px',
                                                                verticalAlign: 'middle'
                                                            }}>
                                                                <Form.Control
                                                                    type="number"
                                                                    size="sm"
                                                                    value={Math.max(0, getSubcategoryValue(record, 'tax_deductions', key) || 0)}
                                                                    onChange={(e) => handleExcelDataUpdateEnhanced(record.id, 'tax_deductions', Math.max(0, parseFloat(e.target.value) || 0), key)}
                                                                    disabled={uiPermissions.isReadOnly || isPaid || isApproved}
                                                                    style={{
                                                                        fontSize: '11px',
                                                                        border: '1px solid var(--bs-border-color)',
                                                                        borderRadius: '4px',
                                                                        textAlign: 'right',
                                                                        height: '32px',
                                                                        backgroundColor: uiPermissions.isReadOnly || isPaid || isApproved ? 'var(--bs-secondary-bg)' : 'var(--bs-body-bg)'
                                                                    }}
                                                                    step="0.01"
                                                                    min="0"
                                                                />
                                                            </td>
                                                        ))}

                                                        {/* Other Deductions - Loan Deductions */}
                                                        {getSubcategoryKeys(excelData, 'loan_deductions').map(key => (
                                                            <td key={`loan_${key}_${record.id}`} style={{
                                                                width: '120px',
                                                                border: '1px solid var(--bs-border-color)',
                                                                padding: '6px',
                                                                verticalAlign: 'middle'
                                                            }}>
                                                                <Form.Control
                                                                    type="number"
                                                                    size="sm"
                                                                    value={Math.max(0, getSubcategoryValue(record, 'loan_deductions', key) || 0)}
                                                                    onChange={(e) => handleExcelDataUpdateEnhanced(record.id, 'loan_deductions', Math.max(0, parseFloat(e.target.value) || 0), key)}
                                                                    disabled={uiPermissions.isReadOnly || isPaid || isApproved} // Changed: Now editable
                                                                    style={{
                                                                        fontSize: '11px',
                                                                        border: '1px solid var(--bs-border-color)',
                                                                        borderRadius: '4px',
                                                                        textAlign: 'right',
                                                                        height: '32px',
                                                                        backgroundColor: uiPermissions.isReadOnly || isPaid || isApproved ? 'var(--bs-secondary-bg)' : 'var(--bs-body-bg)' // Changed: Now uses normal background when editable
                                                                    }}
                                                                    step="0.01"
                                                                    min="0"
                                                                />
                                                            </td>
                                                        ))}

                                                        {/* Other Deductions - Advance Deductions */}
                                                        {getSubcategoryKeys(excelData, 'advance_deductions').map(key => (
                                                            <td key={`advance_${key}_${record.id}`} style={{
                                                                width: '120px',
                                                                border: '1px solid var(--bs-border-color)',
                                                                padding: '6px',
                                                                verticalAlign: 'middle'
                                                            }}>
                                                                <Form.Control
                                                                    type="number"
                                                                    size="sm"
                                                                    value={Math.max(0, getSubcategoryValue(record, 'advance_deductions', key) || 0)}
                                                                    onChange={(e) => handleExcelDataUpdateEnhanced(record.id, 'advance_deductions', Math.max(0, parseFloat(e.target.value) || 0), key)}
                                                                    disabled={uiPermissions.isReadOnly || isPaid || isApproved} // Changed: Now editable
                                                                    style={{
                                                                        fontSize: '11px',
                                                                        border: '1px solid var(--bs-border-color)',
                                                                        borderRadius: '4px',
                                                                        textAlign: 'right',
                                                                        height: '32px',
                                                                        backgroundColor: uiPermissions.isReadOnly || isPaid || isApproved ? 'var(--bs-secondary-bg)' : 'var(--bs-body-bg)' // Changed: Now uses normal background when editable
                                                                    }}
                                                                    step="0.01"
                                                                    min="0"
                                                                />
                                                            </td>
                                                        ))}

                                                        {/* Other Deductions - Outstanding Deductions */}
                                                        {getSubcategoryKeys(excelData, 'outstanding_deductions').map(key => (
                                                            <td key={`outstanding_${key}_${record.id}`} style={{
                                                                width: '120px',
                                                                border: '1px solid var(--bs-border-color)',
                                                                padding: '6px',
                                                                verticalAlign: 'middle'
                                                            }}>
                                                                <div style={{
                                                                    fontSize: '11px',
                                                                    textAlign: 'right',
                                                                    padding: '8px',
                                                                    backgroundColor: 'var(--bs-secondary-bg)',
                                                                    borderRadius: '4px'
                                                                }}>
                                                                    {formatUpdateCurrency(Math.max(0, getSubcategoryValue(record, 'outstanding_deductions', key) || 0))}
                                                                </div>
                                                            </td>
                                                        ))}

                                                        {/* Adjust Column (Total Outstanding Deductions) */}
                                                        <td style={{
                                                            width: '120px',
                                                            border: '1px solid var(--bs-border-color)',
                                                            padding: '12px 8px',
                                                            verticalAlign: 'middle',
                                                            backgroundColor: '#f8d7da',
                                                            textAlign: 'right'
                                                        }}>
                                                            <div className="fw-bold" style={{ fontSize: '13px', color: '#721c24' }}>
                                                                {formatCurrency(Math.max(0,
                                                                    Object.values(record.outstanding_deductions || {}).reduce((sum, val) => sum + Math.max(0, parseFloat(val) || 0), 0)
                                                                ))}
                                                            </div>
                                                        </td>

                                                        {/* Total Deductions (Non-editable) - excluding attendance deductions */}
                                                        <td style={{
                                                            width: columnWidths.totalDeductions,
                                                            border: '1px solid var(--bs-border-color)',
                                                            padding: '12px 8px',
                                                            verticalAlign: 'middle',
                                                            backgroundColor: '#ffe7e7',
                                                            textAlign: 'right'
                                                        }}>
                                                            <div className="fw-bold" style={{ fontSize: '13px', color: '#cc0000' }}>
                                                                {formatCurrency(Math.max(0,
                                                                    Object.values(record.regular_deductions || {}).reduce((sum, val) => sum + Math.max(0, parseFloat(val) || 0), 0) +
                                                                    Object.values(record.tax_deductions || {}).reduce((sum, val) => sum + Math.max(0, parseFloat(val) || 0), 0) +
                                                                    Object.values(record.loan_deductions || {}).reduce((sum, val) => sum + Math.max(0, parseFloat(val) || 0), 0) +
                                                                    Object.values(record.advance_deductions || {}).reduce((sum, val) => sum + Math.max(0, parseFloat(val) || 0), 0) +
                                                                    Object.values(record.outstanding_deductions || {}).reduce((sum, val) => sum + Math.max(0, parseFloat(val) || 0), 0)
                                                                ))}
                                                            </div>
                                                        </td>

                                                        {/* Net Wages (Non-editable) */}
                                                        <td style={{
                                                            width: columnWidths.netSalary,
                                                            border: '1px solid var(--bs-border-color)',
                                                            padding: '12px 8px',
                                                            verticalAlign: 'middle',
                                                            backgroundColor: 'var(--bs-success-bg-subtle)',
                                                            textAlign: 'right'
                                                        }}>
                                                            <div className="fw-bold" style={{ fontSize: '13px', color: 'var(--bs-success-text-emphasis)' }}>
                                                                {formatCurrency(Math.max(0, parseFloat(record.net_salary) || 0))}
                                                            </div>
                                                        </td>

                                                        {/* Outstanding This Month - Now Editable */}
                                                        {getSubcategoryKeys(excelData, 'outstanding_deductions_for_current_month').map(key => (
                                                            <td key={`outstanding_current_${key}_${record.id}`} style={{
                                                                width: '120px',
                                                                border: '1px solid var(--bs-border-color)',
                                                                padding: '6px',
                                                                verticalAlign: 'middle'
                                                            }}>
                                                                <Form.Control
                                                                    type="number"
                                                                    size="sm"
                                                                    value={Math.max(0, getSubcategoryValue(record, 'outstanding_deductions_for_current_month', key) || 0)}
                                                                    onChange={(e) => handleExcelDataUpdateEnhanced(record.id, 'outstanding_deductions_for_current_month', Math.max(0, parseFloat(e.target.value) || 0), key)}
                                                                    disabled={uiPermissions.isReadOnly || isPaid || isApproved}
                                                                    style={{
                                                                        fontSize: '11px',
                                                                        border: '1px solid var(--bs-border-color)',
                                                                        borderRadius: '4px',
                                                                        textAlign: 'right',
                                                                        height: '32px',
                                                                        backgroundColor: uiPermissions.isReadOnly || isPaid || isApproved ? 'var(--bs-secondary-bg)' : '#fff2cc'
                                                                    }}
                                                                    step="0.01"
                                                                    min="0"
                                                                />
                                                            </td>
                                                        ))}

                                                        {/* Total Outstanding This Month - Always Show */}
                                                        <td style={{
                                                            width: '120px',
                                                            border: '1px solid var(--bs-border-color)',
                                                            padding: '12px 8px',
                                                            verticalAlign: 'middle',
                                                            backgroundColor: '#fff2cc',
                                                            textAlign: 'right'
                                                        }}>
                                                            <div className="fw-bold" style={{ fontSize: '13px', color: '#b45309' }}>
                                                                {formatCurrency(Math.max(0,
                                                                    Object.values(record.outstanding_deductions_for_current_month || {}).reduce((sum, val) => sum + Math.max(0, parseFloat(val) || 0), 0)
                                                                ))}
                                                            </div>
                                                        </td>

                                                        {/* Outstanding - same as before */}
                                                        {/* Total Outstanding with value display */}
                                                        <td style={{
                                                            width: columnWidths.totalOutstanding,
                                                            border: '1px solid var(--bs-border-color)',
                                                            padding: '8px',
                                                            verticalAlign: 'middle',
                                                            textAlign: 'center'
                                                        }}>
                                                            <div className="d-flex flex-column align-items-center gap-1">
                                                                {/* Calculate total outstanding amount */}
                                                                {(() => {
                                                                    const totalOutstanding = record.outstanding_items && record.outstanding_items.length > 0
                                                                        ? record.outstanding_items.reduce((total, item) => total + (parseFloat(item.total_outstanding) || 0), 0)
                                                                        : 0;

                                                                    return totalOutstanding > 0 ? (
                                                                        <>
                                                                            <div className="fw-bold text-warning" style={{ fontSize: '12px' }}>
                                                                                {formatCurrency(totalOutstanding)}
                                                                            </div>
                                                                            <Button
                                                                                variant="outline-warning"
                                                                                size="sm"
                                                                                onClick={() => handleShowOutstandingItems(record)}
                                                                                title="View Outstanding Items"
                                                                                style={{ fontSize: '11px', padding: '4px 8px' }}
                                                                            >
                                                                                <IconifyIcon icon="solar:clipboard-list-broken" className="me-1" />
                                                                                {record.outstanding_items ? record.outstanding_items.length : 0}
                                                                            </Button>
                                                                        </>
                                                                    ) : (
                                                                        <Button
                                                                            variant="outline-secondary"
                                                                            size="sm"
                                                                            onClick={() => {
                                                                                setSelectedOutstandingItems([]);
                                                                                setSelectedEmployeeForOutstanding(record.employee_name);
                                                                                setShowOutstandingModal(true);
                                                                            }}
                                                                            title="View Outstanding Items"
                                                                            style={{ fontSize: '11px', padding: '4px 8px' }}
                                                                        >
                                                                            <IconifyIcon icon="solar:clipboard-broken" className="me-1" />
                                                                            0
                                                                        </Button>
                                                                    );
                                                                })()}
                                                            </div>
                                                        </td>

                                                        {/* Details Button - same as before */}
                                                        <td style={{
                                                            width: columnWidths.details,
                                                            border: '1px solid var(--bs-border-color)',
                                                            padding: '8px',
                                                            verticalAlign: 'middle',
                                                            textAlign: 'center'
                                                        }}>
                                                            <Button
                                                                variant="outline-info"
                                                                size="sm"
                                                                onClick={() => handleShowLineItems(record)}
                                                                title="View Line Items"
                                                                style={{ fontSize: '12px', padding: '4px 8px' }}
                                                                disabled={submitting}
                                                            >
                                                                <IconifyIcon icon="solar:list-broken" className="me-1" />
                                                                Items
                                                            </Button>
                                                        </td>

                                                        {isApproved && (
                                                            <td style={{
                                                                width: '80px',
                                                                border: '1px solid var(--bs-border-color)',
                                                                padding: '8px',
                                                                verticalAlign: 'middle',
                                                                textAlign: 'center',
                                                                backgroundColor: employeeDisbursementStatus[record.employee_id_display || record.employee_id] === true ? '#f0fdf4' : 'transparent'
                                                            }}>
                                                                {(() => {
                                                                    const empId = record.employee_id_display || record.employee_id;
                                                                    const isPaid = employeeDisbursementStatus[empId] === true;

                                                                    if (isPaid) {
                                                                        // Already paid (is_paid: true) - show permanent green checkmark
                                                                        return (
                                                                            <div style={{
                                                                                display: 'flex',
                                                                                alignItems: 'center',
                                                                                justifyContent: 'center',
                                                                                color: '#16a34a',
                                                                                flexDirection: 'column'
                                                                            }}>
                                                                                <IconifyIcon
                                                                                    icon="solar:check-circle-bold"
                                                                                    style={{ fontSize: '24px' }}
                                                                                />
                                                                                <small className="text-success mt-1" style={{ fontSize: '9px', fontWeight: '600' }}>
                                                                                    PAID
                                                                                </small>
                                                                            </div>
                                                                        );
                                                                    } else if (empId) {
                                                                        // Not paid (is_paid: false) - show clickable checkbox
                                                                        return (
                                                                            <Form.Check
                                                                                type="checkbox"
                                                                                checked={selectedEmployeesForDisbursement.some(id =>
                                                                                    id?.toString() === empId.toString()
                                                                                )}
                                                                                onChange={(e) => {
                                                                                    e.stopPropagation();
                                                                                    handleDisbursementCheckbox(empId);
                                                                                }}
                                                                                disabled={isDisbursing}
                                                                                style={{
                                                                                    transform: 'scale(1.3)',
                                                                                    cursor: isDisbursing ? 'not-allowed' : 'pointer'
                                                                                }}
                                                                            />
                                                                        );
                                                                    } else {
                                                                        return <small className="text-muted">No ID</small>;
                                                                    }
                                                                })()}
                                                            </td>
                                                        )}

                                                        {/* Remarks Column */}
                                                        <td style={{
                                                            width: '200px',
                                                            border: '1px solid var(--bs-border-color)',
                                                            padding: '6px',
                                                            verticalAlign: 'middle'
                                                        }}>
                                                            <Form.Control
                                                                as="textarea"
                                                                rows={2}
                                                                size="sm"
                                                                value={record.remarks || ''}
                                                                onChange={(e) => handleExcelDataUpdateEnhanced(record.id, 'remarks', e.target.value)}
                                                                disabled={uiPermissions.isReadOnly || isPaid || isApproved}
                                                                placeholder="Add remarks..."
                                                                style={{
                                                                    fontSize: '11px',
                                                                    border: '1px solid var(--bs-border-color)',
                                                                    borderRadius: '4px',
                                                                    resize: 'vertical',
                                                                    minHeight: '60px',
                                                                    backgroundColor: uiPermissions.isReadOnly || isPaid || isApproved ? 'var(--bs-secondary-bg)' : 'var(--bs-body-bg)',
                                                                    color: 'var(--bs-body-color)'
                                                                }}
                                                            />
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </CardBody>

                                {/* Fixed Footer */}
                                <CardFooter className="border-top" style={{
                                    position: 'sticky',
                                    bottom: 0,
                                    zIndex: 1020,
                                    backgroundColor: 'var(--bs-tertiary-bg)',
                                    borderTop: '1px solid var(--bs-border-color)'
                                }}>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <div className="d-flex align-items-center gap-4">
                                            <div className="text-center">
                                                <small className="text-muted d-block">Total Gross Salary</small>
                                                <div className="fw-bold text-secondary">{formatCurrency(
                                                    sortedAndFilteredExcelData.reduce((sum, record) =>
                                                        sum + Math.max(0, parseFloat(record.base_salary) || 0), 0
                                                    )
                                                )}</div>
                                            </div>
                                            <div className="text-center">
                                                <small className="text-muted d-block">Total Gross Pay</small>
                                                <div className="fw-bold text-primary">{formatCurrency(totals.totalGross)}</div>
                                            </div>
                                            <div className="text-center">
                                                <small className="text-muted d-block">Total Income</small>
                                                <div className="fw-bold text-info">{formatCurrency(totals.totalIncome)}</div>
                                            </div>
                                            <div className="text-center">
                                                <small className="text-muted d-block">Total Deduction</small>
                                                <div className="fw-bold text-danger">{formatCurrency(
                                                    totals.totalAttendanceDeductions + totals.totalOtherDeductions
                                                )}</div>
                                            </div>
                                            <div className="text-center">
                                                <small className="text-muted d-block">Total Net Wages</small>
                                                <div className="fw-bold text-success">{formatCurrency(totals.totalNet)}</div>
                                            </div>
                                            <Button
                                                variant="link"
                                                size="sm"
                                                className="p-0 text-decoration-none"
                                                onClick={() => setShowDeductionBreakdownModal(true)}
                                                style={{ fontSize: '11px' }}
                                            >
                                                <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                                View Breakdown
                                            </Button>
                                        </div>

                                        <div className="text-muted">
                                            • {sortedAndFilteredExcelData.length} employees
                                            {searchTerm && sortedAndFilteredExcelData.length !== excelData.length && (
                                                <span className="text-info ms-1">(filtered from {excelData.length})</span>
                                            )}
                                            {hasExcelChanges && (
                                                <span className="text-warning ms-2">• Unsaved changes</span>
                                            )}
                                            {Object.keys(validationErrors).length > 0 && (
                                                <span className="text-danger ms-2">• {Math.ceil(Object.keys(validationErrors).length / 3)} validation errors</span>
                                            )}
                                        </div>
                                    </div>
                                </CardFooter>
                            </Card>
                        </Col>
                    </Row>

                    {/* Update Error Modal */}
                    <Modal
                        show={showUpdateErrorModal}
                        onHide={() => {
                            setShowUpdateErrorModal(false);
                            setUpdateErrorData(null);
                        }}
                        size="xl"
                        centered
                    >
                        <Modal.Header closeButton>
                            <Modal.Title>
                                <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                Update Errors
                            </Modal.Title>
                        </Modal.Header>
                        <Modal.Body>
                            {updateErrorData && (
                                <div>
                                    {/* Summary */}
                                    <Row className="mb-4">
                                        <Col md={4}>
                                            <Card className="border-0 bg-success bg-opacity-10">
                                                <CardBody className="text-center py-3">
                                                    <IconifyIcon icon="solar:check-circle-broken" className="text-success fs-24 mb-2" />
                                                    <h5 className="mb-1 text-success">{updateErrorData.successful_updates || 0}</h5>
                                                    <p className="text-muted mb-0 fs-12">Successful Updates</p>
                                                </CardBody>
                                            </Card>
                                        </Col>
                                        <Col md={4}>
                                            <Card className="border-0 bg-danger bg-opacity-10">
                                                <CardBody className="text-center py-3">
                                                    <IconifyIcon icon="solar:close-circle-broken" className="text-danger fs-24 mb-2" />
                                                    <h5 className="mb-1 text-danger">{updateErrorData.failed_updates?.length || 0}</h5>
                                                    <p className="text-muted mb-0 fs-12">Failed Updates</p>
                                                </CardBody>
                                            </Card>
                                        </Col>
                                        <Col md={4}>
                                            <Card className="border-0 bg-info bg-opacity-10">
                                                <CardBody className="text-center py-3">
                                                    <IconifyIcon icon="solar:document-broken" className="text-info fs-24 mb-2" />
                                                    <h5 className="mb-1 text-info">{(updateErrorData.successful_updates || 0) + (updateErrorData.failed_updates?.length || 0)}</h5>
                                                    <p className="text-muted mb-0 fs-12">Total Attempts</p>
                                                </CardBody>
                                            </Card>
                                        </Col>
                                    </Row>

                                    {/* Failed Updates Details */}
                                    {updateErrorData.failed_updates && updateErrorData.failed_updates.length > 0 && (
                                        <div className="mb-4">
                                            <h6 className="text-danger mb-3">
                                                <IconifyIcon icon="solar:close-circle-broken" className="me-2" />
                                                Failed Updates ({updateErrorData.failed_updates.length})
                                            </h6>
                                            <div className="table-responsive" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                                                <Table striped size="sm" className="mb-0">
                                                    <thead className="table-danger">
                                                        <tr>
                                                            <th style={{ width: '120px' }}>Employee ID</th>
                                                            <th style={{ width: '200px' }}>Employee Name</th>
                                                            <th>Error Details</th>
                                                            <th style={{ width: '100px' }}>Action</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {updateErrorData.failed_updates.map((failedRecord, index) => {
                                                            // Extract readable error message
                                                            const errorMessage = failedRecord.error
                                                                .replace(/\[ErrorDetail\(string="([^"]+)"[^)]*\)\]/g, '$1')
                                                                .replace(/Error occurred when updating payroll record for employee[^:]*:/g, '')
                                                                .trim();

                                                            return (
                                                                <tr key={index}>
                                                                    <td className="fw-medium">{failedRecord.employee_id}</td>
                                                                    <td>{failedRecord.employee_name}</td>
                                                                    <td>
                                                                        <div className="d-flex align-items-start">
                                                                            <IconifyIcon icon="solar:danger-triangle-broken" className="text-danger me-2 mt-1 flex-shrink-0" />
                                                                            <span className="small text-danger">{errorMessage}</span>
                                                                        </div>
                                                                    </td>
                                                                    <td>
                                                                        <Button
                                                                            variant="outline-primary"
                                                                            size="sm"
                                                                            onClick={() => {
                                                                                // Find and scroll to the employee in the table
                                                                                const searchInput = document.querySelector('input[placeholder*="Search by employee"]');
                                                                                if (searchInput) {
                                                                                    searchInput.value = failedRecord.employee_id;
                                                                                    searchInput.dispatchEvent(new Event('input', { bubbles: true }));
                                                                                    setSearchTerm(failedRecord.employee_id);
                                                                                }
                                                                                setShowUpdateErrorModal(false);
                                                                                setUpdateErrorData(null);
                                                                            }}
                                                                            title="Find Employee"
                                                                        >
                                                                            <IconifyIcon icon="solar:magnifer-broken" />
                                                                        </Button>
                                                                    </td>
                                                                </tr>
                                                            );
                                                        })}
                                                    </tbody>
                                                </Table>
                                            </div>
                                        </div>
                                    )}

                                    {/* Action Notice */}
                                    <Alert variant="info" className="mb-0">
                                        <div className="d-flex align-items-center">
                                            <IconifyIcon icon="solar:info-circle-broken" className="me-2 fs-18" />
                                            <div>
                                                <strong>Next Steps:</strong>
                                                <div className="mt-1">
                                                    Fix the validation errors shown above and try saving again. Most common issues are related to working days equations not balancing correctly.
                                                </div>
                                            </div>
                                        </div>
                                    </Alert>
                                </div>
                            )}
                        </Modal.Body>
                        <Modal.Footer>
                            <Button
                                variant="secondary"
                                onClick={() => {
                                    setShowUpdateErrorModal(false);
                                    setUpdateErrorData(null);
                                }}
                            >
                                Close
                            </Button>
                        </Modal.Footer>
                    </Modal>

                    {/* Deduction Breakdown Modal */}
                    <Modal
                        show={showDeductionBreakdownModal}
                        onHide={() => setShowDeductionBreakdownModal(false)}
                        size="xl"
                        centered
                    >
                        <Modal.Header closeButton>
                            <Modal.Title>
                                <IconifyIcon icon="solar:calculator-broken" className="me-2" />
                                Payroll Summary Breakdown - {currentPayrollRun?.run_name}
                            </Modal.Title>
                        </Modal.Header>
                        <Modal.Body>
                            <Row>
                                {/* Summary Cards */}
                                <Col md={12} className="mb-4">
                                    <Row>
                                        <Col md={3}>
                                            <Card className="border-0 bg-secondary bg-opacity-10">
                                                <CardBody className="text-center py-3">
                                                    <IconifyIcon icon="solar:wallet-broken" className="text-secondary fs-24 mb-2" />
                                                    <h4 className="mb-1 text-secondary">{formatCurrency(
                                                        sortedAndFilteredExcelData.reduce((sum, record) =>
                                                            sum + Math.max(0, parseFloat(record.base_salary) || 0), 0
                                                        )
                                                    )}</h4>
                                                    <p className="text-muted mb-0">Total Gross Salary</p>
                                                </CardBody>
                                            </Card>
                                        </Col>
                                        <Col md={3}>
                                            <Card className="border-0 bg-primary bg-opacity-10">
                                                <CardBody className="text-center py-3">
                                                    <IconifyIcon icon="solar:money-bag-broken" className="text-primary fs-24 mb-2" />
                                                    <h4 className="mb-1 text-primary">{formatCurrency(totals.totalGross)}</h4>
                                                    <p className="text-muted mb-0">Total Gross Pay</p>
                                                </CardBody>
                                            </Card>
                                        </Col>
                                        <Col md={3}>
                                            <Card className="border-0 bg-info bg-opacity-10">
                                                <CardBody className="text-center py-3">
                                                    <IconifyIcon icon="solar:chart-square-broken" className="text-info fs-24 mb-2" />
                                                    <h4 className="mb-1 text-info">{formatCurrency(totals.totalIncome)}</h4>
                                                    <p className="text-muted mb-0">Total Income</p>
                                                </CardBody>
                                            </Card>
                                        </Col>
                                        <Col md={3}>
                                            <Card className="border-0 bg-success bg-opacity-10">
                                                <CardBody className="text-center py-3">
                                                    <IconifyIcon icon="solar:wallet-money-broken" className="text-success fs-24 mb-2" />
                                                    <h4 className="mb-1 text-success">{formatCurrency(totals.totalNet)}</h4>
                                                    <p className="text-muted mb-0">Total Net Wages</p>
                                                </CardBody>
                                            </Card>
                                        </Col>
                                    </Row>
                                </Col>

                                {/* Detailed Breakdown */}
                                <Col md={6}>
                                    <Card>
                                        <CardHeader>
                                            <h6 className="mb-0 text-success">
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                                                Allowances & Benefits
                                            </h6>
                                        </CardHeader>
                                        <CardBody>
                                            <div className="table-responsive">
                                                <Table size="sm" className="mb-0">
                                                    <tbody>
                                                        <tr>
                                                            <td>Total Benefits</td>
                                                            <td className="text-end fw-medium text-success">
                                                                {formatCurrency(totals.totalBenefits)}
                                                            </td>
                                                        </tr>
                                                        <tr>
                                                            <td className="ps-3">• Regular Allowances</td>
                                                            <td className="text-end">{formatCurrency(totals.totalAllowances)}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="ps-3">• Overtime Pay</td>
                                                            <td className="text-end">{formatCurrency(totals.totalOvertime)}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="ps-3">• Bonuses</td>
                                                            <td className="text-end">{formatCurrency(totals.totalBonuses)}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="ps-3">• Tax Benefits</td>
                                                            <td className="text-end">{formatCurrency(totals.totalRemainingTax)}</td>
                                                        </tr>
                                                    </tbody>
                                                </Table>
                                            </div>
                                        </CardBody>
                                    </Card>
                                </Col>

                                <Col md={6}>
                                    <Card>
                                        <CardHeader>
                                            <h6 className="mb-0 text-danger">
                                                <IconifyIcon icon="solar:minus-circle-broken" className="me-2" />
                                                Deductions Breakdown
                                            </h6>
                                        </CardHeader>
                                        <CardBody>
                                            <div className="table-responsive">
                                                <Table size="sm" className="mb-0">
                                                    <tbody>
                                                        <tr className="table-light">
                                                            <td className="fw-bold">Total Deductions</td>
                                                            <td className="text-end fw-bold text-danger">
                                                                {formatCurrency(totals.totalAttendanceDeductions + totals.totalOtherDeductions)}
                                                            </td>
                                                        </tr>
                                                        <tr className="table-warning">
                                                            <td className="fw-medium">Attendance Deductions</td>
                                                            <td className="text-end fw-medium text-warning">
                                                                {formatCurrency(totals.totalAttendanceDeductions)}
                                                            </td>
                                                        </tr>
                                                        <tr>
                                                            <td className="ps-4">• Absent Deductions</td>
                                                            <td className="text-end">{formatCurrency(totals.totalAbsentDeductions)}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="ps-4">• Late Deductions</td>
                                                            <td className="text-end">{formatCurrency(totals.totalLateDeductions)}</td>
                                                        </tr>
                                                        <tr className="table-secondary">
                                                            <td className="fw-medium">Other Deductions</td>
                                                            <td className="text-end fw-medium text-secondary">
                                                                {formatCurrency(totals.totalOtherDeductions)}
                                                            </td>
                                                        </tr>
                                                        <tr>
                                                            <td className="ps-4">• Regular Deductions</td>
                                                            <td className="text-end">{formatCurrency(totals.totalRegularDeductions)}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="ps-4">• Tax Deductions</td>
                                                            <td className="text-end">{formatCurrency(totals.totalTaxDeductions)}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="ps-4">• Loan Deductions</td>
                                                            <td className="text-end">{formatCurrency(totals.totalLoanDeductions)}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="ps-4">• Advance Deductions</td>
                                                            <td className="text-end">{formatCurrency(totals.totalAdvanceDeductions)}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="ps-4">• Outstanding Deductions</td>
                                                            <td className="text-end">{formatCurrency(totals.totalOutstandingDeductions)}</td>
                                                        </tr>
                                                    </tbody>
                                                </Table>
                                            </div>
                                        </CardBody>
                                    </Card>
                                </Col>

                                {/* Outstanding This Month */}
                                <Col md={12} className="mt-3">
                                    <Card>
                                        <CardHeader>
                                            <h6 className="mb-0 text-warning">
                                                <IconifyIcon icon="solar:clock-circle-broken" className="me-2" />
                                                Outstanding This Month
                                            </h6>
                                        </CardHeader>
                                        <CardBody>
                                            <div className="text-center">
                                                <h5 className="text-warning mb-2">{formatCurrency(totals.totalOutstandingThisMonth)}</h5>
                                                <p className="text-muted mb-0">Total outstanding deductions for current month</p>
                                            </div>
                                        </CardBody>
                                    </Card>
                                </Col>

                                {/* Employee Count */}
                                <Col md={12} className="mt-3">
                                    <div className="text-center">
                                        <Badge bg="info" className="px-3 py-2">
                                            <IconifyIcon icon="solar:users-group-rounded-broken" className="me-2" />
                                            {filteredExcelData.length} Employees
                                            {searchTerm && filteredExcelData.length !== excelData.length && (
                                                <span className="ms-2">(filtered from {excelData.length})</span>
                                            )}
                                        </Badge>
                                    </div>
                                </Col>
                            </Row>
                        </Modal.Body>
                        <Modal.Footer>
                            <Button variant="secondary" onClick={() => setShowDeductionBreakdownModal(false)}>
                                Close
                            </Button>
                        </Modal.Footer>
                    </Modal>

                    {/* Outstanding Items Modal */}
                    <Modal
                        show={showOutstandingModal}
                        onHide={() => {
                            setShowOutstandingModal(false);
                            setSelectedOutstandingItems([]);
                            setSelectedEmployeeForOutstanding('');
                        }}
                        size="lg"
                        centered
                    >
                        <Modal.Header closeButton>
                            <Modal.Title>
                                <IconifyIcon icon="solar:clipboard-list-broken" className="me-2" />
                                Outstanding Items - {selectedEmployeeForOutstanding}
                            </Modal.Title>
                        </Modal.Header>
                        <Modal.Body>
                            {selectedOutstandingItems && selectedOutstandingItems.length > 0 ? (
                                <div className="table-responsive">
                                    <Table striped size="sm">
                                        <thead>
                                            <tr>
                                                <th>Employee</th>
                                                <th>Location</th>
                                                <th>Payroll Period</th>
                                                <th style={{ textAlign: 'right' }}>Total Outstanding</th>
                                                <th>Outstanding Items</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {selectedOutstandingItems.map((item, index) => (
                                                <tr key={index}>
                                                    <td>{item.employee_name}</td>
                                                    <td>{item.employee_working_location}</td>
                                                    <td>{item.payroll_run}</td>
                                                    <td style={{ textAlign: 'right' }}>
                                                        <div className="fw-bold text-danger">
                                                            {formatCurrency(item.total_outstanding)}
                                                        </div>
                                                    </td>
                                                    <td>
                                                        {item.outstanding && typeof item.outstanding === 'object' ? (
                                                            <div>
                                                                {Object.entries(item.outstanding).map(([key, value]) => (
                                                                    <div key={key} className="small">
                                                                        <strong>{key}:</strong> {formatCurrency(value)}
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        ) : (
                                                            <span className="text-muted">No details available</span>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </Table>
                                </div>
                            ) : (
                                <div className="text-center py-4">
                                    <IconifyIcon icon="solar:clipboard-broken" className="fs-48 text-muted mb-3" />
                                    <h6 className="text-muted">No Outstanding Items</h6>
                                    <p className="text-muted mb-0">This employee has no outstanding deductions.</p>
                                    <div className="mt-3 p-3 bg-success bg-opacity-10 rounded">
                                        <div className="d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:check-circle-broken" className="text-success me-2 fs-18" />
                                            <span className="text-success fw-medium">All clear! No pending deductions found.</span>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </Modal.Body>
                        <Modal.Footer>
                            <Button
                                variant="secondary"
                                onClick={() => {
                                    setShowOutstandingModal(false);
                                    setSelectedOutstandingItems([]);
                                    setSelectedEmployeeForOutstanding('');
                                }}
                            >
                                Close
                            </Button>
                        </Modal.Footer>
                    </Modal>
                    <Modal show={showExportModal} onHide={() => { setShowExportModal(false); resetExportModal(); }} size="lg" centered>
                        <Modal.Header closeButton>
                            <Modal.Title>
                                <IconifyIcon icon="solar:download-broken" className="me-2" />
                                Export Payroll Data
                            </Modal.Title>
                        </Modal.Header>
                        <Modal.Body>
                            {exportPayrollRun && (
                                <div className="mb-3">
                                    <h6>Payroll Run: {exportPayrollRun.run_name}</h6>
                                    <p className="text-muted">Company: {exportPayrollRun.company_name}</p>
                                </div>
                            )}

                            <Form>
                                <Row className="g-3">
                                    {uiPermissions.canSystemGenerated && (
                                        <Col md={12}>
                                            <Form.Group className="mb-3">
                                                <Form.Check
                                                    type="checkbox"
                                                    id="system-generated-checkbox"
                                                    label="Use System Generated Records"
                                                    checked={systemGenerated}
                                                    onChange={(e) => setSystemGenerated(e.target.checked)}
                                                />
                                                <Form.Text className="text-muted">
                                                    Check this to export system-generated payroll records instead of regular records
                                                </Form.Text>
                                            </Form.Group>
                                        </Col>
                                    )}
                                    <Col md={12}>
                                        <Form.Group>
                                            <Form.Label>Export Type <span className="text-danger">*</span></Form.Label>
                                            <Form.Select
                                                value={exportType}
                                                onChange={(e) => {
                                                    setExportType(e.target.value);
                                                    // Fetch compare runs if compare option is selected
                                                    if (e.target.value === 'compare_payroll' && exportPayrollRun) {
                                                        fetchComparePayrollRuns(exportPayrollRun.company);
                                                    }
                                                }}
                                                required
                                            >
                                                <option value="basic_export">Payroll Report</option>
                                                <option value="main_report">Disbursement Report</option>
                                                <option value="location_reports">Location-wise Reports</option>
                                                <option value="tax_report">Tax Reports by Location</option>
                                                <option value="compare_payroll">Compare Payroll Runs</option>
                                            </Form.Select>
                                            <Form.Text className="text-muted">
                                                {exportType === 'basic_export' && "Export payroll records with salary details"}
                                                {exportType === 'main_report' && "Comprehensive report with employee breakdown and summary totals"}
                                                {exportType === 'location_reports' && "Location-wise payroll summary for the company"}
                                                {exportType === 'tax_report' && "Tax deduction reports grouped by location and payroll run"}
                                                {exportType === 'compare_payroll' && "Compare this payroll run with other payroll runs"}
                                            </Form.Text>
                                        </Form.Group>
                                    </Col>

                                    {exportType !== 'compare_payroll' && (
                                        <Col md={12}>
                                            <Form.Group>
                                                <Form.Label>Export Format <span className="text-danger">*</span></Form.Label>
                                                <Form.Select
                                                    value={exportFormat}
                                                    onChange={(e) => setExportFormat(e.target.value)}
                                                    required
                                                >
                                                    <option value="pdf">PDF (.pdf)</option>
                                                    {uiPermissions.canExportExcel && (
                                                        <option value="excel">Excel (.xlsx)</option>
                                                    )}
                                                </Form.Select>
                                            </Form.Group>
                                        </Col>
                                    )}

                                    {exportType === 'compare_payroll' && (
                                        <>
                                            <Col md={12}>
                                                <Form.Group>
                                                    <Form.Label>Export Format <span className="text-danger">*</span></Form.Label>
                                                    <Form.Select
                                                        value={exportFormat}
                                                        onChange={(e) => setExportFormat(e.target.value)}
                                                        required
                                                    >
                                                        <option value="pdf">PDF (.pdf)</option>
                                                        {uiPermissions.canExportExcel && (
                                                            <option value="excel">Excel (.xlsx)</option>
                                                        )}
                                                    </Form.Select>
                                                </Form.Group>
                                            </Col>
                                            <Col md={12}>
                                                <Form.Group>
                                                    <Form.Label>Base Payroll Run (Selected)</Form.Label>
                                                    <div className="p-3 bg-light rounded border">
                                                        <div className="d-flex align-items-center justify-content-between">
                                                            <div className="d-flex align-items-center">
                                                                <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-3">
                                                                    <IconifyIcon icon="solar:calculator-broken" className="text-primary fs-18" />
                                                                </div>
                                                                <div>
                                                                    <div className="fw-medium text-dark">{exportPayrollRun?.run_name}</div>
                                                                    <small className="text-muted">
                                                                        {exportPayrollRun?.pay_period_name} • {exportPayrollRun?.company_name}
                                                                    </small>
                                                                </div>
                                                            </div>
                                                            <Badge bg="primary" className="px-2 py-1">
                                                                Base Run
                                                            </Badge>
                                                        </div>
                                                    </div>
                                                    <Form.Text className="text-muted">
                                                        This payroll run will be used as the base for comparison
                                                    </Form.Text>
                                                </Form.Group>
                                            </Col>
                                            <Col md={12}>
                                                <Form.Group>
                                                    <Form.Label>Select Payroll Runs to Compare <span className="text-danger">*</span></Form.Label>

                                                    <SearchablePayrollRunDropdown
                                                        payrollRuns={comparePayrollRuns}
                                                        selectedRuns={selectedCompareRuns}
                                                        onSelect={(runId) => {
                                                            setSelectedCompareRuns(prev => [...prev, runId]);
                                                        }}
                                                        onRemove={(runId) => {
                                                            setSelectedCompareRuns(prev => prev.filter(id => id !== runId));
                                                        }}
                                                        placeholder="Search and select payroll runs to compare..."
                                                        baseRunId={exportPayrollRun?.id}
                                                    />

                                                    <Form.Text className="text-muted">
                                                        Search and select payroll runs to compare with <strong>{exportPayrollRun?.run_name}</strong>
                                                        {selectedCompareRuns.length > 0 && (
                                                            <span className="text-success ms-2">
                                                                • {selectedCompareRuns.length} run{selectedCompareRuns.length > 1 ? 's' : ''} selected for comparison
                                                            </span>
                                                        )}
                                                    </Form.Text>
                                                </Form.Group>
                                            </Col>
                                        </>
                                    )}

                                    {(exportType === 'tax_report') && (
                                        <Col md={12}>
                                            <Form.Group className="mb-3">
                                                <Form.Check
                                                    type="checkbox"
                                                    id="include-zero-tax-employees"
                                                    label="Include Zero Tax Employees"
                                                    checked={includeZeroTaxEmployees}
                                                    onChange={(e) => setIncludeZeroTaxEmployees(e.target.checked)}
                                                />
                                                <Form.Text className="text-muted">
                                                    Check this to include employees with zero tax
                                                </Form.Text>
                                            </Form.Group>
                                        </Col>
                                    )}

                                    {(exportType === 'basic_export' || exportType === 'location_reports' || exportType === 'tax_report') && (
                                        <Col md={12}>
                                            <Form.Group>
                                                <Form.Label>
                                                    Locations {exportType === 'basic_export' ? <span className="text-danger">*</span> : '(Optional)'}
                                                </Form.Label>

                                                {exportPayrollRun && (
                                                    <div className="d-flex gap-2 mb-2">
                                                        <Button
                                                            variant="outline-primary"
                                                            size="sm"
                                                            onClick={() => {
                                                                const availableLocations = getAvailableExportLocations().map(loc => loc.id.toString());
                                                                setExportLocations(availableLocations);
                                                            }}
                                                            disabled={getAvailableExportLocations().length === 0}
                                                        >
                                                            <IconifyIcon icon="solar:check-square-broken" className="me-1" />
                                                            Select All
                                                        </Button>
                                                        <Button
                                                            variant="outline-secondary"
                                                            size="sm"
                                                            onClick={() => setExportLocations([])}
                                                            disabled={exportLocations.length === 0}
                                                        >
                                                            <IconifyIcon icon="solar:square-broken" className="me-1" />
                                                            Deselect All
                                                        </Button>
                                                        <div className="ms-auto text-muted small align-self-center">
                                                            {exportLocations.length} of {getAvailableExportLocations().length} selected
                                                        </div>
                                                    </div>
                                                )}

                                                <Form.Select
                                                    value=""
                                                    onChange={(e) => {
                                                        const selectedId = e.target.value;
                                                        if (selectedId && !exportLocations.includes(selectedId)) {
                                                            setExportLocations(prev => [...prev, selectedId]);
                                                        }
                                                    }}
                                                >
                                                    <option value="">Select Location to Export</option>
                                                    {getAvailableExportLocations().map(location => (
                                                        <option key={location.id} value={location.id}>
                                                            {location.name || location.location_name} - {location.location_type}
                                                        </option>
                                                    ))}
                                                </Form.Select>

                                                {exportLocations.length > 0 && (
                                                    <div className="mt-2">
                                                        <div className="d-flex flex-wrap gap-2">
                                                            {exportLocations.map(locationId => {
                                                                const location = locations.find(loc => loc.id.toString() === locationId.toString());
                                                                return location ? (
                                                                    <Badge
                                                                        key={locationId}
                                                                        bg="primary"
                                                                        className="d-flex align-items-center gap-1 px-2 py-1"
                                                                    >
                                                                        <span>{location.name || location.location_name}</span>
                                                                        <button
                                                                            type="button"
                                                                            className="btn-close btn-close-white"
                                                                            style={{ fontSize: '0.7rem' }}
                                                                            onClick={() => {
                                                                                setExportLocations(prev => prev.filter(id => id !== locationId));
                                                                            }}
                                                                            aria-label="Remove location"
                                                                        />
                                                                    </Badge>
                                                                ) : null;
                                                            })}
                                                        </div>
                                                    </div>
                                                )}

                                                <Form.Text className="text-muted">
                                                    {exportType === 'basic_export' ?
                                                        (exportLocations.length === 0 ? "Select locations to export data for" : `${exportLocations.length} location(s) selected`) :
                                                        (exportLocations.length === 0 ? "Leave empty to include all locations" : `${exportLocations.length} location(s) selected`)
                                                    }
                                                </Form.Text>
                                            </Form.Group>
                                        </Col>
                                    )}
                                </Row>
                            </Form>
                        </Modal.Body>
                        <Modal.Footer>
                            <Button variant="secondary" onClick={() => { setShowExportModal(false); resetExportModal(); }}>
                                Cancel
                            </Button>
                            <Button
                                variant="primary"
                                onClick={handleAdvancedExport}
                                disabled={
                                    exporting ||
                                    (exportType === 'basic_export' && exportLocations.length === 0) ||
                                    (exportType === 'compare_payroll' && selectedCompareRuns.length === 0)
                                }
                            >
                                {exporting ? (
                                    <>
                                        <Spinner animation="border" size="sm" className="me-1" />
                                        Exporting...
                                    </>
                                ) : (
                                    <>
                                        <IconifyIcon icon="solar:download-broken" className="me-1" />
                                        Export {exportType === 'compare_payroll' ? 'Comparison' : exportFormat.toUpperCase()}
                                    </>
                                )}
                            </Button>
                        </Modal.Footer>
                    </Modal>
                    <Modal show={showBulkUpdateModal} onHide={() => { setShowBulkUpdateModal(false); setBulkUpdateFile(null); setBulkUpdateResults(null); }} size="lg" centered>
                        <Modal.Header closeButton>
                            <Modal.Title>
                                <IconifyIcon icon="solar:upload-broken" className="me-2" />
                                Bulk Update from Excel
                            </Modal.Title>
                        </Modal.Header>
                        <Modal.Body>
                            <div className="mb-4">
                                <h6>Update Payroll Data from Excel File</h6>
                                <p className="text-muted">
                                    Upload an Excel file to update multiple payroll records at once. The system will match records by Employee ID
                                    and update the allowed fields.
                                </p>
                            </div>

                            <div className="mb-4">
                                <h6>Not Allowed Fields for Update:</h6>
                                <div className="row g-2">
                                    <div className="col-md-6">
                                        <ul className="list-unstyled small">
                                            <li><IconifyIcon icon="solar:close-circle-broken" className="text-danger me-1" />PayRoll Record ID</li>
                                            <li><IconifyIcon icon="solar:close-circle-broken" className="text-danger me-1" />Employee ID</li>
                                            <li><IconifyIcon icon="solar:close-circle-broken" className="text-danger me-1" />Employee Name</li>
                                            <li><IconifyIcon icon="solar:close-circle-broken" className="text-danger me-1" />Company</li>
                                            <li><IconifyIcon icon="solar:close-circle-broken" className="text-danger me-1" />Location</li>
                                            <li><IconifyIcon icon="solar:close-circle-broken" className="text-danger me-1" />Department</li>
                                            <li><IconifyIcon icon="solar:close-circle-broken" className="text-danger me-1" />Designation</li>
                                            <li><IconifyIcon icon="solar:close-circle-broken" className="text-danger me-1" />Joining Date</li>
                                            <li><IconifyIcon icon="solar:close-circle-broken" className="text-danger me-1" />Total Days</li>
                                            <li><IconifyIcon icon="solar:close-circle-broken" className="text-danger me-1" />Holiday</li>
                                            <li><IconifyIcon icon="solar:close-circle-broken" className="text-danger me-1" />Pay Period</li>
                                            <li><IconifyIcon icon="solar:close-circle-broken" className="text-danger me-1" />Payroll Run</li>
                                            <li><IconifyIcon icon="solar:close-circle-broken" className="text-danger me-1" />Any Column Starting with **Paid Outstanding**</li>
                                            <li><IconifyIcon icon="solar:close-circle-broken" className="text-danger me-1" />Total Outstanding This Month</li>
                                        </ul>
                                    </div>
                                    <div className="col-md-6">
                                        <ul className="list-unstyled small">
                                            <li><IconifyIcon icon="solar:close-circle-broken" className="text-danger me-1" />Gross Salary</li>
                                            <li><IconifyIcon icon="solar:close-circle-broken" className="text-danger me-1" />Total Benefits</li>
                                            <li><IconifyIcon icon="solar:close-circle-broken" className="text-danger me-1" />Gross Pay</li>
                                            <li><IconifyIcon icon="solar:close-circle-broken" className="text-danger me-1" />Total Deductions</li>
                                            <li><IconifyIcon icon="solar:close-circle-broken" className="text-danger me-1" />Net Wages</li>
                                            <li><IconifyIcon icon="solar:close-circle-broken" className="text-danger me-1" />Total Income</li>
                                            <li><IconifyIcon icon="solar:close-circle-broken" className="text-danger me-1" />Annual Leave</li>
                                            <li><IconifyIcon icon="solar:close-circle-broken" className="text-danger me-1" />Casual Leave</li>
                                            <li><IconifyIcon icon="solar:close-circle-broken" className="text-danger me-1" />Sick Leave</li>
                                            <li><IconifyIcon icon="solar:close-circle-broken" className="text-danger me-1" />Total Leave</li>
                                            <li><IconifyIcon icon="solar:close-circle-broken" className="text-danger me-1" />Overtime Hours</li>
                                            <li><IconifyIcon icon="solar:close-circle-broken" className="text-danger me-1" />Holidays</li>
                                            <li><IconifyIcon icon="solar:close-circle-broken" className="text-danger me-1" />Adjust</li>
                                        </ul>
                                    </div>
                                </div>
                            </div>

                            <div className="mb-4">
                                <div className="d-flex gap-2 mb-3">
                                    <Button
                                        variant="outline-secondary"
                                        size="sm"
                                        onClick={downloadExcelTemplate}
                                    >
                                        <IconifyIcon icon="solar:download-broken" className="me-1" />
                                        Download Template
                                    </Button>
                                    <div className="text-muted small align-self-center">
                                        Download current data as template to modify
                                    </div>
                                </div>
                            </div>

                            <Form>
                                <Form.Group className="mb-3">
                                    <Form.Label>Select Excel File <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="file"
                                        accept=".xlsx,.xls"
                                        onChange={(e) => setBulkUpdateFile(e.target.files[0])}
                                        required
                                    />
                                    <Form.Text className="text-muted">
                                        Only .xlsx and .xls files are supported. File must contain Employee ID column for matching.
                                    </Form.Text>
                                </Form.Group>
                            </Form>

                            {bulkUpdateResults && (
                                <div className="mt-4">
                                    <h6>Update Results:</h6>
                                    <div className="row g-3">
                                        <div className="col-md-4">
                                            <div className="text-center">
                                                <div className="fs-5 fw-bold text-success">{bulkUpdateResults.successful || 0}</div>
                                                <small className="text-muted">Successful</small>
                                            </div>
                                        </div>
                                        <div className="col-md-4">
                                            <div className="text-center">
                                                <div className="fs-5 fw-bold text-danger">{bulkUpdateResults.failed || 0}</div>
                                                <small className="text-muted">Failed</small>
                                            </div>
                                        </div>
                                        <div className="col-md-4">
                                            <div className="text-center">
                                                <div className="fs-5 fw-bold text-info">{bulkUpdateResults.total_rows || 0}</div>
                                                <small className="text-muted">Total Rows</small>
                                            </div>
                                        </div>
                                    </div>

                                    {bulkUpdateResults.errors && bulkUpdateResults.errors.length > 0 && (
                                        <div className="mt-3">
                                            <h6>Errors:</h6>
                                            <div className="bg-light p-2 rounded" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                                                {bulkUpdateResults.errors.map((error, index) => (
                                                    <div key={index} className="small text-danger mb-1">
                                                        {error}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {bulkUpdateResults.updated_records && bulkUpdateResults.updated_records.length > 0 && (
                                        <div className="mt-3">
                                            <h6>Updated Records:</h6>
                                            <div className="bg-light p-2 rounded" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                                                {bulkUpdateResults.updated_records.map((record, index) => (
                                                    <div key={index} className="small text-success mb-1">
                                                        Employee {record.employee_id}: {record.employee_name} - {record.updated_fields?.length || 0} fields updated
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </Modal.Body>
                        <Modal.Footer>
                            <Button variant="secondary" onClick={() => { setShowBulkUpdateModal(false); setBulkUpdateFile(null); setBulkUpdateResults(null); }}>
                                {bulkUpdateResults ? 'Close' : 'Cancel'}
                            </Button>
                            {!bulkUpdateResults && (
                                <Button
                                    variant="primary"
                                    onClick={handleBulkUpdateFromExcel}
                                    disabled={bulkUpdating || !bulkUpdateFile}
                                >
                                    {bulkUpdating ? (
                                        <>
                                            <Spinner animation="border" size="sm" className="me-1" />
                                            Updating...
                                        </>
                                    ) : (
                                        <>
                                            <IconifyIcon icon="solar:upload-broken" className="me-1" />
                                            Upload & Update
                                        </>
                                    )}
                                </Button>
                            )}
                        </Modal.Footer>
                    </Modal>
                    {/* Bulk Update Results Modal */}
                    <Modal
                        show={showBulkUpdateResultsModal}
                        onHide={() => {
                            setShowBulkUpdateResultsModal(false);
                            setDetailedBulkResults(null);
                        }}
                        size="xl"
                        centered
                    >
                        <Modal.Header closeButton>
                            <Modal.Title>
                                <IconifyIcon icon="solar:upload-broken" className="me-2" />
                                Bulk Update Results
                            </Modal.Title>
                        </Modal.Header>
                        <Modal.Body>
                            {detailedBulkResults && (
                                <div className="mt-4">
                                    <h6>Update Results:</h6>

                                    {/* Summary Cards */}
                                    <div className="row g-3 mb-4">
                                        <div className="col-md-3">
                                            <div className="text-center p-3 bg-info bg-opacity-10 rounded">
                                                <div className="fs-5 fw-bold text-info">{detailedBulkResults.total_rows || 0}</div>
                                                <small className="text-muted">Total Rows</small>
                                            </div>
                                        </div>
                                        <div className="col-md-3">
                                            <div className="text-center p-3 bg-success bg-opacity-10 rounded">
                                                <div className="fs-5 fw-bold text-success">{detailedBulkResults.successful || 0}</div>
                                                <small className="text-muted">Successful</small>
                                            </div>
                                        </div>
                                        <div className="col-md-3">
                                            <div className="text-center p-3 bg-danger bg-opacity-10 rounded">
                                                <div className="fs-5 fw-bold text-danger">{detailedBulkResults.failed || 0}</div>
                                                <small className="text-muted">Failed</small>
                                            </div>
                                        </div>
                                        <div className="col-md-3">
                                            <div className="text-center p-3 bg-warning bg-opacity-10 rounded">
                                                <div className="fs-5 fw-bold text-warning">{detailedBulkResults.updated_records?.length || 0}</div>
                                                <small className="text-muted">Records Updated</small>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Updated Records Details */}
                                    {detailedBulkResults.updated_records && detailedBulkResults.updated_records.length > 0 && (
                                        <div className="mb-4">
                                            <h6 className="text-success mb-3">
                                                <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                                                Successfully Updated Records ({detailedBulkResults.updated_records.length})
                                            </h6>
                                            <div className="table-responsive" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                                <table className="table table-sm table-striped">
                                                    <thead className="table-success">
                                                        <tr>
                                                            <th>Employee ID</th>
                                                            <th>Employee Name</th>
                                                            <th>Updated Fields</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {detailedBulkResults.updated_records.map((record, index) => (
                                                            <tr key={index}>
                                                                <td className="fw-medium">{record.employee_id}</td>
                                                                <td>{record.employee_name}</td>
                                                                <td>
                                                                    {record.updated_fields.map((field, fieldIndex) => (
                                                                        <div key={fieldIndex} className="mb-1 small">
                                                                            <Badge bg="info" className="me-2">
                                                                                {field.field}
                                                                            </Badge>
                                                                            <span className="text-muted">{field.old_value}</span>
                                                                            <IconifyIcon icon="solar:arrow-right-broken" className="mx-1" />
                                                                            <span className="text-success fw-medium">{field.new_value}</span>
                                                                        </div>
                                                                    ))}
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    )}

                                    {/* Errors Details */}
                                    {detailedBulkResults.errors && detailedBulkResults.errors.length > 0 && (
                                        <div className="mb-4">
                                            <h6 className="text-danger mb-3">
                                                <IconifyIcon icon="solar:close-circle-broken" className="me-2" />
                                                Errors ({detailedBulkResults.errors.length})
                                            </h6>
                                            <div className="bg-danger bg-opacity-10 p-3 rounded" style={{ maxHeight: '250px', overflowY: 'auto' }}>
                                                {detailedBulkResults.errors.map((error, index) => (
                                                    <div key={index} className="d-flex align-items-start mb-2">
                                                        <IconifyIcon icon="solar:danger-triangle-broken" className="text-danger me-2 mt-1 flex-shrink-0" />
                                                        <span className="small text-danger">{error}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </Modal.Body>
                        <Modal.Footer>
                            <div className="d-flex justify-content-between align-items-center w-100">
                                <div className="text-muted">
                                    <small>
                                        {detailedBulkResults && (
                                            <>
                                                <strong>{detailedBulkResults.successful}</strong> successful,
                                                <strong className="text-danger ms-1">{detailedBulkResults.failed}</strong> failed
                                            </>
                                        )}
                                    </small>
                                </div>
                                <div className="d-flex gap-2">
                                    <Button
                                        variant="secondary"
                                        onClick={() => {
                                            setShowBulkUpdateResultsModal(false);
                                            setDetailedBulkResults(null);
                                        }}
                                    >
                                        Close
                                    </Button>
                                    {/* {detailedBulkResults?.updated_records && detailedBulkResults.updated_records.length > 0 && (
                                        <>
                                            <Button
                                                variant="outline-warning"
                                                onClick={() => {
                                                    // Reset changes
                                                    setExcelData(JSON.parse(JSON.stringify(originalExcelData)));
                                                    setHasExcelChanges(false);
                                                    setValidationErrors({});
                                                    setShowBulkUpdateResultsModal(false);
                                                    setDetailedBulkResults(null);
                                                    showAlert('Changes have been reset to original values', 'info');
                                                }}
                                            >
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Reset Changes
                                            </Button>
                                            <Button
                                                variant="success"
                                                onClick={() => {
                                                    setShowBulkUpdateResultsModal(false);
                                                    setDetailedBulkResults(null);
                                                    // The saveExcelChanges function will handle saving
                                                }}
                                            >
                                                <IconifyIcon icon="solar:diskette-broken" className="me-1" />
                                                Go to Save Changes
                                            </Button>
                                        </>
                                    )} */}
                                </div>
                            </div>
                        </Modal.Footer>
                    </Modal>
                    <Modal
                        show={showLineItemsModal}
                        onHide={() => {
                            setShowLineItemsModal(false);
                            setSelectedRecordLineItems(null);
                            setSelectedEmployeeName('');
                        }}
                        size="xl"
                        centered
                    >
                        <Modal.Header closeButton>
                            <Modal.Title>
                                <IconifyIcon icon="solar:list-broken" className="me-2" />
                                Payroll Line Items - {selectedEmployeeName}
                            </Modal.Title>
                        </Modal.Header>
                        <Modal.Body>
                            {selectedRecordLineItems && selectedRecordLineItems.length > 0 ? (
                                <div className="table-responsive">
                                    <table className="table table-sm table-hover">
                                        <thead className="table-light">
                                            <tr>
                                                <th style={{ width: '150px' }}>Type</th>
                                                <th>Description</th>
                                                <th style={{ width: '120px', textAlign: 'right' }}>Amount</th>
                                                <th style={{ width: '200px' }}>Details</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {selectedRecordLineItems.map((item, index) => (
                                                <tr key={item.id || index}>
                                                    <td>
                                                        <Badge
                                                            bg={
                                                                item.line_item_type === 'DEDUCTION' ? 'danger' :
                                                                    item.line_item_type === 'EXEMPTION AMOUNT' ? 'info' :
                                                                        item.line_item_type === 'PROGRESSIVE TAX' ? 'warning' :
                                                                            item.line_item_type === 'MONTHLY PAYABLE TAX' ? 'primary' :
                                                                                item.line_item_type.includes('TAX') ? 'warning' :
                                                                                    'secondary'
                                                            }
                                                            className="text-wrap"
                                                            style={{ fontSize: '0.7rem' }}
                                                        >
                                                            {item.line_item_type}
                                                        </Badge>
                                                    </td>
                                                    <td>
                                                        <div style={{ fontSize: '13px', lineHeight: '1.4' }}>
                                                            {item.line_item_type === 'PROGRESSIVE TAX' && item.description.includes('Total breakdown') ? (
                                                                <div>
                                                                    <div className="mb-2">
                                                                        <strong>Progressive Tax Calculation</strong>
                                                                    </div>
                                                                    {(() => {
                                                                        const breakdown = parseProgressiveTaxBreakdown(item.description);
                                                                        if (breakdown && Array.isArray(breakdown)) {
                                                                            return (
                                                                                <div className="table-responsive">
                                                                                    <table className="table table-sm table-bordered">
                                                                                        <thead className="table-light">
                                                                                            <tr style={{ fontSize: '11px' }}>
                                                                                                <th>Tax Bracket</th>
                                                                                                <th>Rate</th>
                                                                                                <th>Taxable Amount</th>
                                                                                                <th>Tax Amount</th>
                                                                                            </tr>
                                                                                        </thead>
                                                                                        <tbody>
                                                                                            {breakdown.map((bracket, idx) => (
                                                                                                <tr key={idx} style={{ fontSize: '11px' }}>
                                                                                                    <td>
                                                                                                        <div>{bracket.bracket_name}</div>
                                                                                                        <small className="text-muted">
                                                                                                            {formatCurrency(bracket.min_amount)} - {formatCurrency(bracket.max_amount)}
                                                                                                        </small>
                                                                                                    </td>
                                                                                                    <td className="text-center">
                                                                                                        {(parseFloat(bracket.tax_rate)).toFixed(1)}%
                                                                                                    </td>
                                                                                                    <td className="text-end">
                                                                                                        {formatCurrency(bracket.taxable_amount)}
                                                                                                    </td>
                                                                                                    <td className="text-end">
                                                                                                        <span className={parseFloat(bracket.tax_amount) > 0 ? 'text-danger fw-medium' : 'text-muted'}>
                                                                                                            {formatCurrency(bracket.tax_amount)}
                                                                                                        </span>
                                                                                                    </td>
                                                                                                </tr>
                                                                                            ))}
                                                                                        </tbody>
                                                                                        <tfoot className="table-light">
                                                                                            <tr style={{ fontSize: '11px' }}>
                                                                                                <td colSpan="3" className="fw-bold">Total Tax:</td>
                                                                                                <td className="text-end fw-bold text-danger">
                                                                                                    {formatCurrency(breakdown.reduce((sum, b) => sum + parseFloat(b.tax_amount || 0), 0))}
                                                                                                </td>
                                                                                            </tr>
                                                                                        </tfoot>
                                                                                    </table>
                                                                                </div>
                                                                            );
                                                                        } else {
                                                                            return <div>{item.description}</div>;
                                                                        }
                                                                    })()}
                                                                </div>
                                                            ) : (
                                                                <div>{item.description}</div>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td style={{ textAlign: 'right' }}>
                                                        <div className={`fw-medium ${parseFloat(item.amount) > 0 ?
                                                            (item.line_item_type === 'DEDUCTION' || item.line_item_type.includes('TAX') ? 'text-danger' : 'text-success')
                                                            : 'text-muted'
                                                            }`}>
                                                            {formatCurrency(item.amount)}
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <div style={{ fontSize: '12px', lineHeight: '1.3' }}>
                                                            {/* Show Explanation if not null */}
                                                            {item.explanation && (
                                                                <div className="mb-2">
                                                                    <div className="text-muted small fw-medium mb-1">
                                                                        <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                                                        Explanation:
                                                                    </div>
                                                                    <div className="bg-info bg-opacity-10 p-2 rounded small text-dark">
                                                                        {item.explanation}
                                                                    </div>
                                                                </div>
                                                            )}

                                                            {/* Show Formula if not null */}
                                                            {item.formula && (
                                                                <div className="mb-1">
                                                                    <div className="text-muted small fw-medium mb-1">
                                                                        <IconifyIcon icon="solar:calculator-broken" className="me-1" />
                                                                        Formula:
                                                                    </div>
                                                                    <div className="bg-warning bg-opacity-10 p-2 rounded small text-dark font-monospace">
                                                                        {item.formula}
                                                                    </div>
                                                                </div>
                                                            )}

                                                            {/* Show dash if both explanation and formula are null */}
                                                            {!item.explanation && !item.formula && (
                                                                <div className="text-muted small">-</div>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                        <tfoot className="table-light">
                                            <tr>
                                                <td colSpan="3" className="fw-bold">Total Line Items:</td>
                                                <td className="fw-bold">
                                                    {selectedRecordLineItems.length} items
                                                </td>
                                            </tr>
                                        </tfoot>
                                    </table>
                                </div>
                            ) : (
                                <div className="text-center py-4">
                                    <IconifyIcon icon="solar:file-broken" className="fs-48 text-muted mb-3" />
                                    <h6 className="text-muted">No Line Items Found</h6>
                                    <p className="text-muted mb-0">This employee has no detailed line items for this payroll period.</p>
                                </div>
                            )}
                        </Modal.Body>
                        <Modal.Footer>
                            <div className="d-flex justify-content-between align-items-center w-100">
                                <div className="text-muted">
                                    <small>
                                        Employee: <strong>{selectedEmployeeName}</strong>
                                        {selectedRecordLineItems && (
                                            <span className="ms-3">
                                                Total Items: <strong>{selectedRecordLineItems.length}</strong>
                                            </span>
                                        )}
                                    </small>
                                </div>
                                <Button
                                    variant="secondary"
                                    onClick={() => {
                                        setShowLineItemsModal(false);
                                        setSelectedRecordLineItems(null);
                                        setSelectedEmployeeName('');
                                    }}
                                >
                                    Close
                                </Button>
                            </div>
                        </Modal.Footer>
                    </Modal>
                    {/* Disbursement Confirmation Modal */}
                    <Modal
                        show={showDisbursementModal}
                        onHide={() => setShowDisbursementModal(false)}
                        size="lg"
                        centered
                    >
                        <Modal.Header closeButton className="bg-light">
                            <Modal.Title>
                                <IconifyIcon icon="solar:wallet-money-broken" className="me-2 text-success" />
                                Confirm Disbursement
                            </Modal.Title>
                        </Modal.Header>
                        <Modal.Body>
                            {(() => {
                                // Filter eligible employees
                                const eligibleEmployees = selectedEmployeesForDisbursement.filter(
                                    employeeId => employeeDisbursementStatus[employeeId] !== true
                                );
                                const alreadyPaidEmployees = selectedEmployeesForDisbursement.filter(
                                    employeeId => employeeDisbursementStatus[employeeId] === true
                                );

                                // Calculate totals
                                const totalDisbursement = eligibleEmployees.reduce((sum, empId) => {
                                    const details = getEmployeeDetailsById(empId);
                                    return sum + (details ? parseFloat(details.netSalary) : 0);
                                }, 0);

                                return (
                                    <>
                                        {/* Summary Cards */}
                                        <Row className="mb-4">
                                            <Col md={4}>
                                                <Card className="border-0 bg-primary bg-opacity-10">
                                                    <CardBody className="text-center py-3">
                                                        <IconifyIcon icon="solar:users-group-rounded-broken" className="text-primary fs-24 mb-2" />
                                                        <h4 className="mb-1 text-primary">{eligibleEmployees.length}</h4>
                                                        <p className="text-muted mb-0 small">Employees to Disburse</p>
                                                    </CardBody>
                                                </Card>
                                            </Col>
                                            <Col md={4}>
                                                <Card className="border-0 bg-success bg-opacity-10">
                                                    <CardBody className="text-center py-3">
                                                        <IconifyIcon icon="solar:wallet-money-broken" className="text-success fs-24 mb-2" />
                                                        <h4 className="mb-1 text-success">{formatCurrency(totalDisbursement)}</h4>
                                                        <p className="text-muted mb-0 small">Total Amount</p>
                                                    </CardBody>
                                                </Card>
                                            </Col>
                                            {alreadyPaidEmployees.length > 0 && (
                                                <Col md={4}>
                                                    <Card className="border-0 bg-warning bg-opacity-10">
                                                        <CardBody className="text-center py-3">
                                                            <IconifyIcon icon="solar:shield-warning-broken" className="text-warning fs-24 mb-2" />
                                                            <h4 className="mb-1 text-warning">{alreadyPaidEmployees.length}</h4>
                                                            <p className="text-muted mb-0 small">Already Paid (Skipped)</p>
                                                        </CardBody>
                                                    </Card>
                                                </Col>
                                            )}
                                        </Row>

                                        {/* Employee List to be Disbursed */}
                                        {eligibleEmployees.length > 0 && (
                                            <>
                                                <h6 className="mb-3">
                                                    <IconifyIcon icon="solar:clipboard-list-broken" className="me-2" />
                                                    Employees to be Disbursed ({eligibleEmployees.length})
                                                </h6>
                                                <div style={{ maxHeight: '300px', overflowY: 'auto' }} className="mb-3">
                                                    <Table striped bordered hover size="sm">
                                                        <thead className="sticky-top bg-light">
                                                            <tr>
                                                                <th style={{ width: '50px' }}>#</th>
                                                                <th style={{ width: '120px' }}>Employee ID</th>
                                                                <th>Name</th>
                                                                <th style={{ width: '150px' }}>Designation</th>
                                                                <th style={{ width: '120px' }} className="text-end">Net Salary</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {eligibleEmployees.map((empId, index) => {
                                                                const details = getEmployeeDetailsById(empId);
                                                                if (!details) return null;

                                                                return (
                                                                    <tr key={empId}>
                                                                        <td className="text-center">{index + 1}</td>
                                                                        <td className="fw-medium">{details.id}</td>
                                                                        <td>{details.name}</td>
                                                                        <td>{details.designation}</td>
                                                                        <td className="text-end fw-medium text-success">
                                                                            {formatCurrency(details.netSalary)}
                                                                        </td>
                                                                    </tr>
                                                                );
                                                            })}
                                                        </tbody>
                                                        <tfoot className="sticky-bottom bg-light">
                                                            <tr>
                                                                <td colSpan="4" className="text-end fw-bold">Total:</td>
                                                                <td className="text-end fw-bold text-success">
                                                                    {formatCurrency(totalDisbursement)}
                                                                </td>
                                                            </tr>
                                                        </tfoot>
                                                    </Table>
                                                </div>
                                            </>
                                        )}

                                        {/* Already Paid Employees (if any) */}
                                        {alreadyPaidEmployees.length > 0 && (
                                            <>
                                                <Alert variant="warning" className="mb-3">
                                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                                    <strong>Note:</strong> {alreadyPaidEmployees.length} employee(s) already paid will be skipped
                                                </Alert>

                                                <details className="mb-3">
                                                    <summary className="text-muted small" style={{ cursor: 'pointer' }}>
                                                        View already paid employees ({alreadyPaidEmployees.length})
                                                    </summary>
                                                    <div className="mt-2" style={{ maxHeight: '150px', overflowY: 'auto' }}>
                                                        <Table striped size="sm">
                                                            <thead>
                                                                <tr>
                                                                    <th>Employee ID</th>
                                                                    <th>Name</th>
                                                                    <th>Status</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {alreadyPaidEmployees.map(empId => {
                                                                    const details = getEmployeeDetailsById(empId);
                                                                    if (!details) return null;

                                                                    return (
                                                                        <tr key={empId}>
                                                                            <td className="fw-medium">{details.id}</td>
                                                                            <td>{details.name}</td>
                                                                            <td>
                                                                                <Badge bg="success">Already Paid</Badge>
                                                                            </td>
                                                                        </tr>
                                                                    );
                                                                })}
                                                            </tbody>
                                                        </Table>
                                                    </div>
                                                </details>
                                            </>
                                        )}

                                        {/* Confirmation Message */}
                                        <Alert variant="info" className="mb-0">
                                            <IconifyIcon icon="solar:shield-check-broken" className="me-2" />
                                            Are you sure you want to disburse <strong>{eligibleEmployees.length}</strong> employee(s)
                                            for a total amount of <strong>{formatCurrency(totalDisbursement)}</strong>?
                                        </Alert>
                                    </>
                                );
                            })()}
                        </Modal.Body>
                        <Modal.Footer>
                            <Button
                                variant="secondary"
                                onClick={() => setShowDisbursementModal(false)}
                                disabled={isDisbursing}
                            >
                                Cancel
                            </Button>
                            <Button
                                variant="success"
                                onClick={confirmDisbursement}
                                disabled={isDisbursing}
                            >
                                {isDisbursing ? (
                                    <>
                                        <Spinner animation="border" size="sm" className="me-2" />
                                        Disbursing...
                                    </>
                                ) : (
                                    <>
                                        <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                                        Confirm & Disburse
                                    </>
                                )}
                            </Button>
                        </Modal.Footer>
                    </Modal>
                </>
            </PageAccessGuard>
        );
    }

    // List View (Default)
    return (
        <PageAccessGuard featureName="payroll-run-management" requiredAction="view">
            <>
                <PageTitle subName="Payroll Management" title="Payroll Run Management" />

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
                            <CardHeader>
                                <div className="d-flex justify-content-between align-items-center">
                                    <div className="d-flex align-items-center gap-3">
                                        <CardTitle as={'h4'} className="mb-0">
                                            Payroll Runs
                                        </CardTitle>
                                        {/* Show "See All" button when URL filter is active */}
                                        {urlFilteredRunId && (
                                            <Button
                                                variant="outline-primary"
                                                size="sm"
                                                onClick={() => {
                                                    router.push('/payroll/payroll-run-management');
                                                }}
                                            >
                                                <IconifyIcon icon="solar:list-broken" className="me-1" />
                                                See All Payroll Runs
                                            </Button>
                                        )}
                                    </div>
                                    {!urlFilteredRunId && uiPermissions.canCreate && (
                                        <Button
                                            variant="primary"
                                            onClick={() => {
                                                resetForm();
                                                setShowCreateModal(true);
                                            }}
                                        >
                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                            Create Payroll Run
                                        </Button>
                                    )}
                                </div>

                                {/* Only show filters when no URL filter is active */}
                                {!urlFilteredRunId && (
                                    <Row className="g-3 mt-3">
                                        <Col md={3}>
                                            <Form.Group>
                                                <Form.Label>Company</Form.Label>
                                                <Form.Select
                                                    name="companyId"
                                                    value={filters.companyId}
                                                    onChange={handleFilterChange}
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

                                        <Col md={3}>
                                            <Form.Group>
                                                <Form.Label>Locations</Form.Label>

                                                {/* Location Dropdown for Filter */}
                                                <Form.Select
                                                    value=""
                                                    onChange={(e) => {
                                                        const selectedId = e.target.value;
                                                        if (selectedId && !filters.locationIds.includes(selectedId)) {
                                                            setFilters(prev => ({
                                                                ...prev,
                                                                locationIds: [...prev.locationIds, selectedId]
                                                            }));
                                                        }
                                                    }}
                                                >
                                                    <option value="">Select Location to Filter</option>
                                                    {locations
                                                        .filter(location =>
                                                            !filters.companyId || location.company.toString() === filters.companyId
                                                        )
                                                        .filter(location =>
                                                            !filters.locationIds.includes(location.id.toString())
                                                        )
                                                        .map(location => (
                                                            <option key={location.id} value={location.id}>
                                                                {/* FIXED: Use correct field names */}
                                                                {location.name || location.location_name} - {location.location_type}
                                                            </option>
                                                        ))}
                                                </Form.Select>

                                                {/* Selected Location Filters as Badges */}
                                                {filters.locationIds.length > 0 && (
                                                    <div className="mt-2">
                                                        <div className="d-flex flex-wrap gap-1">
                                                            {filters.locationIds.map(locationId => {
                                                                const location = locations.find(loc => loc.id.toString() === locationId.toString());
                                                                return location ? (
                                                                    <Badge
                                                                        key={locationId}
                                                                        bg="info"
                                                                        className="d-flex align-items-center gap-1 px-2 py-1"
                                                                        style={{ fontSize: '0.75rem' }}
                                                                    >
                                                                        <span>{location.name || location.location_name}</span>
                                                                        <button
                                                                            type="button"
                                                                            className="btn-close btn-close-white"
                                                                            style={{ fontSize: '0.6rem' }}
                                                                            onClick={() => {
                                                                                setFilters(prev => ({
                                                                                    ...prev,
                                                                                    locationIds: prev.locationIds.filter(id => id !== locationId)
                                                                                }));
                                                                            }}
                                                                            aria-label="Remove location filter"
                                                                        />
                                                                    </Badge>
                                                                ) : null;
                                                            })}
                                                        </div>
                                                    </div>
                                                )}
                                            </Form.Group>
                                        </Col>

                                        <Col md={3}>
                                            <Form.Group>
                                                <Form.Label>Status</Form.Label>
                                                <Form.Select
                                                    name="status"
                                                    value={filters.status}
                                                    onChange={handleFilterChange}
                                                >
                                                    <option value="">All Status</option>
                                                    <option value="DRAFT">Draft</option>
                                                    <option value="PROCESSING">Processing</option>
                                                    <option value="CALCULATED">Calculated</option>
                                                    <option value="APPROVED">Approved</option>
                                                    <option value="FINALIZED">Finalized</option>
                                                    <option value="PAID">Paid</option>
                                                    <option value="CANCELLED">Cancelled</option>
                                                </Form.Select>
                                            </Form.Group>
                                        </Col>

                                        <Col md={3}>
                                            <Form.Group>
                                                <Form.Label>&nbsp;</Form.Label>
                                                <div className="d-grid">
                                                    <Button
                                                        variant="outline-secondary"
                                                        onClick={() => setFilters({
                                                            companyId: '',
                                                            locationIds: [],
                                                            status: '',
                                                            startDate: '',
                                                            endDate: ''
                                                        })}
                                                        disabled={!filters.companyId && !filters.locationIds.length && !filters.status}
                                                    >
                                                        <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                        Clear Filters
                                                    </Button>
                                                </div>
                                            </Form.Group>
                                        </Col>
                                    </Row>
                                )}
                            </CardHeader>

                            <CardBody>
                                {currentData.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:calculator-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">
                                            {urlFilteredRunId
                                                ? 'Payroll Run Not Found'
                                                : 'No Payroll Runs Found'
                                            }
                                        </h5>
                                        <p className="text-muted">
                                            {urlFilteredRunId
                                                ? `No payroll run found with ID: ${urlFilteredRunId}`
                                                : 'Create your first payroll run to get started.'
                                            }
                                        </p>
                                        {urlFilteredRunId ? (
                                            <Button
                                                variant="outline-primary"
                                                onClick={() => {
                                                    router.push('/payroll/payroll-run-management');
                                                }}
                                            >
                                                <IconifyIcon icon="solar:list-broken" className="me-1" />
                                                See All Payroll Runs
                                            </Button>
                                        ) : (
                                            uiPermissions.canCreate && (
                                                <Button
                                                    variant="primary"
                                                    onClick={() => {
                                                        resetForm();
                                                        setShowCreateModal(true);
                                                    }}
                                                >
                                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                    Create Payroll Run
                                                </Button>
                                            )
                                        )}
                                    </div>
                                ) : (
                                    <>
                                        <div className="table-responsive">
                                            <Table striped hover>
                                                <thead>
                                                    <tr>
                                                        <th>Run Name</th>
                                                        <th>Company</th>
                                                        <th>Pay Period</th>
                                                        <th>Locations</th>
                                                        <th>Status</th>
                                                        <th>Employees</th>
                                                        <th>Total Net Pay</th>
                                                        <th>Created</th>
                                                        <th>Actions</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {currentData.map((run) => (
                                                        <tr key={run.id}>
                                                            <td>
                                                                <div className="fw-medium">{run.run_name}</div>
                                                                {run.notes && (
                                                                    <small className="text-muted">{run.notes}</small>
                                                                )}
                                                            </td>
                                                            <td>{run.company_name}</td>
                                                            <td>{run.pay_period_name}</td>
                                                            <td>
                                                                <div className="small">
                                                                    {run.location_names || getLocationDisplayText(run.location) || 'No locations'}
                                                                </div>
                                                                {run.location && run.location.length > 1 && (
                                                                    <Badge bg="info" className="mt-1">
                                                                        {run.location.length} locations
                                                                    </Badge>
                                                                )}
                                                            </td>
                                                            <td>
                                                                <Badge bg={getStatusColor(run.status)}>
                                                                    {run.status}
                                                                </Badge>
                                                                {run.status === 'FINALIZED' && (
                                                                    <div className="text-muted small">
                                                                        Waiting for approval
                                                                    </div>
                                                                )}
                                                            </td>
                                                            <td>{run.total_employees}</td>
                                                            <td>{formatCurrency(run.total_net_pay)}</td>
                                                            <td>{new Date(run.created_at).toLocaleDateString()}</td>
                                                            <td>
                                                                <div className="d-flex flex-wrap gap-1">
                                                                    {(run.status === 'FINALIZED' || run.status == 'CALCULATED') && uiPermissions.canFinalize && (
                                                                        <Button
                                                                            variant="soft-info"
                                                                            onClick={() => fetchApprovalStatusForPayrollRun(run.id)}
                                                                            disabled={loadingApprovalStatus}
                                                                            title="View Approval Status"
                                                                        >
                                                                            <IconifyIcon icon="solar:shield-user-broken" />
                                                                        </Button>
                                                                    )}
                                                                    {/* View Details Button - Always visible */}
                                                                    {!(run.status === 'DRAFT') && (
                                                                        <Button
                                                                            variant="soft-primary"
                                                                            onClick={async () => {
                                                                                setLoadingExcelView(true);
                                                                                try {
                                                                                    await loadCalculationResults(run.id);
                                                                                    setCurrentPayrollRun(run);
                                                                                    setCurrentView('excel');
                                                                                } catch (error) {
                                                                                    showAlert('Failed to load payroll details', 'danger');
                                                                                } finally {
                                                                                    setLoadingExcelView(false);
                                                                                }
                                                                            }}
                                                                            disabled={loadingExcelView}
                                                                            title="View Details"
                                                                        >
                                                                            {loadingExcelView ? (
                                                                                <>
                                                                                    <Spinner animation="border" size="sm" />
                                                                                </>
                                                                            ) : (
                                                                                <IconifyIcon icon="solar:eye-broken" />
                                                                            )}
                                                                        </Button>
                                                                    )}

                                                                    {/* Calculate Button - Only for DRAFT/PROCESSING */}
                                                                    {(run.status === 'DRAFT' || run.status === 'PROCESSING') && uiPermissions.canCalculate && (
                                                                        <Button
                                                                            variant="soft-info"
                                                                            onClick={() => {
                                                                                setSelectedPayrollRun(run);
                                                                                setShowCalculationModal(true);
                                                                            }}
                                                                            title="Calculate Payroll"
                                                                        >
                                                                            <IconifyIcon icon="solar:calculator-broken" />
                                                                        </Button>
                                                                    )}

                                                                    {/* Add this Recalculate Button after the existing Calculate Button */}
                                                                    {run.status === 'CALCULATED' && uiPermissions.canCalculate && (
                                                                        <Button
                                                                            variant="soft-warning"
                                                                            onClick={() => {
                                                                                setSelectedPayrollRun(run);
                                                                                setShowCalculationModal(true);
                                                                            }}
                                                                            title="Recalculate Payroll"
                                                                        >
                                                                            <IconifyIcon icon="solar:refresh-circle-broken" />
                                                                        </Button>
                                                                    )}

                                                                    {/* Approve Button - Only for CALCULATED */}
                                                                    {/* {run.status === 'CALCULATED' && uiPermissions.canApprove && (
                                                                        <Button
                                                                            variant="soft-success"
                                                                            onClick={() => handleConfirmAction({ type: 'approve', title: 'Approve Payroll', message: 'Are you sure you want to approve this payroll? This action cannot be undone.' }, run)}
                                                                            disabled={submitting}
                                                                            title="Approve Payroll"
                                                                        >
                                                                            <IconifyIcon icon="solar:check-circle-broken" />
                                                                        </Button>
                                                                    )} */}

                                                                    {/* Finalize Button - Only for APPROVED */}
                                                                    {run.status === 'CALCULATED' && uiPermissions.canFinalize && (
                                                                        <Button
                                                                            variant="soft-warning"
                                                                            onClick={() => handleConfirmAction({ type: 'finalize', title: 'Finalize Payroll', message: 'Are you sure you want to finalize this payroll? This will lock all changes and prepare for payment.' }, run)}
                                                                            disabled={submitting}
                                                                            title="Finalize Payroll"
                                                                        >
                                                                            <IconifyIcon icon="solar:shield-check-broken" />
                                                                        </Button>
                                                                    )}

                                                                    {/* Mark as Paid Button - Only for APPROVED (updated to handle individual disbursement) */}
                                                                    {run.status === 'APPROVED' && uiPermissions.canMarkAsPay && (
                                                                        <Button
                                                                            variant="success"
                                                                            size="sm"
                                                                            onClick={() => {
                                                                                // Get all unpaid employees if in excel view
                                                                                let unpaidEmployees = null;
                                                                                if (currentView === 'excel' && currentPayrollRun?.id === run.id) {
                                                                                    unpaidEmployees = excelData
                                                                                        .filter(record => !employeeDisbursementStatus[record.employee_id])
                                                                                        .map(record => record.employee_id);

                                                                                    if (unpaidEmployees.length === 0) {
                                                                                        showAlert('All employees have been disbursed', 'info');
                                                                                        return;
                                                                                    }
                                                                                }

                                                                                setConfirmAction({
                                                                                    type: 'markPaid',
                                                                                    employeeIds: unpaidEmployees
                                                                                });
                                                                                setSelectedPayrollRun(run);
                                                                                setShowConfirmModal(true);
                                                                            }}
                                                                            title="Mark All as Paid"
                                                                            className="me-1"
                                                                        >
                                                                            <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                                                            Mark as Paid
                                                                        </Button>
                                                                    )}

                                                                    {/* Export Button - Always visible if user has permission */}
                                                                    {uiPermissions.canExport && run.status !== 'DRAFT' && (
                                                                        <Button
                                                                            variant="soft-success"
                                                                            onClick={() => {
                                                                                setExportPayrollRun(run);  // FIXED: Use 'run' instead of 'currentPayrollRun'
                                                                                setShowExportModal(true);
                                                                            }}
                                                                            title="Export"
                                                                        >
                                                                            <IconifyIcon icon="solar:download-broken" />
                                                                        </Button>
                                                                    )}

                                                                    {/* Edit Button - For DRAFT status */}
                                                                    {run.status === 'DRAFT' && uiPermissions.canUpdate && (
                                                                        <Button
                                                                            variant="soft-secondary"
                                                                            onClick={async () => {
                                                                                // If notes are not in the list response, fetch details
                                                                                const detailedRun = await fetchPayrollRunDetails(run.id);
                                                                                const runToEdit = detailedRun || run;

                                                                                setSelectedPayrollRun(runToEdit);
                                                                                setFormData({
                                                                                    company: runToEdit.company.toString(),
                                                                                    pay_period: runToEdit.pay_period.toString(),
                                                                                    run_name: runToEdit.run_name,
                                                                                    notes: runToEdit.notes || '',
                                                                                    location: Array.isArray(runToEdit.location)
                                                                                        ? runToEdit.location.map(loc => loc.toString())
                                                                                        : (runToEdit.location ? [runToEdit.location.toString()] : [])
                                                                                });
                                                                                setShowCreateModal(true);
                                                                            }}
                                                                            title="Edit"
                                                                        >
                                                                            <IconifyIcon icon="solar:pen-2-broken" />
                                                                        </Button>
                                                                    )}

                                                                    {/* Delete Button - For DRAFT status */}
                                                                    {run.status === 'DRAFT' && uiPermissions.canDelete && (
                                                                        <Button
                                                                            variant="soft-danger"
                                                                            onClick={() => handleConfirmAction({ type: 'delete', title: 'Delete Payroll Run', message: 'Are you sure you want to delete this payroll run? This action cannot be undone.' }, run)}
                                                                            disabled={submitting}
                                                                            title="Delete"
                                                                        >
                                                                            <IconifyIcon icon="solar:trash-bin-trash-broken" />
                                                                        </Button>
                                                                    )}
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </Table>
                                        </div>

                                        {/* Pagination */}
                                        {totalPages > 1 && (
                                            <div className="d-flex justify-content-center mt-3">
                                                <nav>
                                                    <ul className="pagination">
                                                        <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                                                            <button
                                                                className="page-link"
                                                                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                                                disabled={currentPage === 1}
                                                            >
                                                                Previous
                                                            </button>
                                                        </li>
                                                        {[...Array(totalPages)].map((_, index) => (
                                                            <li key={index} className={`page-item ${currentPage === index + 1 ? 'active' : ''}`}>
                                                                <button
                                                                    className="page-link"
                                                                    onClick={() => setCurrentPage(index + 1)}
                                                                >
                                                                    {index + 1}
                                                                </button>
                                                            </li>
                                                        ))}
                                                        <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                                                            <button
                                                                className="page-link"
                                                                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                                                disabled={currentPage === totalPages}
                                                            >
                                                                Next
                                                            </button>
                                                        </li>
                                                    </ul>
                                                </nav>
                                            </div>
                                        )}
                                    </>
                                )}
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* Create/Edit Payroll Run Modal */}
                <Modal show={showCreateModal} onHide={() => { setShowCreateModal(false); resetForm(); }} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon={selectedPayrollRun ? "solar:pen-2-broken" : "solar:add-circle-broken"} className="me-2" />
                            {selectedPayrollRun ? 'Edit Payroll Run' : 'Create Payroll Run'}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Row className="g-3">
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="company"
                                            value={formData.company}
                                            onChange={handleFormChange}
                                            required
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
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Pay Period <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="pay_period"
                                            value={formData.pay_period}
                                            onChange={handleFormChange}
                                            required
                                        >
                                            <option value="">Select Pay Period</option>
                                            {payPeriods
                                                .filter(period => !formData.company || period.company.toString() === formData.company)
                                                .map(period => (
                                                    <option key={period.id} value={period.id}>
                                                        {period.period_name}
                                                    </option>
                                                ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={12}>
                                    <Form.Group>
                                        <Form.Label>Locations <span className="text-danger">*</span></Form.Label>

                                        {/* Select All/Deselect All Buttons */}
                                        {formData.company && (
                                            <div className="d-flex gap-2 mb-2">
                                                <Button
                                                    variant="outline-primary"
                                                    size="sm"
                                                    onClick={() => {
                                                        const availableLocations = locations
                                                            .filter(location =>
                                                                location.company.toString() === formData.company.toString()
                                                            )
                                                            .map(location => location.id.toString());

                                                        setFormData(prev => ({
                                                            ...prev,
                                                            location: availableLocations
                                                        }));
                                                    }}
                                                    disabled={!formData.company || locations.filter(location =>
                                                        location.company.toString() === formData.company.toString()
                                                    ).length === 0}
                                                >
                                                    <IconifyIcon icon="solar:check-square-broken" className="me-1" />
                                                    Select All
                                                </Button>
                                                <Button
                                                    variant="outline-secondary"
                                                    size="sm"
                                                    onClick={() => {
                                                        setFormData(prev => ({
                                                            ...prev,
                                                            location: []
                                                        }));
                                                    }}
                                                    disabled={formData.location.length === 0}
                                                >
                                                    <IconifyIcon icon="solar:square-broken" className="me-1" />
                                                    Deselect All
                                                </Button>
                                                <div className="ms-auto text-muted small align-self-center">
                                                    {formData.location.length} of {locations.filter(location =>
                                                        formData.company && location.company.toString() === formData.company.toString()
                                                    ).length} selected
                                                </div>
                                            </div>
                                        )}

                                        <Form.Select
                                            value=""
                                            onChange={(e) => {
                                                const selectedId = e.target.value;
                                                if (selectedId && !formData.location.includes(selectedId)) {
                                                    setFormData(prev => ({
                                                        ...prev,
                                                        location: [...prev.location, selectedId]
                                                    }));
                                                }
                                            }}
                                            disabled={!formData.company}
                                        >
                                            <option value="">Select Location to Add</option>
                                            {locations
                                                .filter(location =>
                                                    formData.company &&
                                                    location.company.toString() === formData.company.toString() &&
                                                    !formData.location.includes(location.id.toString())
                                                )
                                                .map(location => (
                                                    <option key={location.id} value={location.id}>
                                                        {location.name || location.location_name} - {location.location_type}
                                                    </option>
                                                ))}
                                        </Form.Select>

                                        {/* Selected Locations as Badges */}
                                        {formData.location && formData.location.length > 0 && (
                                            <div className="mt-2">
                                                <div className="d-flex flex-wrap gap-2">
                                                    {formData.location.map(locationId => {
                                                        const location = locations.find(loc => loc.id.toString() === locationId.toString());
                                                        return location ? (
                                                            <Badge
                                                                key={locationId}
                                                                bg="primary"
                                                                className="d-flex align-items-center gap-1 px-2 py-1"
                                                            >
                                                                <span>{location.name || location.location_name}</span>
                                                                <button
                                                                    type="button"
                                                                    className="btn-close btn-close-white"
                                                                    style={{ fontSize: '0.7rem' }}
                                                                    onClick={() => {
                                                                        setFormData(prev => ({
                                                                            ...prev,
                                                                            location: prev.location.filter(id => id !== locationId)
                                                                        }));
                                                                    }}
                                                                    aria-label="Remove location"
                                                                />
                                                            </Badge>
                                                        ) : null;
                                                    })}
                                                </div>
                                            </div>
                                        )}

                                        <Form.Text className="text-muted">
                                            {!formData.company
                                                ? "Please select a company first"
                                                : formData.location.length === 0
                                                    ? "Select locations from the dropdown above or use Select All"
                                                    : `${formData.location.length} location(s) selected`
                                            }
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                                <Col md={12}>
                                    <Form.Group>
                                        <Form.Label>Run Name <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="run_name"
                                            value={formData.run_name}
                                            onChange={handleFormChange}
                                            placeholder="e.g., Regular Payroll - January 2025"
                                            required
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={12}>
                                    <Form.Group>
                                        <Form.Label>Notes</Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={3}
                                            name="notes"
                                            value={formData.notes}
                                            onChange={handleFormChange}
                                            placeholder="Optional notes about this payroll run..."
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowCreateModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={createPayrollRun}
                            disabled={submitting || verifying || !formData.company || !formData.pay_period || !formData.run_name || !formData.location.length}
                        >
                            {(submitting || verifying) ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    {selectedPayrollRun ? 'Updating...' : verifying ? 'Verifying...' : 'Creating...'}
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    {selectedPayrollRun ? 'Update Payroll Run' : 'Proceed'}
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Calculation Modal */}
                <Modal show={showCalculationModal} onHide={() => setShowCalculationModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:calculator-broken" className="me-2" />
                            {selectedPayrollRun?.status === 'CALCULATED' ? 'Recalculate Payroll' : 'Calculate Payroll'}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Row className="g-3">
                                <Col md={12}>
                                    <h6>Calculation Settings</h6>
                                    <hr />
                                </Col>

                                <Col md={6}>
                                    <Form.Check
                                        type="checkbox"
                                        name="include_overtime"
                                        checked={calculationData.include_overtime}
                                        onChange={handleCalculationChange}
                                        label="Include Overtime"
                                    />
                                </Col>
                                <Col md={6}>
                                    <Form.Check
                                        type="checkbox"
                                        name="include_bonuses"
                                        checked={calculationData.include_bonuses}
                                        onChange={handleCalculationChange}
                                        label="Include Bonuses"
                                    />
                                </Col>
                                <Col md={6}>
                                    <Form.Check
                                        type="checkbox"
                                        name="include_loans"
                                        checked={calculationData.include_loans}
                                        onChange={handleCalculationChange}
                                        label="Include Loan Deductions"
                                    />
                                </Col>
                                <Col md={6}>
                                    <Form.Check
                                        type="checkbox"
                                        name="include_advances"
                                        checked={calculationData.include_advances}
                                        onChange={handleCalculationChange}
                                        label="Include Advance Deductions"
                                    />
                                </Col>

                                <Col md={12}>
                                    <h6 className="mt-3">Tax Settings</h6>
                                    <hr />
                                </Col>

                                <Col md={6}>
                                    <Form.Check
                                        type="checkbox"
                                        name="allowance_taxable"
                                        checked={calculationData.allowance_taxable}
                                        onChange={handleCalculationChange}
                                        label="Include Taxable Allowances"
                                    />
                                </Col>
                                <Col md={6}>
                                    <Form.Check
                                        type="checkbox"
                                        name="overtime_taxable"
                                        checked={calculationData.overtime_taxable}
                                        onChange={handleCalculationChange}
                                        label="Include Taxable Overtimes"
                                    />
                                </Col>
                                <Col md={6}>
                                    <Form.Check
                                        type="checkbox"
                                        name="bonus_taxable"
                                        checked={calculationData.bonus_taxable}
                                        onChange={handleCalculationChange}
                                        label="Include Taxable Bonuses"
                                    />
                                </Col>

                                {/* New Rebate Override Section */}
                                <Col md={12}>
                                    <h6 className="mt-3">Rebate Settings</h6>
                                    <hr />
                                </Col>

                                <Col md={12}>
                                    <Form.Check
                                        type="checkbox"
                                        name="override_rebate_requirement"
                                        checked={calculationData.override_rebate_requirement}
                                        onChange={(e) => {
                                            const isChecked = e.target.checked;
                                            handleCalculationChange(e);

                                            if (isChecked && selectedPayrollRun) {
                                                // Auto-populate with payroll run's company and locations
                                                const payrollRunLocations = Array.isArray(selectedPayrollRun.location)
                                                    ? selectedPayrollRun.location.map(loc => loc.toString())
                                                    : selectedPayrollRun.location
                                                        ? [selectedPayrollRun.location.toString()]
                                                        : [];

                                                setRebateFilters({
                                                    company: selectedPayrollRun.company.toString(),
                                                    location: '', // We'll filter by all payroll run locations in the useMemo
                                                    department: ''
                                                });
                                                setRebateEmployees([]);
                                                setRebateSearchTerm('');
                                            } else {
                                                // Clear when unchecked
                                                setRebateEmployees([]);
                                                setRebateFilters({
                                                    company: '',
                                                    location: '',
                                                    department: ''
                                                });
                                                setRebateSearchTerm('');
                                            }
                                        }}
                                        label="Override Rebate Requirement"
                                    />
                                    <Form.Text className="text-muted">
                                        Enable this to manually select employees who should receive rebate benefits
                                    </Form.Text>
                                </Col>

                                {/* Employee Selection Section - Only show when override is enabled */}
                                {calculationData.override_rebate_requirement && (
                                    <>
                                        <Col md={12}>
                                            <div className="border rounded p-3 bg-light">
                                                <h6 className="mb-3">Select Employees for Rebate</h6>

                                                {/* Company, Location, Department Filters */}
                                                <Row className="g-3 mb-3">
                                                    {!calculationData.override_rebate_requirement && (
                                                        <Col md={6}>
                                                            <Form.Group>
                                                                <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                                                <Form.Select
                                                                    value={rebateFilters.company}
                                                                    onChange={(e) => {
                                                                        const companyId = e.target.value;
                                                                        setRebateFilters({
                                                                            company: companyId,
                                                                            location: '',
                                                                            department: ''
                                                                        });
                                                                        setRebateEmployees([]);
                                                                    }}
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
                                                    )}

                                                    {calculationData.override_rebate_requirement && selectedPayrollRun && (
                                                        <Col md={12}>
                                                            <Form.Group>
                                                                <Form.Label>Payroll Run Details</Form.Label>
                                                                <div className="p-3 bg-info bg-opacity-10 rounded border">
                                                                    <div className="d-flex align-items-center justify-content-between">
                                                                        <div>
                                                                            <div className="fw-medium text-dark">{selectedPayrollRun.run_name}</div>
                                                                            <small className="text-muted">
                                                                                Company: {selectedPayrollRun.company_name}
                                                                            </small>
                                                                            <div className="mt-1">
                                                                                <small className="text-info">
                                                                                    Locations: {(() => {
                                                                                        // Get payroll run location IDs
                                                                                        const payrollRunLocationIds = Array.isArray(selectedPayrollRun.location)
                                                                                            ? selectedPayrollRun.location.map(loc => loc.toString())
                                                                                            : selectedPayrollRun.location
                                                                                                ? [selectedPayrollRun.location.toString()]
                                                                                                : [];

                                                                                        if (payrollRunLocationIds.length === 0) return 'No locations';

                                                                                        // Find location names
                                                                                        const locationNames = payrollRunLocationIds.map(id => {
                                                                                            const location = locations.find(loc => loc.id.toString() === id);
                                                                                            return location ? (location.location_name || location.name) : `Location ${id}`;
                                                                                        }).filter(Boolean);

                                                                                        if (locationNames.length === 0) return 'Locations not found';
                                                                                        if (locationNames.length === 1) return locationNames[0];
                                                                                        if (locationNames.length === 2) return locationNames.join(', ');
                                                                                        return `${locationNames[0]} +${locationNames.length - 1} more`;
                                                                                    })()}
                                                                                </small>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                                <Form.Text className="text-muted">
                                                                    Employees will be filtered based on this payroll run&apos;s company and locations
                                                                </Form.Text>
                                                            </Form.Group>
                                                        </Col>
                                                    )}

                                                    {!calculationData.override_rebate_requirement && (
                                                        <Col md={6}>
                                                            <Form.Group>
                                                                <Form.Label>Location (Optional)</Form.Label>
                                                                <Form.Select
                                                                    value={rebateFilters.location}
                                                                    onChange={(e) => {
                                                                        const locationId = e.target.value;
                                                                        setRebateFilters(prev => ({
                                                                            ...prev,
                                                                            location: locationId,
                                                                            department: ''
                                                                        }));
                                                                        setRebateEmployees(prev =>
                                                                            prev.filter(empId => {
                                                                                const emp = employees.find(e => e.employee_id === empId);
                                                                                return emp && (!locationId || emp.employee_working_location?.toString() === locationId);
                                                                            })
                                                                        );
                                                                    }}
                                                                    disabled={!rebateFilters.company}
                                                                >
                                                                    <option value="">All Locations</option>
                                                                    {filteredRebateLocations.map(location => (
                                                                        <option key={location.id} value={location.id}>
                                                                            {location.name}
                                                                        </option>
                                                                    ))}
                                                                </Form.Select>
                                                            </Form.Group>
                                                        </Col>
                                                    )}

                                                </Row>

                                                {/* Employee Search and Selection */}
                                                {rebateFilters.company && (
                                                    <>
                                                        <Row className="g-3 mb-3">
                                                            <Col md={8}>
                                                                <Form.Control
                                                                    type="text"
                                                                    placeholder="Search employees by name or ID..."
                                                                    value={rebateSearchTerm}
                                                                    onChange={(e) => setRebateSearchTerm(e.target.value)}
                                                                />
                                                            </Col>
                                                            <Col md={4}>
                                                                <div className="d-flex gap-2">
                                                                    <Button
                                                                        variant="outline-primary"
                                                                        size="sm"
                                                                        onClick={() => {
                                                                            setRebateEmployees(filteredRebateEmployees.map(emp => emp.employee_id));
                                                                        }}
                                                                        disabled={filteredRebateEmployees.length === 0}
                                                                    >
                                                                        Select All
                                                                    </Button>
                                                                    <Button
                                                                        variant="outline-secondary"
                                                                        size="sm"
                                                                        onClick={() => setRebateEmployees([])}
                                                                        disabled={rebateEmployees.length === 0}
                                                                    >
                                                                        Deselect All
                                                                    </Button>
                                                                </div>
                                                            </Col>
                                                        </Row>

                                                        {/* Employee List */}
                                                        <div style={{ maxHeight: '300px', overflowY: 'auto' }} className="border rounded p-2">
                                                            {filteredRebateEmployees.length > 0 ? (
                                                                filteredRebateEmployees.map(employee => (
                                                                    <div key={employee.employee_id} className="form-check mb-2">
                                                                        <input
                                                                            id={`employee-${employee.employee_id}`}
                                                                            className="form-check-input"
                                                                            type="checkbox"
                                                                            checked={rebateEmployees.includes(employee.employee_id)}
                                                                            onChange={(e) => {
                                                                                if (e.target.checked) {
                                                                                    setRebateEmployees(prev => [...prev, employee.employee_id]);
                                                                                } else {
                                                                                    setRebateEmployees(prev => prev.filter(id => id !== employee.employee_id));
                                                                                }
                                                                            }}
                                                                        />
                                                                        <label className="form-check-label" htmlFor={`employee-${employee.employee_id}`}>
                                                                            <div className="d-flex align-items-center">
                                                                                <div>
                                                                                    <div className="fw-medium">{employee.employee_full_name}</div>
                                                                                    <small className="text-muted">
                                                                                        {employee.employee_id} • {employee.employee_department_name || 'No Department'} • {employee.employee_designation_name || 'No Designation'}
                                                                                    </small>
                                                                                    <div className="mt-1">
                                                                                        <small className="text-info">
                                                                                            📍 {
                                                                                                locations.find(loc => loc.id === employee.employee_working_location)?.name || 'No Location'
                                                                                            }
                                                                                        </small>
                                                                                    </div>
                                                                                </div>
                                                                            </div>
                                                                        </label>
                                                                    </div>
                                                                ))
                                                            ) : (
                                                                <div className="text-center py-3">
                                                                    <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-48 text-muted mb-2" />
                                                                    <p className="text-muted mb-0">
                                                                        {rebateSearchTerm ? 'No employees found matching search criteria' :
                                                                            calculationData.override_rebate_requirement ? 'No employees found in this payroll run' :
                                                                                'No employees found for selected filters'}
                                                                    </p>
                                                                </div>
                                                            )}
                                                        </div>

                                                        <div className="mt-2 text-center">
                                                            <small className="text-muted">
                                                                {rebateEmployees.length} of {filteredRebateEmployees.length} employee(s) selected for rebate
                                                                {calculationData.override_rebate_requirement && (
                                                                    <span className="text-info ms-1">(from payroll run: {selectedPayrollRun?.run_name})</span>
                                                                )}
                                                                {rebateSearchTerm && filteredRebateEmployees.length !== employees.filter(emp => emp.employee_company?.toString() === rebateFilters.company?.toString()).length && (
                                                                    <span className="text-info ms-1">(filtered)</span>
                                                                )}
                                                            </small>
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        </Col>
                                    </>
                                )}


                                {/* Loan Skip Section */}
                                <Col md={12}>
                                    <h6 className="mt-3">Loan Deduction Settings</h6>
                                    <hr />
                                </Col>

                                <Col md={12}>
                                    <Form.Check
                                        type="checkbox"
                                        name="skip_loan_for_employee"
                                        checked={calculationData.skip_loan_for_employee}
                                        onChange={(e) => {
                                            const isChecked = e.target.checked;
                                            handleCalculationChange(e);

                                            if (!isChecked) {
                                                // Clear selected employees when unchecking
                                                setLoanSkipEmployees([]);
                                            }
                                        }}
                                        label="Skip Loan Deductions for Specific Employees"
                                    />
                                    <small className="text-muted d-block mt-1">
                                        Select employees who should not have loan deductions applied in this payroll run
                                    </small>
                                </Col>

                                {calculationData.skip_loan_for_employee && (
                                    <>
                                        <Col md={12}>
                                            <div className="border rounded p-3 bg-light">
                                                <div className="mb-3">
                                                    <strong>Select Employees to Skip Loan Deductions</strong>
                                                    <p className="text-muted small mb-3">
                                                        Choose employees from the payroll run: <strong>{selectedPayrollRun?.run_name}</strong>
                                                    </p>

                                                    {selectedPayrollRun && (
                                                        <>
                                                            {/* Search Input */}
                                                            <InputGroup className="mb-3">
                                                                <InputGroup.Text>
                                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                                </InputGroup.Text>
                                                                <Form.Control
                                                                    type="text"
                                                                    placeholder="Search employees by name, ID, department, or designation..."
                                                                    value={loanSkipSearchTerm}
                                                                    onChange={(e) => setLoanSkipSearchTerm(e.target.value)}
                                                                />
                                                                {loanSkipSearchTerm && (
                                                                    <Button
                                                                        variant="outline-secondary"
                                                                        onClick={() => setLoanSkipSearchTerm('')}
                                                                    >
                                                                        <IconifyIcon icon="solar:close-circle-broken" />
                                                                    </Button>
                                                                )}
                                                            </InputGroup>

                                                            {/* Select All / Deselect All */}
                                                            <div className="d-flex gap-2 mb-3">
                                                                <Button
                                                                    size="sm"
                                                                    variant="outline-primary"
                                                                    onClick={() => {
                                                                        // Handle both spellings (API typo)
                                                                        const allEmployeeIds = filteredLoanSkipEmployees.map(emp => emp.emloyee_id || emp.employee_id);
                                                                        setLoanSkipEmployees(allEmployeeIds);
                                                                    }}
                                                                    disabled={filteredLoanSkipEmployees.length === 0}
                                                                >
                                                                    <IconifyIcon icon="solar:check-square-broken" className="me-1" />
                                                                    Select All ({filteredLoanSkipEmployees.length})
                                                                </Button>
                                                                <Button
                                                                    size="sm"
                                                                    variant="outline-secondary"
                                                                    onClick={() => setLoanSkipEmployees([])}
                                                                    disabled={loanSkipEmployees.length === 0}
                                                                >
                                                                    <IconifyIcon icon="solar:close-square-broken" className="me-1" />
                                                                    Deselect All
                                                                </Button>
                                                            </div>

                                                            {/* Employee List */}
                                                            <div style={{ maxHeight: '400px', overflowY: 'auto' }} className="border rounded p-2">
                                                                {filteredLoanSkipEmployees.length > 0 ? (
                                                                    filteredLoanSkipEmployees.map(employee => {
                                                                        const empId = employee.emloyee_id || employee.employee_id;
                                                                        const isSelected = loanSkipEmployees.includes(empId);

                                                                        return (
                                                                            <div
                                                                                key={empId}
                                                                                className={`form-check mb-2 rounded p-4`}
                                                                            >
                                                                                <input
                                                                                    id={`loan-skip-${employee.emloyee_id || employee.employee_id}`}
                                                                                    className="form-check-input"
                                                                                    type="checkbox"
                                                                                    checked={loanSkipEmployees.includes(employee.emloyee_id || employee.employee_id)}
                                                                                    onChange={(e) => {
                                                                                        const empId = employee.emloyee_id || employee.employee_id;
                                                                                        if (e.target.checked) {
                                                                                            setLoanSkipEmployees(prev => [...prev, empId]);
                                                                                        } else {
                                                                                            setLoanSkipEmployees(prev => prev.filter(id => id !== empId));
                                                                                        }
                                                                                    }}
                                                                                />
                                                                                <label className="form-check-label w-100" htmlFor={`loan-skip-${employee.emloyee_id || employee.employee_id}`}>
                                                                                    <div className="d-flex align-items-center">
                                                                                        <div className="flex-grow-1">
                                                                                            <div className="fw-medium">{employee.employee_full_name}</div>
                                                                                            <small className="text-muted">
                                                                                                {employee.emloyee_id || employee.employee_id} • {employee.employee_department_name || 'No Department'} • {employee.employee_designation_name || 'No Designation'}
                                                                                            </small>
                                                                                            <div className="mt-1">
                                                                                                <small className="text-info">
                                                                                                    📍 {
                                                                                                        employee.employee_working_location_name || 'No Location'
                                                                                                    }
                                                                                                </small>
                                                                                            </div>
                                                                                        </div>
                                                                                    </div>
                                                                                </label>
                                                                            </div>
                                                                        );
                                                                    })

                                                                ) : (
                                                                    <div className="text-center py-3">
                                                                        <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-48 text-muted mb-2" />
                                                                        <p className="text-muted mb-0">
                                                                            {loanSkipSearchTerm ? 'No employees found matching search criteria' :
                                                                                'No employees found in this payroll run'}
                                                                        </p>
                                                                    </div>
                                                                )}
                                                            </div>

                                                            <div className="mt-2 text-center">
                                                                <small className="text-muted">
                                                                    <strong>{loanSkipEmployees.length}</strong> of <strong>{filteredLoanSkipEmployees.length}</strong> employee(s) selected to skip loan deductions
                                                                    <span className="text-info ms-1">(from payroll run: {selectedPayrollRun?.run_name})</span>
                                                                    {loanSkipSearchTerm && (
                                                                        <span className="text-warning ms-1"> • Search active</span>
                                                                    )}
                                                                </small>
                                                            </div>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </Col>
                                    </>
                                )}
                            </Row>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowCalculationModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={() => {
                                // Filter and validate loan skip employees - only include valid IDs
                                const validLoanSkipEmployees = loanSkipEmployees.filter(id => id && id.trim() !== '');

                                // Create the updated calculation data with current values
                                const updatedCalculationData = {
                                    ...calculationData,
                                    apply_rebate_for_employees: rebateEmployees,
                                    override_rebate_requirement: calculationData.override_rebate_requirement,
                                    skip_loan_for_employee: calculationData.skip_loan_for_employee && validLoanSkipEmployees.length > 0,
                                    skip_loans_for_employees: validLoanSkipEmployees
                                };

                                // Store it in a temporary variable and pass to confirmation
                                setCalculationData(updatedCalculationData);

                                handleConfirmAction({
                                    type: 'calculate',
                                    title: selectedPayrollRun?.status === 'CALCULATED' ? 'Recalculate Payroll' : 'Calculate Payroll',
                                    message: selectedPayrollRun?.status === 'CALCULATED'
                                        ? `Are you sure you want to recalculate payroll? ${validLoanSkipEmployees.length > 0 ? `\n\nLoan deductions will be skipped for ${validLoanSkipEmployees.length} selected employee(s).` : ''}`
                                        : `Are you sure you want to calculate payroll? ${validLoanSkipEmployees.length > 0 ? `\n\nLoan deductions will be skipped for ${validLoanSkipEmployees.length} selected employee(s).` : ''}`,
                                    updatedCalculationData: updatedCalculationData
                                }, selectedPayrollRun, true);
                            }}
                            disabled={calculating || !selectedPayrollRun || (calculationData.override_rebate_requirement && !rebateFilters.company)}
                        >
                            <IconifyIcon icon="solar:play-broken" className="me-1" />
                            {selectedPayrollRun?.status === 'CALCULATED' ? 'Start Recalculation' : 'Start Calculation'}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Confirmation Modal */}
                <Modal show={showConfirmModal} onHide={() => setShowConfirmModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:question-circle-broken" className="me-2" />
                            {confirmAction?.title || 'Confirm Action'}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="text-center">
                            <IconifyIcon
                                icon={
                                    confirmAction?.type === 'delete' ? "solar:trash-bin-trash-broken" :
                                        confirmAction?.type === 'calculate' ? "solar:calculator-broken" :
                                            confirmAction?.type === 'approve' ? "solar:check-circle-broken" :
                                                confirmAction?.type === 'finalize' ? "solar:shield-check-broken" :
                                                    confirmAction?.type === 'markPaid' ? "solar:dollar-minimalistic-broken" :
                                                        "solar:question-circle-broken"
                                }
                                className={`fs-48 mb-3 ${confirmAction?.type === 'delete' ? 'text-danger' :
                                    confirmAction?.type === 'calculate' ? 'text-info' :
                                        confirmAction?.type === 'approve' ? 'text-success' :
                                            confirmAction?.type === 'finalize' ? 'text-warning' :
                                                confirmAction?.type === 'markPaid' ? 'text-primary' :
                                                    'text-muted'
                                    }`}
                            />
                            <p className="mb-3">
                                {confirmAction?.message || 'Are you sure you want to proceed with this action?'}
                            </p>
                            {selectedPayrollRun && (
                                <div className="text-muted">
                                    <strong>Payroll Run:</strong> {selectedPayrollRun.run_name}
                                    <br />
                                    <strong>Company:</strong> {selectedPayrollRun.company_name}
                                </div>
                            )}
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleConfirmCancel}>
                            Cancel
                        </Button>
                        <Button
                            variant={
                                confirmAction?.type === 'delete' ? 'danger' :
                                    confirmAction?.type === 'calculate' ? 'info' :
                                        confirmAction?.type === 'approve' ? 'success' :
                                            confirmAction?.type === 'finalize' ? 'warning' :
                                                confirmAction?.type === 'markPaid' ? 'primary' :
                                                    'primary'
                            }
                            onClick={executeConfirmAction}
                            disabled={submitting || calculating}
                        >
                            {(submitting || calculating) ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Processing...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    {confirmAction?.title || 'Confirm'}
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Approval Status Modal */}
                <Modal show={showApprovalStatusModal} onHide={handleCloseApprovalStatusModal} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:shield-user-broken" className="me-2" />
                            Approval Status
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {loadingApprovalStatus && (
                            <div className="text-center py-3 mb-3">
                                <Spinner animation="border" size="sm" variant="primary" />
                                <span className="ms-2 small text-muted">Loading approval status...</span>
                            </div>
                        )}

                        {approvalStatusData && approvalStatusData.length > 0 ? (
                            <div className="table-responsive">
                                <Table size="sm" className="mb-0">
                                    <thead className="bg-light">
                                        <tr>
                                            <th>Layer</th>
                                            <th>Potential Approvers</th>
                                            <th>Action By</th>
                                            <th>Status</th>
                                            <th>Comments</th>
                                            <th>Date</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {approvalStatusData
                                            .sort((a, b) => (b.signatory_layer_number || 0) - (a.signatory_layer_number || 0))
                                            .map((approvalItem, idx) => (
                                                <tr key={idx}>
                                                    <td>Layer {approvalItem.signatory_layer_number}</td>
                                                    <td>
                                                        <div>
                                                            {approvalItem.signatory_details?.map(emp => emp.name).join(', ') || 'Not Assigned'}
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <div>
                                                            {approvalItem.action_by || '-'}
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <Badge bg={getStatusBadge(approvalItem.status)}>
                                                            {approvalItem.status}
                                                        </Badge>
                                                    </td>
                                                    <td>
                                                        <small>{formatComments(approvalItem.comments)}</small>
                                                    </td>
                                                    <td>
                                                        <small>
                                                            {approvalItem.updated_at ?
                                                                new Date(approvalItem.updated_at).toLocaleDateString() :
                                                                '-'
                                                            }
                                                        </small>
                                                    </td>
                                                </tr>
                                            ))}
                                    </tbody>
                                </Table>
                            </div>
                        ) : (
                            !loadingApprovalStatus && (
                                <div className="text-center py-4">
                                    <IconifyIcon icon="solar:shield-broken" className="fs-48 text-muted mb-3" />
                                    <h6 className="text-muted">No Approval Data Found</h6>
                                    <p className="text-muted mb-0">This payroll run has no approval information yet.</p>
                                </div>
                            )
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleCloseApprovalStatusModal}>
                            Close
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Export Modal */}
                <Modal show={showExportModal} onHide={() => { setShowExportModal(false); resetExportModal(); }} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:download-broken" className="me-2" />
                            Export Payroll Data
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {exportPayrollRun && (
                            <div className="mb-3">
                                <h6>Payroll Run: {exportPayrollRun.run_name}</h6>
                                <p className="text-muted">Company: {exportPayrollRun.company_name}</p>
                            </div>
                        )}

                        <Form>
                            <Row className="g-3">
                                {uiPermissions.canSystemGenerated && (
                                    <Col md={12}>
                                        <Form.Group className="mb-3">
                                            <Form.Check
                                                type="checkbox"
                                                id="system-generated-checkbox"
                                                label="Use System Generated Records"
                                                checked={systemGenerated}
                                                onChange={(e) => setSystemGenerated(e.target.checked)}
                                            />
                                            <Form.Text className="text-muted">
                                                Check this to export system-generated payroll records instead of regular records
                                            </Form.Text>
                                        </Form.Group>
                                    </Col>
                                )}
                                <Col md={12}>
                                    <Form.Group>
                                        <Form.Label>Export Type <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            value={exportType}
                                            onChange={(e) => {
                                                setExportType(e.target.value);
                                                // Fetch compare runs if compare option is selected
                                                if (e.target.value === 'compare_payroll' && exportPayrollRun) {
                                                    fetchComparePayrollRuns(exportPayrollRun.company);
                                                }
                                            }}
                                            required
                                        >
                                            <option value="basic_export">Payroll Report</option>
                                            <option value="main_report">Disbursement Report</option>
                                            <option value="location_reports">Location-wise Reports</option>
                                            <option value="tax_report">Tax Reports by Location</option>
                                            <option value="compare_payroll">Compare Payroll Runs</option>
                                        </Form.Select>
                                        <Form.Text className="text-muted">
                                            {exportType === 'basic_export' && "Export payroll records with salary details"}
                                            {exportType === 'main_report' && "Comprehensive report with employee breakdown and summary totals"}
                                            {exportType === 'location_reports' && "Location-wise payroll summary for the company"}
                                            {exportType === 'tax_report' && "Tax deduction reports grouped by location and payroll run"}
                                            {exportType === 'compare_payroll' && "Compare this payroll run with other payroll runs"}
                                        </Form.Text>
                                    </Form.Group>
                                </Col>

                                {exportType !== 'compare_payroll' && (
                                    <Col md={12}>
                                        <Form.Group>
                                            <Form.Label>Export Format <span className="text-danger">*</span></Form.Label>
                                            <Form.Select
                                                value={exportFormat}
                                                onChange={(e) => setExportFormat(e.target.value)}
                                                required
                                            >
                                                <option value="pdf">PDF (.pdf)</option>
                                                {uiPermissions.canExportExcel && (
                                                    <option value="excel">Excel (.xlsx)</option>
                                                )}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                )}

                                {exportType === 'compare_payroll' && (
                                    <>
                                        <Col md={12}>
                                            <Form.Group>
                                                <Form.Label>Export Format <span className="text-danger">*</span></Form.Label>
                                                <Form.Select
                                                    value={exportFormat}
                                                    onChange={(e) => setExportFormat(e.target.value)}
                                                    required
                                                >
                                                    <option value="pdf">PDF (.pdf)</option>
                                                    {uiPermissions.canExportExcel && (
                                                        <option value="excel">Excel (.xlsx)</option>
                                                    )}
                                                </Form.Select>
                                            </Form.Group>
                                        </Col>
                                        <Col md={12}>
                                            <Form.Group>
                                                <Form.Label>Base Payroll Run (Selected)</Form.Label>
                                                <div className="p-3 bg-light rounded border">
                                                    <div className="d-flex align-items-center justify-content-between">
                                                        <div className="d-flex align-items-center">
                                                            <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-3">
                                                                <IconifyIcon icon="solar:calculator-broken" className="text-primary fs-18" />
                                                            </div>
                                                            <div>
                                                                <div className="fw-medium text-dark">{exportPayrollRun?.run_name}</div>
                                                                <small className="text-muted">
                                                                    {exportPayrollRun?.pay_period_name} • {exportPayrollRun?.company_name}
                                                                </small>
                                                            </div>
                                                        </div>
                                                        <Badge bg="primary" className="px-2 py-1">
                                                            Base Run
                                                        </Badge>
                                                    </div>
                                                </div>
                                                <Form.Text className="text-muted">
                                                    This payroll run will be used as the base for comparison
                                                </Form.Text>
                                            </Form.Group>
                                        </Col>
                                        <Col md={12}>
                                            <Form.Group>
                                                <Form.Label>Select Payroll Runs to Compare <span className="text-danger">*</span></Form.Label>

                                                <SearchablePayrollRunDropdown
                                                    payrollRuns={comparePayrollRuns}
                                                    selectedRuns={selectedCompareRuns}
                                                    onSelect={(runId) => {
                                                        setSelectedCompareRuns(prev => [...prev, runId]);
                                                    }}
                                                    onRemove={(runId) => {
                                                        setSelectedCompareRuns(prev => prev.filter(id => id !== runId));
                                                    }}
                                                    placeholder="Search and select payroll runs to compare..."
                                                    baseRunId={exportPayrollRun?.id}
                                                />

                                                <Form.Text className="text-muted">
                                                    Search and select payroll runs to compare with <strong>{exportPayrollRun?.run_name}</strong>
                                                    {selectedCompareRuns.length > 0 && (
                                                        <span className="text-success ms-2">
                                                            • {selectedCompareRuns.length} run{selectedCompareRuns.length > 1 ? 's' : ''} selected for comparison
                                                        </span>
                                                    )}
                                                </Form.Text>
                                            </Form.Group>
                                        </Col>
                                    </>
                                )}

                                {(exportType === 'tax_report') && (
                                    <Col md={12}>
                                        <Form.Group className="mb-3">
                                            <Form.Check
                                                type="checkbox"
                                                id="include-zero-tax-employees"
                                                label="Include Zero Tax Employees"
                                                checked={includeZeroTaxEmployees}
                                                onChange={(e) => setIncludeZeroTaxEmployees(e.target.checked)}
                                            />
                                            <Form.Text className="text-muted">
                                                Check this to include employees with zero tax
                                            </Form.Text>
                                        </Form.Group>
                                    </Col>
                                )}

                                {(exportType === 'basic_export' || exportType === 'location_reports' || exportType === 'tax_report') && (
                                    <Col md={12}>
                                        <Form.Group>
                                            <Form.Label>
                                                Locations {exportType === 'basic_export' ? <span className="text-danger">*</span> : '(Optional)'}
                                            </Form.Label>

                                            {exportPayrollRun && (
                                                <div className="d-flex gap-2 mb-2">
                                                    <Button
                                                        variant="outline-primary"
                                                        size="sm"
                                                        onClick={() => {
                                                            const availableLocations = getAvailableExportLocations().map(loc => loc.id.toString());
                                                            setExportLocations(availableLocations);
                                                        }}
                                                        disabled={getAvailableExportLocations().length === 0}
                                                    >
                                                        <IconifyIcon icon="solar:check-square-broken" className="me-1" />
                                                        Select All
                                                    </Button>
                                                    <Button
                                                        variant="outline-secondary"
                                                        size="sm"
                                                        onClick={() => setExportLocations([])}
                                                        disabled={exportLocations.length === 0}
                                                    >
                                                        <IconifyIcon icon="solar:square-broken" className="me-1" />
                                                        Deselect All
                                                    </Button>
                                                    <div className="ms-auto text-muted small align-self-center">
                                                        {exportLocations.length} of {getAvailableExportLocations().length} selected
                                                    </div>
                                                </div>
                                            )}

                                            <Form.Select
                                                value=""
                                                onChange={(e) => {
                                                    const selectedId = e.target.value;
                                                    if (selectedId && !exportLocations.includes(selectedId)) {
                                                        setExportLocations(prev => [...prev, selectedId]);
                                                    }
                                                }}
                                            >
                                                <option value="">Select Location to Export</option>
                                                {getAvailableExportLocations().map(location => (
                                                    <option key={location.id} value={location.id}>
                                                        {location.name || location.location_name} - {location.location_type}
                                                    </option>
                                                ))}
                                            </Form.Select>

                                            {exportLocations.length > 0 && (
                                                <div className="mt-2">
                                                    <div className="d-flex flex-wrap gap-2">
                                                        {exportLocations.map(locationId => {
                                                            const location = locations.find(loc => loc.id.toString() === locationId.toString());
                                                            return location ? (
                                                                <Badge
                                                                    key={locationId}
                                                                    bg="primary"
                                                                    className="d-flex align-items-center gap-1 px-2 py-1"
                                                                >
                                                                    <span>{location.name || location.location_name}</span>
                                                                    <button
                                                                        type="button"
                                                                        className="btn-close btn-close-white"
                                                                        style={{ fontSize: '0.7rem' }}
                                                                        onClick={() => {
                                                                            setExportLocations(prev => prev.filter(id => id !== locationId));
                                                                        }}
                                                                        aria-label="Remove location"
                                                                    />
                                                                </Badge>
                                                            ) : null;
                                                        })}
                                                    </div>
                                                </div>
                                            )}

                                            <Form.Text className="text-muted">
                                                {exportType === 'basic_export' ?
                                                    (exportLocations.length === 0 ? "Select locations to export data for" : `${exportLocations.length} location(s) selected`) :
                                                    (exportLocations.length === 0 ? "Leave empty to include all locations" : `${exportLocations.length} location(s) selected`)
                                                }
                                            </Form.Text>
                                        </Form.Group>
                                    </Col>
                                )}
                            </Row>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => { setShowExportModal(false); resetExportModal(); }}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleAdvancedExport}
                            disabled={
                                exporting ||
                                (exportType === 'basic_export' && exportLocations.length === 0) ||
                                (exportType === 'compare_payroll' && selectedCompareRuns.length === 0)
                            }
                        >
                            {exporting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Exporting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:download-broken" className="me-1" />
                                    Export {exportType === 'compare_payroll' ? 'Comparison' : exportFormat.toUpperCase()}
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Verification Modal */}
                <Modal show={showVerificationModal} onHide={() => {
                    setShowVerificationModal(false);
                    setVerificationData(null);
                    setIncludeSearchTerm('');
                    setExcludeSearchTerm('');
                    setShowCreateModal(true);
                }} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                            Payroll Run Verification
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="mb-3">
                            <h6>Are you sure you want to proceed?</h6>
                            <p className="text-muted">
                                Review the employees included and excluded from this payroll run before {selectedPayrollRun ? 'updating' : 'creating'}.
                            </p>
                        </div>

                        <Row>
                            {/* Employees included in payroll */}
                            <Col md={6}>
                                <Card className="h-100">
                                    <CardHeader className="bg-success bg-opacity-10">
                                        <h6 className="mb-0 text-success">
                                            <IconifyIcon icon="solar:user-check-broken" className="me-2" />
                                            Employees included in this payroll
                                        </h6>
                                    </CardHeader>
                                    <CardBody>
                                        {/* Search for included employees */}
                                        <div className="mb-3">
                                            <Form.Control
                                                type="text"
                                                size="sm"
                                                placeholder="Search by employee name or ID..."
                                                value={includeSearchTerm}
                                                onChange={(e) => setIncludeSearchTerm(e.target.value)}
                                            />
                                        </div>

                                        <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                            {filteredIncludedEmployees.length > 0 ? (
                                                <div className="list-group list-group-flush">
                                                    {filteredIncludedEmployees.map((employee, index) => (
                                                        <div key={index} className="list-group-item border-0 px-0 py-2">
                                                            <div className="d-flex align-items-center">
                                                                <div className="avatar-xs bg-success bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-3">
                                                                    <IconifyIcon icon="solar:user-broken" className="text-success fs-12" />
                                                                </div>
                                                                <div>
                                                                    <div className="fw-medium">{employee.employee_full_name}</div>
                                                                    <small className="text-muted">{employee.employee_id}</small>
                                                                    <div className="mt-1">
                                                                        <small className="text-info">
                                                                            {employee.department || 'No Department'} ➡️ {employee.designation || 'No Designation'}
                                                                        </small>
                                                                    </div>
                                                                    <div className="mt-1">
                                                                        <small className="text-secondary">
                                                                            💼 {employee.working_location || 'No Location'}
                                                                        </small>
                                                                    </div>

                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div className="text-center py-3">
                                                    <IconifyIcon icon="solar:user-broken" className="fs-48 text-muted mb-2" />
                                                    <p className="text-muted mb-0">
                                                        {includeSearchTerm ? 'No employees found matching search' : 'No employees to include'}
                                                    </p>
                                                </div>
                                            )}
                                        </div>

                                        {verificationData?.successful_employees && (
                                            <div className="mt-2 text-center">
                                                <small className="text-muted">
                                                    {filteredIncludedEmployees.length} of {verificationData.successful_employees.length} employees
                                                </small>
                                            </div>
                                        )}
                                    </CardBody>
                                </Card>
                            </Col>

                            {/* Employees not included in payroll */}
                            <Col md={6}>
                                <Card className="h-100">
                                    <CardHeader className="bg-warning bg-opacity-10">
                                        <h6 className="mb-0 text-warning">
                                            <IconifyIcon icon="solar:user-minus-broken" className="me-2" />
                                            Employees who are not included in this payroll
                                        </h6>
                                    </CardHeader>
                                    <CardBody>
                                        {/* Search for excluded employees */}
                                        <div className="mb-3">
                                            <Form.Control
                                                type="text"
                                                size="sm"
                                                placeholder="Search by employee name or ID..."
                                                value={excludeSearchTerm}
                                                onChange={(e) => setExcludeSearchTerm(e.target.value)}
                                            />
                                        </div>

                                        <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                            {filteredExcludedEmployees.length > 0 ? (
                                                <div className="list-group list-group-flush">
                                                    {filteredExcludedEmployees.map((employee, index) => (
                                                        <div key={index} className="list-group-item border-0 px-0 py-2">
                                                            <div className="d-flex align-items-center">
                                                                <div className="avatar-xs bg-warning bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-3">
                                                                    <IconifyIcon icon="solar:user-broken" className="text-warning fs-12" />
                                                                </div>
                                                                <div className="flex-grow-1">
                                                                    <div className="fw-medium">{employee.employee_full_name}</div>
                                                                    <small className="text-muted">{employee.employee_id}</small>
                                                                    <div className="mt-1">
                                                                        <small className="text-info">
                                                                            {employee.department || 'No Department'} ➡️ {employee.designation || 'No Designation'}
                                                                        </small>
                                                                    </div>
                                                                    <div className="mt-1">
                                                                        <small className="text-secondary">
                                                                            💼 {employee.working_location || 'No Location'}
                                                                        </small>
                                                                    </div>
                                                                    <div className="mt-1">
                                                                        <small className="text-danger">
                                                                            → No salary structure assigned
                                                                        </small>
                                                                    </div>
                                                                </div>

                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div className="text-center py-3">
                                                    <IconifyIcon icon="solar:check-circle-broken" className="fs-48 text-success mb-2" />
                                                    <p className="text-success mb-0">
                                                        {excludeSearchTerm ? 'No employees found matching search' : 'All employees are included!'}
                                                    </p>
                                                </div>
                                            )}
                                        </div>

                                        {verificationData?.unsuccessful_employees && (
                                            <div className="mt-2 text-center">
                                                <small className="text-muted">
                                                    {filteredExcludedEmployees.length} of {verificationData.unsuccessful_employees.length} employees
                                                </small>
                                            </div>
                                        )}
                                    </CardBody>
                                </Card>
                            </Col>
                        </Row>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => {
                            setShowVerificationModal(false);
                            setVerificationData(null);
                            setIncludeSearchTerm('');
                            setExcludeSearchTerm('');
                            setShowCreateModal(true);
                        }}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={confirmCreatePayrollRun}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    {selectedPayrollRun ? 'Updating...' : 'Creating...'}
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    {selectedPayrollRun ? 'Update' : 'Create'}
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                <style jsx>{`
                .table-responsive::-webkit-scrollbar {
    height: 12px;
    width: 12px;
}

.table-responsive::-webkit-scrollbar-track {
    background: #f1f1f1;
    border-radius: 6px;
}

.table-responsive::-webkit-scrollbar-thumb {
    background: #c1c1c1;
    border-radius: 6px;
}

.table-responsive::-webkit-scrollbar-thumb:hover {
    background: #a1a1a1;
}

.table-responsive::-webkit-scrollbar-corner {
    background: #f1f1f1;
}

/* For Firefox */
.table-responsive {
    scrollbar-width: thin;
    scrollbar-color: #c1c1c1 #f1f1f1;
}

/* Ensure sticky columns work properly with scroll */
.table th:first-child,
.table td:first-child {
    position: sticky;
    left: 0;
    z-index: 10;
    box-shadow: 2px 0 5px -2px rgba(0,0,0,0.1);
}

.table th:nth-child(2),
.table td:nth-child(2) {
    position: sticky;
    left: 200px; /* Width of first column */
    z-index: 9;
    box-shadow: 2px 0 5px -2px rgba(0,0,0,0.1);
}
                .location-badge {
                    max-width: 200px;
                    word-wrap: break-word;
                    white-space: normal;
                }

                .location-badge .btn-close {
                    --bs-btn-close-bg: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='%23ffffff'%3e%3cpath d='m.235 1.027 1.027-.235 6.738 6.738 6.738-6.738 1.027.235-6.738 6.738 6.738 6.738-1.027.235L8 8.235l-6.738 6.738-.235-1.027L7.765 8 1.027 1.262z'/%3e%3c/svg%3e");
                }

                .location-dropdown {
                    border: 1px solid #dee2e6;
                    border-radius: 0.375rem;
                    padding: 0.375rem 0.75rem;
                    background-color: white;
                    cursor: pointer;
                }

                .location-dropdown:disabled {
                    background-color: #e9ecef;
                    cursor: not-allowed;
                }
            `}</style>
            </>
        </PageAccessGuard >
    );
};

export default PayrollRunManagementPage;