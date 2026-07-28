'use client';

import React, { useCallback, useEffect, useState, useMemo } from 'react';
import { Form, Card, CardBody, Table, Spinner } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import { payrollRunApi } from '../../utils/payrollRunApi';
import { showToast } from '@/utils/toast';
import AppButton from '@/components/ui/AppButton';
import { formatCurrency } from '@/utils/numberFormatter';
import BackButton from '@/components/ui/BackButton';
import AppModal from '@/components/ui/AppModal';
import { useModal } from '@/hooks/useModalView';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { usePayrollSpreadsheetConfig } from '../../hooks/usePayrollSpreadsheetConfig';
import { useBreakdownTableConfig } from '../../hooks/useBreakdownTableConfig';
import TableView from '@/components/table/TableView';
import * as XLSX from 'xlsx';

// Detail table inside the breakdown modal utilizing TableView and useBreakdownTableConfig
const BreakdownDetailTable = ({ employees, isDeduction }) => {
    const { columns } = useBreakdownTableConfig(isDeduction);
    return (
        <TableView
            data={employees}
            columns={columns}
            showSerial={true}
            striped={true}
            bordered={true}
        />
    );
};

// Breakdown modal displaying total sums for allowances and deductions with collapsible employee details
const BreakdownModal = ({ show, onHide, records, dynamicKeys }) => {
    const [expandedKey, setExpandedKey] = useState(null);

    const summary = useMemo(() => {
        const data = [];
        
        const addCategory = (title, keys, recordField) => {
            keys.forEach(k => {
                const employees = [];
                let sum = 0;
                records.forEach(r => {
                    const val = parseFloat(r[recordField]?.[k]) || 0;
                    if (val > 0) {
                        sum += val;
                        employees.push({
                            id: r.employee_id_display || r.employee || '—',
                            name: r.employee_name || '—',
                            amount: val
                        });
                    }
                });
                if (sum > 0) {
                    data.push({
                        key: `${title}-${k}`,
                        label: `${title}: ${k}`,
                        category: title,
                        name: k,
                        total: sum,
                        employees: employees.sort((a, b) => b.amount - a.amount)
                    });
                }
            });
        };

        addCategory('Allowance', dynamicKeys.allowances, 'allowances');
        addCategory('Overtime', dynamicKeys.overtime, 'overtime');
        addCategory('Bonus', dynamicKeys.bonuses, 'bonuses');
        addCategory('Att. Deduction', dynamicKeys.attendanceDeductions, 'attendance_deductions');
        addCategory('Loan Deduction', dynamicKeys.loanDeductions, 'loan_deductions');
        addCategory('Advance Deduction', dynamicKeys.advanceDeductions, 'advance_deductions');
        addCategory('Tax Deduction', dynamicKeys.taxDeductions, 'tax_deductions');
        addCategory('Outstanding Deduction', dynamicKeys.outstandingDeductions, 'outstanding_deductions_for_current_month');

        return data;
    }, [records, dynamicKeys]);

    // Reset expanded state when modal visibility changes
    useEffect(() => {
        if (!show) {
            setExpandedKey(null);
        }
    }, [show]);

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Payroll Component Breakdown"
            showFooter={true}
            showSubmit={false}
            cancelLabel="Close"
            size="lg"
        >
            <style dangerouslySetInnerHTML={{ __html: `
                .breakdown-row {
                    cursor: pointer;
                    transition: background-color 0.2s ease;
                }
                .breakdown-row:hover {
                    background-color: rgba(0, 0, 0, 0.015) !important;
                }
            `}} />
            <div className="d-flex flex-column gap-3">
                {summary.length > 0 ? (
                    summary.map((item, idx) => {
                        const isExpanded = expandedKey === item.key;
                        const isDeduction = item.category.toLowerCase().includes('deduction');
                        
                        // Professional neutral colors: primary (blue) for credit components, secondary (slate) for deductions
                        const badgeBg = isDeduction ? 'rgba(108, 117, 125, 0.08)' : 'rgba(13, 110, 253, 0.08)';
                        const badgeText = isDeduction ? '#6c757d' : '#0d6efd';
                        const badgeBorder = isDeduction ? 'rgba(108, 117, 125, 0.15)' : 'rgba(13, 110, 253, 0.15)';
                        
                        return (
                            <div 
                                key={item.key} 
                                className="border rounded-3 bg-white"
                                style={{ transition: 'all 0.2s ease', boxShadow: isExpanded ? '0 4px 12px rgba(0, 0, 0, 0.03)' : 'none' }}
                            >
                                {/* Header Row */}
                                <div 
                                    className="d-flex align-items-center justify-content-between p-3 breakdown-row select-none"
                                    onClick={() => setExpandedKey(isExpanded ? null : item.key)}
                                    style={{ borderBottom: isExpanded ? '1px solid #f1f5f9' : 'none' }}
                                >
                                    <div className="d-flex align-items-center gap-3">
                                        {/* Category Badge */}
                                        <span 
                                            className="badge px-2 py-1 fs-11 fw-semibold"
                                            style={{ 
                                                backgroundColor: badgeBg, 
                                                color: badgeText, 
                                                border: `1px solid ${badgeBorder}`,
                                                borderRadius: '4px' 
                                            }}
                                        >
                                            {item.category}
                                        </span>
                                        {/* Component Name */}
                                        <span className="fw-semibold text-dark fs-13">
                                            {item.name}
                                        </span>
                                        {/* Employee Count Pill */}
                                        <span className="text-muted fs-11">
                                            ({item.employees.length} {item.employees.length === 1 ? 'employee' : 'employees'})
                                        </span>
                                    </div>
                                    
                                    <div className="d-flex align-items-center gap-3">
                                        {/* Total Amount */}
                                        <span className="fw-bold font-monospace fs-14 text-dark-emphasis">
                                            {isDeduction ? '-' : '+'}{formatCurrency(item.total)}
                                        </span>
                                        <IconifyIcon 
                                            icon={isExpanded ? "solar:alt-arrow-up-linear" : "solar:alt-arrow-down-linear"} 
                                            className="text-muted fs-16" 
                                        />
                                    </div>
                                </div>

                                {/* Expanded Child Section */}
                                {isExpanded && (
                                    <div className="bg-light bg-opacity-25 p-3">
                                        <div className="text-muted fw-semibold mb-2 fs-10 select-none" style={{ letterSpacing: '0.05em' }}>
                                            CONTRIBUTING EMPLOYEES
                                        </div>
                                        <div className="overflow-auto border rounded bg-white" style={{ maxHeight: '280px' }}>
                                            <BreakdownDetailTable 
                                                employees={item.employees}
                                                isDeduction={isDeduction}
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })
                ) : (
                    <div className="text-center text-muted py-4 border rounded-3 bg-white">
                        No component breakdown available.
                    </div>
                )}
            </div>
        </AppModal>
    );
};

const PayrollRunRecordsPage = () => {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const requestId = params?.id;
    const companyId = searchParams.get('company_id') || '';

    const FEATURE_NAME = 'payroll-run-management';
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view',
        'update',
        'export'
    ]);

    const breakdownModal = useModal();
    const discardModal = useModal();

    const [records, setRecords] = useState([]);
    const [excelData, setExcelData] = useState([]);
    const [editedRecords, setEditedRecords] = useState(new Set());
    const [runDetails, setRunDetails] = useState(null);
    const [companySettings, setCompanySettings] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    const loadData = useCallback(async () => {
        if (!requestId) return;
        setPageLoading(true);
        try {
            const [recordsData, detailsData] = await Promise.all([
                payrollRunApi.fetchRecords(requestId),
                payrollRunApi.getDetail(requestId)
            ]);
            setRecords(recordsData || []);
            setExcelData(JSON.parse(JSON.stringify(recordsData || [])));
            setRunDetails(detailsData);
            
            // Fetch company payroll settings
            const company = detailsData?.company || companyId;
            if (company) {
                const response = await payrollRunApi.getCompanySettings(company);
                const settingsData = response?.payroll_setting?.results?.[0] || null;
                setCompanySettings(settingsData);
            }
            
            setEditedRecords(new Set());
        } catch (err) {
            showToast(err.message || 'Failed to load payroll records.', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [requestId]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    useEffect(() => {
        let intervalId;
        if (runDetails?.status?.toUpperCase() === 'PROCESSING') {
            intervalId = setInterval(() => {
                payrollRunApi.getDetail(requestId)
                    .then(detailsData => {
                        setRunDetails(detailsData);
                        if (detailsData?.status?.toUpperCase() !== 'PROCESSING') {
                            loadData();
                        }
                    })
                    .catch(err => console.error('Failed to poll payroll run details:', err));
            }, 3000);
        }
        return () => {
            if (intervalId) clearInterval(intervalId);
        };
    }, [runDetails?.status, requestId, loadData]);

    useEffect(() => {
        const handleBeforeUnload = (e) => {
            if (editedRecords.size > 0) {
                const message = 'You have unsaved changes. Are you sure you want to leave?';
                e.preventDefault();
                e.returnValue = message;
                return message;
            }
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload);
        };
    }, [editedRecords]);

    const handleBackClick = () => {
        if (editedRecords.size > 0) {
            discardModal.show();
        } else {
            router.push(fallbackUrl);
        }
        return Promise.resolve();
    };

    const isCalculating = useMemo(() => {
        return runDetails?.status?.toUpperCase() === 'PROCESSING';
    }, [runDetails]);

    const isReadOnly = useMemo(() => {
        if (isCalculating) return true;
        // Respect explicit can_update flag from details API if present
        if (runDetails && typeof runDetails.can_update === 'boolean') {
            return !runDetails.can_update || !can.update;
        }

        // Fallback status checks
        return runDetails?.status === 'POSTED' || 
               runDetails?.status === 'APPROVED' || 
               runDetails?.status === 'Approved' || 
               runDetails?.status === 'FINALIZED' || 
               runDetails?.status === 'Finalized' || 
               runDetails?.is_paid || 
               !can.update;
    }, [runDetails, can.update, isCalculating]);

    const getRowValidationError = (r) => {
        const totalDays = parseFloat(r.total_days_in_the_month) || 0;
        
        const workingDays = (parseFloat(r.days_present) || 0) + 
                            (parseFloat(r.days_half_day) || 0) + 
                            (parseFloat(r.days_late) || 0);
                            
        const absentDays = parseFloat(r.days_absent) || 0;
        
        const totalLeave = Object.values(r.leave || {}).reduce((sum, v) => sum + (parseFloat(v) || 0), 0);
        
        const totalHolidays = (parseFloat(r.weekly_holidays) || 0) + 
                              (parseFloat(r.special_holidays) || 0);

        const sum = workingDays + absentDays + totalLeave + totalHolidays;
        
        // If all fields are 0, it means it is uncalculated/empty; don't trigger validation error
        if (workingDays === 0 && absentDays === 0 && totalLeave === 0 && totalHolidays === 0) {
            return null;
        }
        
        if (sum !== totalDays) {
            return `Total days mismatch (Sum: ${sum}, Expected: ${totalDays})`;
        }
        return null;
    };

    const getDaysStatusTooltip = (r) => {
        const totalDays = parseFloat(r.total_days_in_the_month) || 0;
        
        const present = parseFloat(r.days_present) || 0;
        const halfDay = parseFloat(r.days_half_day) || 0;
        const late = parseFloat(r.days_late) || 0;
        const absent = parseFloat(r.days_absent) || 0;
        
        const totalLeave = Object.values(r.leave || {}).reduce((sum, v) => sum + (parseFloat(v) || 0), 0);
        const totalHolidays = (parseFloat(r.weekly_holidays) || 0) + 
                              (parseFloat(r.special_holidays) || 0);

        const sum = present + halfDay + late + absent + totalLeave + totalHolidays;
        
        if (sum === 0) {
            return `Expected total days: ${totalDays}`;
        }
        
        const diff = sum - totalDays;
        if (diff > 0) {
            return `Crossed by ${diff} day${diff === 1 ? '' : 's'} (Sum: ${sum} / Expected: ${totalDays})`;
        } else if (diff < 0) {
            return `Deficit of ${Math.abs(diff)} day${Math.abs(diff) === 1 ? '' : 's'} (Sum: ${sum} / Expected: ${totalDays})`;
        }
        return `Sum: ${sum} / Expected: ${totalDays} (Perfect Match)`;
    };

    const isInputInvalid = (r, field) => {
        const totalDays = parseFloat(r.total_days_in_the_month) || 0;
        const val = parseFloat(r[field]) || 0;
        return val < 0 || val > totalDays;
    };

    const formatInputValue = (val) => {
        if (val === undefined || val === null || val === '') return '';
        const num = parseFloat(val);
        return isNaN(num) ? val : num.toFixed(2);
    };

    const filteredRecords = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        if (!query) return excelData;
        return excelData.filter(r => 
            (r.employee_name && r.employee_name.toLowerCase().includes(query)) ||
            (r.employee_id_display && r.employee_id_display.toLowerCase().includes(query)) ||
            (r.employee_department && r.employee_department.toLowerCase().includes(query)) ||
            (r.employee_designation && r.employee_designation.toLowerCase().includes(query)) ||
            (r.employee_working_location && r.employee_working_location.toLowerCase().includes(query))
        );
    }, [excelData, searchQuery]);

    // Extract unique dynamic keys from original records to build the columns
    const dynamicKeys = useMemo(() => {
        const allowanceKeys = new Set();
        const overtimeKeys = new Set();
        const bonusKeys = new Set();
        const attendanceDeductionKeys = new Set();
        const taxKeys = new Set();
        const loanKeys = new Set();
        const advanceKeys = new Set();
        const outstandingKeys = new Set();

        records.forEach(r => {
            Object.keys(r.allowances || {}).forEach(k => allowanceKeys.add(k));
            Object.keys(r.overtime || {}).forEach(k => overtimeKeys.add(k));
            Object.keys(r.bonuses || {}).forEach(k => bonusKeys.add(k));
            Object.keys(r.attendance_deductions || {}).forEach(k => attendanceDeductionKeys.add(k));
            Object.keys(r.tax_deductions || {}).forEach(k => taxKeys.add(k));
            Object.keys(r.loan_deductions || {}).forEach(k => loanKeys.add(k));
            Object.keys(r.advance_deductions || {}).forEach(k => advanceKeys.add(k));
            Object.keys(r.outstanding_deductions_for_current_month || {}).forEach(k => outstandingKeys.add(k));
        });

        return {
            allowances: Array.from(allowanceKeys),
            overtime: Array.from(overtimeKeys),
            bonuses: Array.from(bonusKeys),
            attendanceDeductions: Array.from(attendanceDeductionKeys),
            taxDeductions: Array.from(taxKeys),
            loanDeductions: Array.from(loanKeys),
            advanceDeductions: Array.from(advanceKeys),
            outstandingDeductions: Array.from(outstandingKeys)
        };
    }, [records]);

    // Resolve column layout dynamically from the spreadsheet hook configuration
    const columns = usePayrollSpreadsheetConfig(dynamicKeys);

    // Build two-row category header groups
    const categoryHeaders = useMemo(() => {
        if (!columns || columns.length === 0) return [];
        
        const groups = [];
        
        // The first two sticky columns will span 2 rows vertically, so they are marked as rowSpan: 2
        groups.push({
            category: 'info',
            colSpan: 1,
            rowSpan: 2,
            label: 'Employee ID'
        });
        groups.push({
            category: 'info',
            colSpan: 1,
            rowSpan: 2,
            label: 'Employee Name'
        });
        
        if (columns.length > 2) {
            let currentGroup = {
                category: columns[2].category,
                colSpan: 1,
                rowSpan: 1
            };
            
            for (let i = 3; i < columns.length; i++) {
                if (columns[i].category === currentGroup.category) {
                    currentGroup.colSpan++;
                } else {
                    groups.push(currentGroup);
                    currentGroup = {
                        category: columns[i].category,
                        colSpan: 1,
                        rowSpan: 1
                    };
                }
            }
            groups.push(currentGroup);
        }
        
        const categoryLabels = {
            info: 'Employee Details',
            attendance: 'Attendance Metrics',
            allowance: 'Allowances & Earnings',
            deduction: 'Deductions & Recoveries',
            summary: 'Payment & Financial Summary'
        };
        
        return groups.map(g => {
            if (g.label) return g;
            return {
                ...g,
                label: categoryLabels[g.category] || g.category
            };
        });
    }, [columns]);

    // Calculate sum of columns for the bottom summary bar
    const summaryTotals = useMemo(() => {
        let totalBaseSalary = 0;
        let totalGrossPay = 0;
        let totalIncome = 0;
        let totalDeductions = 0;
        let totalNetWages = 0;

        if (!isCalculating) {
            filteredRecords.forEach((r) => {
                totalBaseSalary += parseFloat(r.base_salary) || 0;
                totalGrossPay += parseFloat(r.gross_salary) || 0;
                totalIncome += parseFloat(r.total_income) || 0;
                totalDeductions += parseFloat(r.total_deductions) || 0;
                totalNetWages += parseFloat(r.net_salary) || 0;
            });
        }

        return {
            totalBaseSalary,
            totalGrossPay,
            totalIncome,
            totalDeductions,
            totalNetWages
        };
    }, [filteredRecords, isCalculating]);

    const handleCellChange = (recordId, field, value, subkey = null) => {
        if (isReadOnly) return;

        setEditedRecords((prev) => {
            const next = new Set(prev);
            next.add(recordId);
            return next;
        });

        setExcelData((prev) => 
            prev.map((r) => {
                if (r.id !== recordId) return r;
                
                const updated = { ...r };
                if (subkey) {
                    updated[field] = {
                        ...(updated[field] || {}),
                        [subkey]: value === '' ? '' : (parseFloat(value) || 0)
                    };
                } else {
                    if (field === 'remarks') {
                        updated[field] = value;
                    } else {
                        updated[field] = value === '' ? '' : (parseFloat(value) || 0);
                    }
                }

                // Calculate dynamically computed values
                const base = parseFloat(updated.base_salary) || 0;
                const totalDays = parseFloat(updated.total_days_in_the_month) || 30;
                
                // Attendance balance validation and dynamic deductions
                const isFixed30 = companySettings?.use_fixed_30_days ?? false;
                const dailySalary = totalDays > 0 ? (isFixed30 ? (base / 30) : (base / totalDays)) : 0;

                // 1. Absent Deductions
                const absentDays = parseFloat(updated.days_absent) || 0;
                const absentDeduction = Math.round(dailySalary * absentDays);
                
                // 2. Late Penalty Deductions
                const daysLate = parseFloat(updated.days_late) || 0;
                const allowLatePenalty = companySettings?.allow_late_penalty ?? false;
                const lateThreshold = parseFloat(companySettings?.late_days_threshold) || 1;
                const lateAmount = parseFloat(companySettings?.late_days_amount) || 1;
                const latePercent = parseFloat(companySettings?.late_penalty_percentage) || 100;
                
                let lateDeduction = 0;
                if (allowLatePenalty && daysLate > 0 && lateThreshold > 0) {
                    const penaltyDays = Math.floor(daysLate / lateThreshold);
                    lateDeduction = Math.round(dailySalary * lateAmount * (latePercent / 100) * penaltyDays);
                }

                // Update dynamic attendance deductions in the record
                updated.attendance_deductions = {
                    ...(updated.attendance_deductions || {}),
                    'Absent Deduction': absentDeduction,
                    'Late Deduction': lateDeduction
                };

                // Recalculate totals dynamically
                const totalAllowances = Object.values(updated.allowances || {}).reduce((sum, v) => sum + (parseFloat(v) || 0), 0);
                const totalOvertime = Object.values(updated.overtime || {}).reduce((sum, v) => sum + (parseFloat(v) || 0), 0);
                const totalBonuses = Object.values(updated.bonuses || {}).reduce((sum, v) => sum + (parseFloat(v) || 0), 0);
                
                const gross = base + totalAllowances + totalOvertime + totalBonuses;
                updated.gross_salary = gross.toFixed(2);

                const attDeductions = Object.values(updated.attendance_deductions || {}).reduce((sum, v) => sum + (parseFloat(v) || 0), 0);
                const loanDeductions = Object.values(updated.loan_deductions || {}).reduce((sum, v) => sum + (parseFloat(v) || 0), 0);
                const advDeductions = Object.values(updated.advance_deductions || {}).reduce((sum, v) => sum + (parseFloat(v) || 0), 0);
                const taxDeductions = Object.values(updated.tax_deductions || {}).reduce((sum, v) => sum + (parseFloat(v) || 0), 0);
                const regDeductions = Object.values(updated.regular_deductions || {}).reduce((sum, v) => sum + (parseFloat(v) || 0), 0);
                const outDeductions = Object.values(updated.outstanding_deductions_for_current_month || {}).reduce((sum, v) => sum + (parseFloat(v) || 0), 0);

                const totalDeductions = attDeductions + loanDeductions + advDeductions + taxDeductions + regDeductions + outDeductions;
                updated.total_deductions = totalDeductions.toFixed(2);
                updated.net_salary = (gross - totalDeductions).toFixed(2);

                // Recalculate dynamic total_income: Gross - absent/late deductions (attendance deductions)
                updated.total_income = gross - attDeductions;

                return updated;
            })
        );
    };

    const handleSaveChanges = async () => {
        // Check for validation errors
        const hasValidationErrors = excelData.some(r => getRowValidationError(r) !== null);
        const hasCellErrors = excelData.some(r => 
            isInputInvalid(r, 'days_present') ||
            isInputInvalid(r, 'days_absent') ||
            isInputInvalid(r, 'days_late') ||
            isInputInvalid(r, 'days_half_day') ||
            isInputInvalid(r, 'days_on_leave') ||
            isInputInvalid(r, 'weekly_holidays') ||
            isInputInvalid(r, 'special_holidays')
        );

        if (hasValidationErrors || hasCellErrors) {
            // Find the first row with error
            const firstErrorRow = excelData.find(r => 
                getRowValidationError(r) !== null || 
                isInputInvalid(r, 'days_present') ||
                isInputInvalid(r, 'days_absent') ||
                isInputInvalid(r, 'days_late') ||
                isInputInvalid(r, 'days_half_day') ||
                isInputInvalid(r, 'days_on_leave') ||
                isInputInvalid(r, 'weekly_holidays') ||
                isInputInvalid(r, 'special_holidays')
            );
            
            if (firstErrorRow) {
                // Scroll to the row
                const rowElement = document.getElementById(`row-${firstErrorRow.id}`);
                if (rowElement) {
                    rowElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    rowElement.classList.add('row-flash-highlight');
                    setTimeout(() => {
                        rowElement.classList.remove('row-flash-highlight');
                    }, 2000);
                    
                    // Focus on the first error input inside the row
                    setTimeout(() => {
                        const errorInput = rowElement.querySelector('.excel-input-error') || 
                                           rowElement.querySelector('.excel-input');
                        if (errorInput) {
                            errorInput.focus();
                            if (typeof errorInput.select === 'function') {
                                errorInput.select();
                            }
                        }
                    }, 300);
                }
            }

            if (hasValidationErrors) {
                showToast('Please fix validation errors before saving. Check the working days equation for highlighted fields.', 'danger');
            } else {
                showToast('Please fix cell validation errors (e.g. values cannot be negative or exceed total calendar days) before saving.', 'danger');
            }
            return;
        }

        const changedRows = excelData.filter(r => editedRecords.has(r.id));
        if (changedRows.length === 0) return;
        
        setSaving(true);
        try {
            await payrollRunApi.updateRecords(changedRows);
            showToast('Changes saved successfully.', 'success');
            setEditedRecords(new Set());
            await loadData();
        } catch (err) {
            showToast(err.message || 'Failed to save changes.', 'danger');
        } finally {
            setSaving(false);
        }
    };

    const handleExportExcel = () => {
        if (editedRecords.size > 0) {
            showToast('You have unsaved changes. Please save them before exporting.', 'warning');
            return;
        }

        const headers = [
            'Employee ID',
            'Employee Name',
            'Department',
            'Designation',
            'Location',
            'Joining Date',
            'Base Salary',
            'Total Days',
            'Days Worked',
            'Days Present',
            'Days Absent',
            'Days Late',
            'Days Half Day',
            'Days on Leave',
            'Weekly Holidays',
            'Special Holidays',
            ...dynamicKeys.allowances.map(k => `Allowance: ${k}`),
            ...dynamicKeys.overtime.map(k => `Overtime: ${k}`),
            ...dynamicKeys.bonuses.map(k => `Bonus: ${k}`),
            ...dynamicKeys.attendanceDeductions.map(k => `Att. Deduction: ${k}`),
            ...dynamicKeys.loanDeductions.map(k => `Loan: ${k}`),
            ...dynamicKeys.advanceDeductions.map(k => `Advance: ${k}`),
            ...dynamicKeys.taxDeductions.map(k => `Tax: ${k}`),
            ...dynamicKeys.outstandingDeductions.map(k => `Outstanding: ${k}`),
            'Gross Salary',
            'Total Deductions',
            'Net Salary',
            'Is Paid',
            'Payment Date',
            'Remarks'
        ];

        const rows = filteredRecords.map((r) => [
            r.employee_id_display || r.employee || '—',
            r.employee_name || '—',
            r.employee_department || '—',
            r.employee_designation || '—',
            r.employee_working_location || '—',
            r.employee_joining_date || '—',
            parseFloat(r.base_salary) || 0,
            r.total_days_in_the_month ?? 0,
            r.days_worked ?? 0,
            r.days_present ?? 0,
            r.days_absent ?? 0,
            r.days_late ?? 0,
            r.days_half_day ?? 0,
            r.days_on_leave ?? 0,
            r.weekly_holidays ?? 0,
            r.special_holidays ?? 0,
            ...dynamicKeys.allowances.map(k => parseFloat(r.allowances?.[k]) || 0),
            ...dynamicKeys.overtime.map(k => parseFloat(r.overtime?.[k]) || 0),
            ...dynamicKeys.bonuses.map(k => parseFloat(r.bonuses?.[k]) || 0),
            ...dynamicKeys.attendanceDeductions.map(k => parseFloat(r.attendance_deductions?.[k]) || 0),
            ...dynamicKeys.loanDeductions.map(k => parseFloat(r.loan_deductions?.[k]) || 0),
            ...dynamicKeys.advanceDeductions.map(k => parseFloat(r.advance_deductions?.[k]) || 0),
            ...dynamicKeys.taxDeductions.map(k => parseFloat(r.tax_deductions?.[k]) || 0),
            ...dynamicKeys.outstandingDeductions.map(k => parseFloat(r.outstanding_deductions_for_current_month?.[k]) || 0),
            parseFloat(r.gross_salary) || 0,
            parseFloat(r.total_deductions) || 0,
            parseFloat(r.net_salary) || 0,
            r.is_paid ? 'Yes' : 'No',
            r.payment_date || '—',
            r.remarks || '—'
        ]);

        const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Payroll Sheet');
        XLSX.writeFile(workbook, `payroll_sheet_${runDetails?.run_name?.replace(/\s+/g, '_') || requestId}.xlsx`);
    };

    const fallbackUrl = `/payroll/payroll-run-management-updated/${requestId}?company_id=${companyId}`;

    if (permissionsLoading || pageLoading) {
        return <LoadingComponent />;
    }

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <>
                <PageTitle title="Payroll Spreadsheet View" />

                {isCalculating && (
                    <div className="alert alert-warning d-flex align-items-center gap-2.5 mb-3 py-2 px-3 border border-warning border-opacity-25 rounded shadow-sm animate__animated animate__pulse animate__infinite" role="alert">
                        <Spinner animation="border" size="sm" variant="warning" className="flex-shrink-0" />
                        <div className="fs-13 text-warning-emphasis">
                            <strong>Calculation in Progress:</strong> The payroll is currently being calculated. Spreadsheet inputs are disabled and data is cleared.
                        </div>
                    </div>
                )}

                {/* Scoped Excel Style Grid styling */}
                <style>{`
                    @keyframes rowFlash {
                        0% { background-color: rgba(220, 53, 69, 0.2) !important; }
                        50% { background-color: rgba(220, 53, 69, 0.35) !important; }
                        100% { background-color: transparent; }
                    }
                    .row-flash-highlight td {
                        animation: rowFlash 1.5s ease-in-out;
                    }
                    .excel-container {
                        overflow: auto;
                        min-height: 300px;
                        max-height: 60vh;
                        border: 1px solid #dee2e6;
                        border-radius: 6px;
                        background: #fdfdfd;
                    }
                    .excel-table {
                        font-size: 12px;
                        border-collapse: separate;
                        border-spacing: 0;
                        width: 100%;
                        background-color: #fff;
                    }
                    .excel-table th {
                        position: sticky;
                        top: 0;
                        color: #495057;
                        font-weight: 600;
                        text-align: center;
                        border-bottom: 2px solid #dee2e6;
                        border-right: 1px solid #dee2e6;
                        padding: 10px 12px;
                        white-space: nowrap;
                        z-index: 10;
                    }
                    /* Colorful headers */
                    .excel-table th.hdr-info {
                        background-color: #f8f9fa !important;
                        color: #495057;
                        border-bottom: 2px solid #adb5bd !important;
                    }
                    .excel-table th.hdr-attendance {
                        background-color: #e8f0fe !important;
                        color: #1a73e8 !important;
                        border-bottom: 2px solid #1a73e8 !important;
                    }
                    .excel-table th.hdr-allowance {
                        background-color: #e6f4ea !important;
                        color: #137333 !important;
                        border-bottom: 2px solid #137333 !important;
                    }
                    .excel-table th.hdr-deduction {
                        background-color: #fce8e6 !important;
                        color: #c5221f !important;
                        border-bottom: 2px solid #c5221f !important;
                    }
                    .excel-table th.hdr-summary {
                        background-color: #fef7e0 !important;
                        color: #b06000 !important;
                        border-bottom: 2px solid #b06000 !important;
                    }

                    .excel-table td {
                        border-bottom: 1px solid #e2e8f0;
                        border-right: 1px solid #e2e8f0;
                        padding: 0 !important; /* Stretch input cells completely */
                        white-space: nowrap;
                        vertical-align: middle;
                        color: #212529;
                        height: 34px;
                    }
                    /* Static non-editable cell styling with gray shading */
                    .excel-table td.static-cell {
                        padding: 6px 10px !important;
                        background-color: #f8f9fa !important;
                        color: #55585d;
                    }
                    .excel-table tr:hover td {
                        background-color: #f8f9fa !important;
                    }
                    /* Sticky first columns */
                    .sticky-th-1, .sticky-td-1 {
                        position: sticky;
                        left: 0;
                        width: 120px !important;
                        min-width: 120px !important;
                        max-width: 120px !important;
                        background-color: #f8f9fa !important;
                        z-index: 5;
                    }
                    .sticky-th-2, .sticky-td-2 {
                        position: sticky;
                        left: 120px !important;
                        background-color: #f8f9fa !important;
                        z-index: 5;
                        border-right: 2px solid #dee2e6;
                        box-shadow: 2px 0 5px rgba(0,0,0,0.05);
                    }
                    /* Stacking order of headers to prevent Row 2 cells from overlapping Row 1 sticky columns */
                    .excel-table thead tr:nth-child(1) th {
                        z-index: 12;
                    }
                    .excel-table thead tr:nth-child(2) th {
                        z-index: 10;
                    }
                    .excel-table thead tr:nth-child(1) th.sticky-th-1,
                    .excel-table thead tr:nth-child(1) th.sticky-th-2 {
                        z-index: 15;
                        background-color: #f1f3f5 !important;
                    }
                    .excel-table tr:hover td.sticky-td-1,
                    .excel-table tr:hover td.sticky-td-2 {
                        background-color: #f1f3f5 !important;
                    }

                    .excel-num-cell {
                        text-align: right;
                        font-family: monospace;
                    }
                    .excel-num-cell-calc {
                        text-align: right;
                        font-family: monospace;
                    }
                    .excel-center-cell {
                        text-align: center;
                    }
                    
                    /* White, bordered inputs for maximum clarity on writability */
                    .excel-input {
                        border: 1px solid #e2e8f0; 
                        background-color: #ffffff; /* Pop out as writable text fields */
                        width: 100%;
                        height: 34px; 
                        font-family: inherit;
                        font-size: 12px;
                        outline: none;
                        padding: 6px 10px;
                        margin: 0;
                        border-radius: 0; 
                        transition: border-color 0.15s, background-color 0.15s;
                    }
                    .excel-input-num {
                        text-align: right;
                        font-family: monospace;
                    }
                    .excel-input-center {
                        text-align: center;
                    }
                    .excel-input:hover:not(:disabled) {
                        border-color: #cbd5e1;
                        background-color: #f8fafc;
                    }
                    .excel-input:focus:not(:disabled) {
                        background-color: #ffffff !important;
                        border-color: #1a73e8;
                        box-shadow: inset 0 0 0 1px #1a73e8, 0 0 0 2px rgba(26, 115, 232, 0.15) !important;
                        position: relative;
                        z-index: 2;
                    }
                    .excel-input-edited {
                        background-color: #fff8e1 !important;
                        border-color: #ffe082 !important;
                    }
                    .excel-input-error {
                        background-color: #fce8e6 !important;
                        border: 1px solid #dc3545 !important;
                        color: #c5221f !important;
                        border-radius: 0 !important;
                    }
                `}</style>

                <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
                    <div className="d-flex align-items-center gap-3">
                        <BackButton fallbackUrl={fallbackUrl} onClick={handleBackClick} />
                        <div>
                            <h5 className="mb-1 text-dark fw-bold">Payroll Record Sheet</h5>
                            <small className="text-muted">
                                {runDetails?.run_name} | {runDetails?.company_name} | {records.length} Employees
                            </small>
                        </div>
                    </div>
                    
                    <div className="d-flex align-items-center gap-2">
                        <Form.Control
                            type="text"
                            size="sm"
                            placeholder="Search employee, ID..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            style={{ width: '260px' }}
                            disabled={isCalculating}
                        />
                        {editedRecords.size > 0 && !isReadOnly && (
                            <AppButton
                                variant="primary"
                                size="sm"
                                onClick={handleSaveChanges}
                                icon="solar:diskette-broken"
                                loading={saving}
                            >
                                Save Changes ({editedRecords.size})
                            </AppButton>
                        )}
                        {can.export !== false && (
                            <AppButton
                                variant="success"
                                size="sm"
                                onClick={handleExportExcel}
                                icon="solar:file-check-broken"
                                disabled={isCalculating}
                            >
                                Export to Excel
                            </AppButton>
                        )}
                    </div>
                </div>

                <Card className="border shadow-sm animate__animated animate__fadeIn">
                    <CardBody className="p-0">
                        <div className="excel-container">
                            <table className="excel-table table-hover">
                                <thead>
                                    {/* Row 1: Merged Category Headers */}
                                    <tr>
                                        {categoryHeaders.map((grp, idx) => {
                                            const isSticky = grp.rowSpan === 2;
                                            const stickyClass = isSticky 
                                                ? (idx === 0 ? 'sticky-th-1' : 'sticky-th-2') 
                                                : '';
                                            return (
                                                <th 
                                                    key={`cat-${idx}`}
                                                    colSpan={grp.colSpan}
                                                    rowSpan={grp.rowSpan}
                                                    className={`hdr-${grp.category} ${stickyClass} text-center fw-bold`}
                                                    style={{ 
                                                        borderBottom: grp.rowSpan === 2 ? '2px solid #dee2e6' : '1px solid rgba(0,0,0,0.1)',
                                                        borderRight: '1px solid #dee2e6',
                                                        fontSize: '11px',
                                                        textTransform: 'uppercase',
                                                        letterSpacing: '0.05em',
                                                        padding: grp.rowSpan === 2 ? '10px 12px' : '6px 4px',
                                                        verticalAlign: 'middle'
                                                    }}
                                                >
                                                    {grp.label}
                                                </th>
                                            );
                                        })}
                                    </tr>
                                    {/* Row 2: Sub-column Header Names */}
                                    <tr>
                                        {columns.slice(2).map(col => (
                                            <th 
                                                key={col.key} 
                                                className={`hdr-${col.category}`}
                                                style={col.minWidth ? { minWidth: col.minWidth } : undefined}
                                            >
                                                {col.header}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {(!isCalculating && filteredRecords.length > 0) ? (
                                        filteredRecords.map((r) => {
                                            const isEdited = editedRecords.has(r.id);
                                            const rowError = getRowValidationError(r);
                                            const hasRowWarning = rowError !== null;

                                            return (
                                                <tr key={r.id} id={`row-${r.id}`} title={rowError || ''}>
                                                    {columns.map((col, colIdx) => {
                                                        const stickyTdClass = colIdx === 0 
                                                            ? 'sticky-td-1' 
                                                            : (colIdx === 1 ? 'sticky-td-2' : '');
                                                        
                                                        if (col.isStatic) {
                                                            return (
                                                                <td 
                                                                    key={col.key}
                                                                    className={`${col.alignClass || ''} ${stickyTdClass}`}
                                                                    style={col.minWidth ? { minWidth: col.minWidth } : undefined}
                                                                >
                                                                    {col.renderCell 
                                                                        ? col.renderCell(r, { hasRowWarning, rowError }) 
                                                                        : col.valueGetter(r)
                                                                    }
                                                                </td>
                                                            );
                                                        }

                                                        // Editable cell bounds validation
                                                        const totalDays = parseFloat(r.total_days_in_the_month) || 0;
                                                        const isInvalid = isInputInvalid(r, col.field);
                                                        const isFieldInvalid = col.isDayField && isInvalid;
                                                        
                                                        const isNested = !!col.subkey;
                                                        const value = isNested ? r[col.field]?.[col.subkey] : r[col.field];
                                                        const formattedVal = col.inputType === 'number'
                                                            ? (col.isDayField
                                                                ? (value === undefined || value === null || value === '' ? '' : parseFloat(value))
                                                                : formatInputValue(value))
                                                            : (value || '');
                                                        
                                                        const inputClass = `excel-input ${col.inputClass || ''} ${isEdited ? 'excel-input-edited' : ''} ${isFieldInvalid ? 'excel-input-error' : ''}`;
                                                        
                                                        const cellTitle = col.isDayField 
                                                            ? (isInvalid 
                                                                ? `Invalid: Input cannot exceed total days (${totalDays})`
                                                                : getDaysStatusTooltip(r))
                                                            : '';

                                                        return (
                                                            <td 
                                                                key={col.key}
                                                                className={`${col.inputClass?.includes('center') ? 'excel-center-cell' : 'excel-num-cell'} ${stickyTdClass}`}
                                                                style={col.minWidth ? { minWidth: col.minWidth } : undefined}
                                                                title={cellTitle}
                                                            >
                                                                <input
                                                                    type={col.inputType}
                                                                    className={inputClass}
                                                                    value={formattedVal}
                                                                    disabled={isReadOnly}
                                                                    onChange={(e) => handleCellChange(r.id, col.field, e.target.value, col.subkey)}
                                                                    title={cellTitle}
                                                                />
                                                            </td>
                                                        );
                                                    })}
                                                </tr>
                                            );
                                        })
                                    ) : (
                                        <tr style={{ height: '250px' }}>
                                            <td colSpan={columns.length} className="text-center align-middle py-5 text-muted fs-14 bg-light bg-opacity-10">
                                                {isCalculating ? (
                                                    <div className="d-flex flex-column align-items-center justify-content-center gap-2">
                                                        <Spinner animation="border" size="md" variant="warning" className="mb-2" />
                                                        <span className="fw-semibold text-warning-emphasis">Calculating Payroll...</span>
                                                        <span className="text-muted fs-12">The records are being updated and will load automatically.</span>
                                                    </div>
                                                ) : (
                                                    <div className="d-flex flex-column align-items-center justify-content-center gap-2">
                                                        <IconifyIcon icon="solar:document-text-broken" className="fs-32 text-muted mb-1" />
                                                        <span className="fw-semibold">No records found</span>
                                                        <span className="text-muted fs-12">There are no records matching your query.</span>
                                                    </div>
                                                )}
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </CardBody>
                </Card>

                {/* Summary panel matching your mockup layout exactly */}
                <div className="mt-4 p-3 bg-white border rounded shadow-sm d-flex flex-wrap align-items-center justify-content-between gap-3 animate__animated animate__fadeInUp">
                    <div className="d-flex align-items-stretch gap-3 flex-wrap">
                        {/* Metric 1 */}
                        <div className="p-2 px-3 rounded border bg-light bg-opacity-10 d-flex align-items-center gap-3" style={{ minWidth: '180px', borderLeft: '3px solid #7b1fa2' }}>
                            <div className="d-flex align-items-center justify-content-center rounded-circle" style={{ width: '36px', height: '36px', backgroundColor: 'rgba(123, 31, 162, 0.08)', color: '#7b1fa2' }}>
                                <IconifyIcon icon="solar:wallet-broken" width="20" height="20" />
                            </div>
                            <div>
                                <div className="text-muted fs-11 fw-medium mb-0">Total Gross Salary</div>
                                <div className="fs-14 fw-bold font-monospace mt-1" style={{ color: '#7b1fa2' }}>
                                    {formatCurrency(summaryTotals.totalBaseSalary)}
                                </div>
                            </div>
                        </div>

                        {/* Metric 2 */}
                        <div className="p-2 px-3 rounded border bg-light bg-opacity-10 d-flex align-items-center gap-3" style={{ minWidth: '180px', borderLeft: '3px solid #3f51b5' }}>
                            <div className="d-flex align-items-center justify-content-center rounded-circle" style={{ width: '36px', height: '36px', backgroundColor: 'rgba(63, 81, 181, 0.08)', color: '#3f51b5' }}>
                                <IconifyIcon icon="solar:card-2-broken" width="20" height="20" />
                            </div>
                            <div>
                                <div className="text-muted fs-11 fw-medium mb-0">Total Gross Pay</div>
                                <div className="fs-14 fw-bold font-monospace mt-1" style={{ color: '#3f51b5' }}>
                                    {formatCurrency(summaryTotals.totalGrossPay)}
                                </div>
                            </div>
                        </div>

                        {/* Metric 3 */}
                        <div className="p-2 px-3 rounded border bg-light bg-opacity-10 d-flex align-items-center gap-3" style={{ minWidth: '180px', borderLeft: '3px solid #00bcd4' }}>
                            <div className="d-flex align-items-center justify-content-center rounded-circle" style={{ width: '36px', height: '36px', backgroundColor: 'rgba(0, 188, 212, 0.08)', color: '#00bcd4' }}>
                                <IconifyIcon icon="solar:round-transfer-horizontal-broken" width="20" height="20" />
                            </div>
                            <div>
                                <div className="text-muted fs-11 fw-medium mb-0">Total Income</div>
                                <div className="fs-14 fw-bold font-monospace mt-1" style={{ color: '#00bcd4' }}>
                                    {formatCurrency(summaryTotals.totalIncome)}
                                </div>
                            </div>
                        </div>

                        {/* Metric 4 */}
                        <div className="p-2 px-3 rounded border bg-light bg-opacity-10 d-flex align-items-center gap-3" style={{ minWidth: '180px', borderLeft: '3px solid #e91e63' }}>
                            <div className="d-flex align-items-center justify-content-center rounded-circle" style={{ width: '36px', height: '36px', backgroundColor: 'rgba(233, 30, 99, 0.08)', color: '#e91e63' }}>
                                <IconifyIcon icon="solar:minus-square-broken" width="20" height="20" />
                            </div>
                            <div>
                                <div className="text-muted fs-11 fw-medium mb-0">Total Deduction</div>
                                <div className="fs-14 fw-bold font-monospace mt-1" style={{ color: '#e91e63' }}>
                                    {formatCurrency(summaryTotals.totalDeductions)}
                                </div>
                            </div>
                        </div>

                        {/* Metric 5 */}
                        <div className="p-2 px-3 rounded border bg-light bg-opacity-10 d-flex align-items-center gap-3" style={{ minWidth: '180px', borderLeft: '3px solid #4caf50' }}>
                            <div className="d-flex align-items-center justify-content-center rounded-circle" style={{ width: '36px', height: '36px', backgroundColor: 'rgba(76, 175, 80, 0.08)', color: '#4caf50' }}>
                                <IconifyIcon icon="solar:dollar-minimalistic-broken" width="20" height="20" />
                            </div>
                            <div>
                                <div className="text-muted fs-11 fw-medium mb-0">Total Net Wages</div>
                                <div className="fs-14 fw-bold font-monospace mt-1" style={{ color: '#4caf50' }}>
                                    {formatCurrency(summaryTotals.totalNetWages)}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="mt-2 mt-md-0">
                        <AppButton
                            variant="soft-secondary"
                            size="sm"
                            className="d-flex align-items-center gap-1"
                            onClick={breakdownModal.show}
                            icon="solar:eye-broken"
                            disabled={isCalculating}
                        >
                            View Breakdown
                        </AppButton>
                    </div>
                </div>

                {/* Breakdown dialog portal */}
                <BreakdownModal
                    show={breakdownModal.open}
                    onHide={breakdownModal.hide}
                    records={isCalculating ? [] : filteredRecords}
                    dynamicKeys={dynamicKeys}
                />

                {/* Unsaved Changes Confirmation Modal */}
                <AppModal
                    show={discardModal.open}
                    onHide={discardModal.hide}
                    title="Unsaved Changes"
                    showFooter={true}
                    submitLabel="Discard & Leave"
                    submitVariant="danger"
                    onSubmit={() => {
                        discardModal.hide();
                        setEditedRecords(new Set()); // Clear to allow route navigation
                        router.push(fallbackUrl);
                    }}
                    cancelLabel="Keep Editing"
                    cancelVariant="outline-secondary"
                    centered={true}
                    size="md"
                >
                    <div className="text-center py-3">
                        <div className="d-flex align-items-center justify-content-center rounded-circle mx-auto mb-3" style={{ width: '56px', height: '56px', backgroundColor: 'rgba(220, 53, 69, 0.1)', color: '#dc3545' }}>
                            <IconifyIcon icon="solar:danger-triangle-broken" width="32" height="32" />
                        </div>
                        <h5 className="fw-bold text-dark mb-2">Discard Unsaved Changes?</h5>
                        <p className="text-muted fs-13 mb-0 px-2">
                            You have made modifications to the payroll record sheet. Leaving now will permanently discard all unsaved edits. Are you sure you want to proceed?
                        </p>
                    </div>
                </AppModal>
            </>
        </PageAccessGuard>
    );
};

export default PayrollRunRecordsPage;
