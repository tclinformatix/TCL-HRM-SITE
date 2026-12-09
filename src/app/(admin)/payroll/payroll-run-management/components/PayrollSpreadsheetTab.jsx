'use client';

import React, { useCallback, useEffect, useState, useMemo, useRef } from 'react';
import { Card, CardBody, Spinner, Dropdown, Form } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { FEATURE_KEYS, useFeaturePermissions } from '@/core';
import { payrollRecordBulkApi, payrollRunApi } from '../utils/payrollRunApi';
import { showToast } from '@/utils/toast';
import { toast } from 'react-hot-toast';
import AppButton from '@/components/ui/AppButton';
import { formatCurrency } from '@/utils/numberFormatter';
import BackButton from '@/components/ui/BackButton';
import AppModal from '@/components/ui/AppModal';
import { useModal } from '@/hooks/useModalView';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import TableSearch from '@/components/table/TableSearch';
import { fuzzyFilter } from '@/utils/fuzzySearch';
import PayrollSyncIssuesBanner from '@/components/payroll/PayrollSyncIssuesBanner';
import EmergencyRecordsBanner from '@/components/payroll/EmergencyRecordsBanner';
import { usePayrollSpreadsheetConfig } from '../hooks/usePayrollSpreadsheetConfig';
import { carriedToNextPeriod } from '../utils/deductionOrder';
import { buildDynamicKeys } from '../utils/recordDynamicKeys';
import { BreakdownModal } from '../modals/BreakdownModal';
import LineItemsModal from '../modals/LineItemsModal';
import OutstandingItemsModal from '../modals/OutstandingItemsModal';
import RichActionDropdown from '@/components/ui/RichActionDropdown';
import usePayrollDisbursementPermissions from '@/hooks/usePayrollDisbursementPermissions';
import { preselectKey } from '../../payroll-disbursement/utils/payrollDisbursementApi';
import AddEmployeesModal from '../modals/AddEmployeesModal';
import PayrollSummaryMetrics from './PayrollSummaryMetrics';
import PayrollSummaryBreakdown from './PayrollSummaryBreakdown';
import { buildSummaryBreakdown } from '../utils/summaryBreakdown';
import * as XLSX from 'xlsx';
import BulkUploadModal from '@/components/bulk/BulkUploadModal';
import BulkJobHistoryModal from '@/components/bulk/BulkJobHistoryModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import PayrollGroupFilter, { usePayrollGroups } from '@/components/payroll/groups/PayrollGroupFilter.jsx';
import { filterRecordsByGroups } from '@/components/payroll/groups/payrollGroupFilter';
import { MONEY_FIELDS, roundIfMoney, roundTaka } from '../utils/roundTaka';
import { EDITABLE_UNPAID, isEarnedBasis, recomputeEarnedPay, repricesUnpaid } from '../utils/earnedPay';
import { runDeductionWaterfall, isMessFooding } from '../utils/deductionWaterfall';

// Columns the user has hidden on the sheet, remembered per browser. The Employee Details
// columns stay put: the sticky-column classes are assigned by position (first three).
const HIDDEN_COLUMNS_STORAGE_KEY = 'payrollSpreadsheetHiddenColumns';
const LOCKED_COLUMN_CATEGORIES = ['frozen_info'];
// Columns the user has frozen (pinned), in the order they were frozen. They sit right after
// the Employee Details columns and stay put on horizontal scroll.
const FROZEN_COLUMNS_STORAGE_KEY = 'payrollSpreadsheetFrozenColumns';
// Combined width of the locked Employee Details columns (sticky-td-1..3: 50 + 100 + 220).
const LOCKED_COLUMNS_WIDTH = 370;
const DEFAULT_PINNED_WIDTH = 120;

// The client's sheet: Benefits, Monthly Salary, Attendance, Leave, Absent/Late Deduction,
// Gross Salary, then the deductions in the order the salary is spent - TDS, Mess Fooding,
// other deductions, Loan, Advance - each family's "Carried" (collected from earlier
// payrolls) beside its "Current", then Total and Net Payable. Mirrors the PDF and Excel
// exports (service_payroll/utils/utils_payroll/sheet_layout.py).
const CATEGORY_LABELS = {
    frozen_info: 'Employee Details',
    info: 'General Information',
    attendance: 'Attendance',
    leave: 'Leave',
    allowance: 'Benefits (৳)',
    attendance_deductions: 'Absent/Late Deduction (৳)',
    ded_attendance: 'Attendance Arrears (৳)',
    ded_tax: 'TDS (৳)',
    ded_mess: 'Mess Fooding (৳)',
    other_deductions: 'Other Deductions (৳)',
    ded_loan: 'Loan (৳)',
    ded_advance: 'Advance (৳)',
    ded_unclassified: 'Other Arrears (৳)',
    arrears_owed: 'Owed Coming In (৳)',
    // What this month is handing to the next one. It used to read
    // "Outstanding This Month", which said the opposite: the shortfall is
    // not owed in the month it arises, it is owed in the month after.
    outstanding_this_month: 'Carried to Next Period (৳)'
};

const num = (value) => {
    const parsed = parseFloat(value);
    return Number.isFinite(parsed) ? parsed : 0;
};

const sumValues = (obj) => Object.values(obj || {}).reduce((sum, v) => sum + num(v), 0);

/**
 * The row as the server should receive it. The sheet shows what the waterfall *paid*, but
 * the server reads a loan or advance figure that differs from the stored one as the
 * operator's instruction - so a part-paid figure echoed back would become next save's bill.
 * Send the stored dicts with only the cells the operator typed into on top, and the stored
 * carry-forward (the server derives its own).
 */
const toSavePayload = (r) => {
    const { _server: server, _overrides: overrides, ...row } = r;
    if (!server) return row;
    return {
        ...row,
        loan_deductions: { ...(server.loan_deductions || {}), ...(overrides?.loan_deductions || {}) },
        advance_deductions: { ...(server.advance_deductions || {}), ...(overrides?.advance_deductions || {}) },
        // Only typed amounts: one this page re-priced from a day count is the server's to price.
        unpaid_attendance: { ...(server.unpaid_attendance || {}), ...(overrides?.unpaid_attendance || {}) },
        outstanding_deductions_for_current_month: { ...(server.outstanding_deductions_for_current_month || {}) },
    };
};

/**
 * The records page's "Payroll Spreadsheet View" tab: the run's editable sheet.
 *
 * Stays mounted, hidden, while the Summary tab is open, so undo history and scroll survive
 * a tab switch; `isActive` turns its window-level keyboard handlers off meanwhile.
 * `flushRef.current` is set to a function that starts saving any pending edits and returns
 * the save, so the page can hand it to the Summary tab before that tab fetches.
 */
const PayrollSpreadsheetTab = ({ isActive = true, flushRef }) => {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const requestId = params?.id;
    const companyIdParam = searchParams.get('company_id') || '';

    const { loading: permissionsLoading, can } = useFeaturePermissions(
        FEATURE_KEYS.PAYROLL_RUN_MANAGEMENT,
        [
            'view',
            'update',
            'edit-monthly-salary',
            'export',
            'bulk-upload',
            'bulk-upload-excel',
            'bulk-upload-csv',
            'bulk-upload-json',
        ]
    );
    // Paying is gated as it is on the server — `mark-as-pay` on this feature or on
    // `payroll-disbursement` — not merely on the run being approved.
    const { can: disbursementCan } = usePayrollDisbursementPermissions();

    const breakdownModal = useModal();
    const addEmployeesModal = useModal();
    const discardModal = useModal();
    const deleteConfirmModal = useModal();
    const recalculateConfirmModal = useModal();

    // Recalculation Modal States
    const [recordToRecalculate, setRecordToRecalculate] = useState(null);
    const [recalculatingRecord, setRecalculatingRecord] = useState(false);

    // Deletion Modal States
    const [recordToDelete, setRecordToDelete] = useState(null);
    const [deletingRecord, setDeletingRecord] = useState(false);

    // Outstanding Items and Line Items Modals State
    const [showOutstandingModal, setShowOutstandingModal] = useState(false);
    const [selectedOutstandingItems, setSelectedOutstandingItems] = useState([]);
    const [selectedEmployeeForOutstanding, setSelectedEmployeeForOutstanding] = useState('');

    const [showLineItemsModal, setShowLineItemsModal] = useState(false);
    const [selectedRecordLineItems, setSelectedRecordLineItems] = useState(null);
    const [selectedEmployeeName, setSelectedEmployeeName] = useState('');

    // Disbursement State
    const [employeeDisbursementStatus, setEmployeeDisbursementStatus] = useState({});
    const [selectedEmployeesForDisbursement, setSelectedEmployeesForDisbursement] = useState([]);
    // Paying happens on the Payroll Disbursement page; this sheet hands it the selection.
    const isDisbursing = false;

    const [records, setRecords] = useState([]);
    const [excelData, setExcelData] = useState([]);
    const [editedRecords, setEditedRecords] = useState(new Set());
    const [runDetails, setRunDetails] = useState(null);
    // employee_id -> open payroll sync issues, filled by PayrollSyncIssuesBanner.
    const [syncIssues, setSyncIssues] = useState({});
    const [syncRefreshKey, setSyncRefreshKey] = useState(0);
    // The URL is the fast path; the run itself knows its company. A link without
    // `?company_id=` used to leave every ERP picker in the disbursement modal disabled and
    // empty — no bank account, no cheque book — so a cheque batch could not be paid.
    const companyId = companyIdParam || (runDetails?.company ? String(runDetails.company) : '');
    const payrollGroups = usePayrollGroups(companyId);
    const [showBulkModal, setShowBulkModal] = useState(false);
    const [showBulkHistory, setShowBulkHistory] = useState(false);
    // Scopes the bulk template and upload to this run: the template's columns are the
    // run's own allowances and deductions. Memoised so the modal does not refetch.
    const bulkParams = useMemo(() => ({ payroll_run_id: requestId }), [requestId]);
    // The bulk window checks one permission per format. The server accepts this
    // module's older umbrella `bulk-upload` for every format too, so it counts for all
    // three here - otherwise a role that could always bulk update is told it cannot.
    const bulkCan = useMemo(() => ({
        bulkUploadExcel: Boolean(can.bulkUpload || can.bulkUploadExcel),
        bulkUploadCsv: Boolean(can.bulkUpload || can.bulkUploadCsv),
        bulkUploadJson: Boolean(can.bulkUpload || can.bulkUploadJson),
    }), [can]);
    const canBulkUpload = bulkCan.bulkUploadExcel || bulkCan.bulkUploadCsv || bulkCan.bulkUploadJson;
    const [companySettings, setCompanySettings] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedLocation, setSelectedLocation] = useState('');
    // Payroll groups ("Operators", "Drivers"): narrows the sheet like the location filter does,
    // in the browser. Reports and the server exports never see it.
    const [selectedGroups, setSelectedGroups] = useState([]);
    const [hiddenColumns, setHiddenColumns] = useState([]);
    const [frozenColumns, setFrozenColumns] = useState([]);

    useEffect(() => {
        try {
            const saved = JSON.parse(localStorage.getItem(HIDDEN_COLUMNS_STORAGE_KEY) || '[]');
            if (Array.isArray(saved)) setHiddenColumns(saved);
        } catch {
            // Storage unavailable or corrupt — show every column.
        }
        try {
            const saved = JSON.parse(localStorage.getItem(FROZEN_COLUMNS_STORAGE_KEY) || '[]');
            if (Array.isArray(saved)) setFrozenColumns(saved.filter((k) => typeof k === 'string'));
        } catch {
            // Storage unavailable or corrupt — nothing frozen beyond the defaults.
        }
    }, []);

    const updateFrozenColumns = useCallback((next) => {
        setFrozenColumns(next);
        try {
            localStorage.setItem(FROZEN_COLUMNS_STORAGE_KEY, JSON.stringify(next));
        } catch {
            // Not persisted; the choice still applies for this visit.
        }
    }, []);

    const toggleFreeze = useCallback((key) => {
        updateFrozenColumns(
            frozenColumns.includes(key)
                ? frozenColumns.filter((k) => k !== key)
                : [...frozenColumns, key]
        );
    }, [frozenColumns, updateFrozenColumns]);

    const updateHiddenColumns = useCallback((next) => {
        setHiddenColumns(next);
        try {
            localStorage.setItem(HIDDEN_COLUMNS_STORAGE_KEY, JSON.stringify(next));
        } catch {
            // Not persisted; the choice still applies for this visit.
        }
    }, []);

    const toggleColumn = useCallback((key) => {
        updateHiddenColumns(
            hiddenColumns.includes(key)
                ? hiddenColumns.filter((k) => k !== key)
                : [...hiddenColumns, key]
        );
    }, [hiddenColumns, updateHiddenColumns]);
    const [history, setHistory] = useState([]);
    const [historyIndex, setHistoryIndex] = useState(-1);
    const [showChangesPanel, setShowChangesPanel] = useState(false);
    const activeCellRef = useRef(null);
    const [selectedCell, setSelectedCell] = useState(null);
    const [editingCell, setEditingCell] = useState(null);
    const [dragStartCell, setDragStartCell] = useState(null);
    const [dragHoveredCell, setDragHoveredCell] = useState(null);

    const excelDataRef = useRef(excelData);
    const editedRecordsRef = useRef(editedRecords);
    const filteredRecordsRef = useRef([]);
    const historyRef = useRef(history);
    const historyIndexRef = useRef(historyIndex);
    const recordsRef = useRef(records);
    const companySettingsRef = useRef(companySettings);
    const dragStartCellRef = useRef(null);
    const dragHoveredCellRef = useRef(null);

    useEffect(() => {
        excelDataRef.current = excelData;
        editedRecordsRef.current = editedRecords;
        filteredRecordsRef.current = filteredRecords;
        historyRef.current = history;
        historyIndexRef.current = historyIndex;
        recordsRef.current = records;
        companySettingsRef.current = companySettings;
    });

    // The close-on-scroll/close-on-click-outside effect and `handleLocationToggle` that
    // used to live here are gone. They drove a hand-rolled `.custom-excel-filter-dropdown`
    // that was replaced by a plain <Form.Select>; the state they set —
    // `locationDropdownOpen`, `locationSearchQuery` — was deleted with it, so both were
    // calling setters that no longer existed. The listeners were attached on every mount of
    // this page, in capture phase, on document scroll.

    // The mark-paid endpoint is POST-only. Initial status is loaded from individual record's is_paid flag.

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

    const handleRecalculateRecordClick = (record) => {
        setRecordToRecalculate(record);
        recalculateConfirmModal.show();
    };

    const handleConfirmRecalculate = async () => {
        if (!recordToRecalculate) return;
        setRecalculatingRecord(true);
        try {
            await payrollRunApi.recalculateRecord(recordToRecalculate.id);
            setSyncRefreshKey((k) => k + 1);
            showToast('Payroll record recalculated successfully.', 'success');
            recalculateConfirmModal.hide();
            setRecordToRecalculate(null);
            await loadData(false);
        } catch (err) {
            showToast(err.message || 'Failed to recalculate payroll record.', 'danger');
        } finally {
            setRecalculatingRecord(false);
        }
    };

    const handleDeleteRecordClick = (record) => {
        setRecordToDelete(record);
        deleteConfirmModal.show();
    };

    const handleConfirmDelete = async () => {
        if (!recordToDelete) return;
        setDeletingRecord(true);
        try {
            await payrollRunApi.deleteRecord(recordToDelete.id);
            showToast('Payroll record deleted successfully.', 'success');

            // Remove deleted record from local baseline records state
            setRecords(prev => prev.filter(r => r.id !== recordToDelete.id));

            // Remove deleted record from local spreadsheet view state
            setExcelData(prev => prev.filter(r => r.id !== recordToDelete.id));

            // Update edit history stack
            setHistory(prev => prev.map(h => ({
                data: h.data.filter(r => r.id !== recordToDelete.id),
                edited: new Set(Array.from(h.edited).filter(id => id !== recordToDelete.id))
            })));

            deleteConfirmModal.hide();
            setRecordToDelete(null);
        } catch (err) {
            showToast(err.message || 'Failed to delete payroll record.', 'danger');
        } finally {
            setDeletingRecord(false);
        }
    };

    const parseProgressiveTaxBreakdown = (description) => {
        try {
            const jsonMatch = description.match(/\[.*\]/);
            if (!jsonMatch) return null;
            const cleanedJson = jsonMatch[0]
                .replace(/Decimal\('([^']+)'\)/g, '$1')
                .replace(/'/g, '"');
            return JSON.parse(cleanedJson);
        } catch (error) {
            return null;
        }
    };

    const handleShowOutstandingItems = (record) => {
        setSelectedOutstandingItems(record.outstanding_items || []);
        setSelectedEmployeeForOutstanding(record.employee_name);
        setShowOutstandingModal(true);
    };

    const handleShowLineItems = (record) => {
        setSelectedRecordLineItems(record.line_items || []);
        setSelectedEmployeeName(record.employee_name);
        setShowLineItemsModal(true);
    };

    const handleDisbursementCheckbox = (employeeId) => {
        const record = excelData.find(r => (r.employee_id_display || r.employee)?.toString() === employeeId?.toString());
        if (record?.is_paid === true || employeeDisbursementStatus[employeeId] === true) {
            return;
        }
        setSelectedEmployeesForDisbursement(prev => {
            const isSelected = prev.some(id => id?.toString() === employeeId.toString());
            if (isSelected) {
                return prev.filter(id => id?.toString() !== employeeId.toString());
            } else {
                return [...prev, employeeId];
            }
        });
    };

    // Selects across what is currently *visible*, not the whole run — so filtering by
    // location and pressing this is how a whole location gets disbursed in one batch.
    // mark_as_paid already accepts a subset of employee_ids and posts one ERP voucher for
    // exactly that batch, so no backend change is needed to pay a location at a time.
    const handleSelectAllUnpaidForDisbursement = () => {
        const unpaidEmployees = filteredRecords
            .filter(r => {
                const empId = r.employee_id_display || r.employee;
                return empId && r.is_paid !== true && employeeDisbursementStatus[empId] !== true;
            })
            .map(r => r.employee_id_display || r.employee);
        setSelectedEmployeesForDisbursement(unpaidEmployees);
        const scope = selectedLocation ? ` in ${selectedLocation}` : '';
        showToast(
            `Selected ${unpaidEmployees.length} unpaid employee(s)${scope} for disbursement`,
            'success'
        );
    };

    const handleDeselectAllForDisbursement = () => {
        setSelectedEmployeesForDisbursement([]);
    };

    /**
     * Whether an employee still needs paying — the record's own flag, plus the optimistic
     * one this page keeps after a successful disbursement so a second press cannot re-pay
     * somebody before the reload lands.
     */
    const isUnpaid = useCallback((employeeId) => {
        const record = excelData.find(
            r => (r.employee_id_display || r.employee)?.toString() === employeeId?.toString());
        return record?.is_paid !== true && employeeDisbursementStatus[employeeId] !== true;
    }, [excelData, employeeDisbursementStatus]);

    /**
     * Hand the ticked employees to the Payroll Disbursement page and open it on this run.
     *
     * Paying used to happen in a modal here. It moved to its own page — which can pay part
     * of a salary and respects holds — so the sheet now passes its selection across rather
     * than duplicating that window. The page picks it up once and forgets it.
     */
    const openDisbursement = (withSelection) => {
        if (withSelection) {
            const unpaid = selectedEmployeesForDisbursement.filter(isUnpaid);
            if (unpaid.length === 0) {
                showToast('All selected employees are already paid', 'warning');
                return;
            }
            try {
                sessionStorage.setItem(preselectKey(requestId), JSON.stringify(unpaid));
            } catch {
                // Private mode or storage full: the page still opens, just without the ticks.
            }
        }
        router.push(`/payroll/payroll-disbursement/${requestId}?company_id=${companyId}`);
    };

    const recalculateRecord = (updated, settings, triggerField = null, triggerSubkey = null) => {
        const base = parseFloat(updated.base_salary) || 0;
        const absentDays = parseFloat(updated.days_absent) || 0;
        const daysLate = parseFloat(updated.days_late) || 0;
        const daysPresent = parseFloat(updated.days_present) || 0;
        const daysHalfDay = parseFloat(updated.days_half_day) || 0;
        const daysOnLeave = parseFloat(updated.days_on_leave) || 0;

        // `total_working_days` is a calendar fact — the period's working days, derived from
        // the holiday calendar and the employment window — and the backend recomputes it on
        // every save precisely because an operator cannot maintain it by hand. It used to be
        // overwritten here with present+half+late, which is not that number and was never
        // the number the sheet validates against.
        //
        // What does move with an edit is the unrecorded count: recording a day by hand is
        // recording a day the attendance sync missed. Mirror the backend's derivation so the
        // row keeps reconciling while it is being typed into, rather than flashing a
        // mismatch until the save round-trips.
        updated.days_unrecorded = Math.max(
            0,
            (parseFloat(updated.total_working_days) || 0)
            - daysPresent - daysHalfDay - daysLate - absentDays - daysOnLeave,
        );

        // The editable unpaid cells edit `unpaid_attendance`; what was typed is remembered
        // for the save. A full-salary row keeps the amount in `attendance_deductions`, so a
        // typed value is carried over to it.
        if (triggerField === 'unpaid_attendance' && EDITABLE_UNPAID.has(triggerSubkey)) {
            const typed = num(updated.unpaid_attendance?.[triggerSubkey]);
            updated._overrides = {
                ...(updated._overrides || {}),
                unpaid_attendance: {
                    ...(updated._overrides?.unpaid_attendance || {}),
                    [triggerSubkey]: typed,
                },
            };
            if (!isEarnedBasis(updated)) {
                updated.attendance_deductions = {
                    ...(updated.attendance_deductions || {}),
                    [triggerSubkey]: typed,
                };
            }
        } else if (repricesUnpaid(triggerField) && updated._overrides?.unpaid_attendance) {
            // Re-priced from the days, except the not-employed days, which nothing on the
            // sheet re-prices.
            const { 'Unpaid Days (Not Employed)': notEmployed } = updated._overrides.unpaid_attendance;
            updated._overrides = {
                ...updated._overrides,
                unpaid_attendance: notEmployed === undefined ? {} : { 'Unpaid Days (Not Employed)': notEmployed },
            };
        }

        let absentDeduction = parseFloat(updated.attendance_deductions?.['Absent Deduction']) ?? 0;
        if (isNaN(absentDeduction)) absentDeduction = 0;

        let lateDeduction = parseFloat(updated.attendance_deductions?.['Late Deduction']) ?? 0;
        if (isNaN(lateDeduction)) lateDeduction = 0;

        const hasAbsentDeduction = updated.attendance_deductions?.['Absent Deduction'] !== undefined && updated.attendance_deductions?.['Absent Deduction'] !== null;
        const hasLateDeduction = updated.attendance_deductions?.['Late Deduction'] !== undefined && updated.attendance_deductions?.['Late Deduction'] !== null;

        const shouldCalcAbsent = !hasAbsentDeduction || triggerField === 'base_salary' || triggerField === 'days_absent';
        const shouldCalcLate = !hasLateDeduction || triggerField === 'base_salary' || triggerField === 'days_late';

        if (shouldCalcAbsent) {
            if (settings) {
                const isFixed30 = settings.use_fixed_30_days ?? false;
                const totalWorkingDaysInCurrentMonth = isFixed30 ? 30 : (parseFloat(updated.total_days_in_the_month) || 30);

                const salaryPerDayThisMonth = totalWorkingDaysInCurrentMonth > 0
                    ? Math.round(base / totalWorkingDaysInCurrentMonth)
                    : 0;

                absentDeduction = absentDays > 0 ? Math.round(salaryPerDayThisMonth * absentDays) : 0;
            } else {
                absentDeduction = 0;
            }
        }

        if (shouldCalcLate) {
            if (settings) {
                const isFixed30 = settings.use_fixed_30_days ?? false;
                const totalWorkingDaysInCurrentMonth = isFixed30 ? 30 : (parseFloat(updated.total_days_in_the_month) || 30);

                const salaryPerDayThisMonth = totalWorkingDaysInCurrentMonth > 0
                    ? Math.round(base / totalWorkingDaysInCurrentMonth)
                    : 0;

                if (daysLate > 0 && settings.allow_late_penalty) {
                    const lateDaysThreshold = parseFloat(settings.late_days_threshold) || 1;
                    const lateDaysAmount = parseFloat(settings.late_days_amount) || 1;
                    const latePenaltyPercentage = parseFloat(settings.late_penalty_percentage) || 100;

                    const penaltyDays = Math.floor(daysLate / lateDaysThreshold);

                    if (penaltyDays > 0) {
                        const penaltyPerDay = salaryPerDayThisMonth * lateDaysAmount * (latePenaltyPercentage / 100);
                        lateDeduction = Math.round(penaltyPerDay * penaltyDays);
                    } else {
                        lateDeduction = 0;
                    }
                } else {
                    lateDeduction = 0;
                }
            } else {
                lateDeduction = 0;
            }
        }

        // Only these two are modelled here, and the rest of the dict has to survive.
        //
        // This used to *replace* the dict with exactly these two keys, which silently
        // dropped every other attendance deduction the server had computed — 'Half Day
        // Deduction', 'Unpaid Leave Deduction', 'Unpaid Days (Not Employed)',
        // 'Unrecorded Deduction' — the moment an operator touched any cell on the row. The
        // optimistic net then disagreed with the server's by exactly the amount erased,
        // and the row showed the wrong figure until the save round-tripped.
        //
        // Those descriptions are priced by configurable AttendancePayrollRule rows, so
        // reimplementing them here would be a second source of truth for the same policy.
        // Carrying the server's values through unchanged is the honest thing to do: absent
        // and late are the only two counts editable on this sheet, so they are the only two
        // an edit can move.
        // Earned pay (salary_basis EARNED): Gross Pay is the daily rate x paid days, so
        // absence is never deducted - it is unpaid salary, shown in `unpaid_attendance` -
        // and only the late penalty stays in `attendance_deductions`. Priced exactly as
        // the server does (`attendance_rules.earned_pay`), at a rate that follows an edited
        // base salary, so the row reads the same before and after the save.
        const earnedBasis = isEarnedBasis(updated);
        let earnedBase = base;
        if (earnedBasis) {
            if (settings) {
                const divisor = (settings.use_fixed_30_days ?? false)
                    ? 30 : (parseFloat(updated.total_days_in_the_month) || 30);
                updated.per_day_rate = divisor > 0 ? roundTaka(base / divisor) : 0;
            }
            const priced = recomputeEarnedPay(updated, triggerField);
            earnedBase = priced.earnedBase;
            updated.earned_base_salary = earnedBase;
            updated.unpaid_attendance = priced.unpaid;
            // Unpaid days are never penalties: drop any that a fill-down or paste wrote
            // into the deductions, so they cannot reach Total Income before the save.
            const penalties = { ...(updated.attendance_deductions || {}) };
            delete penalties['Absent Deduction'];
            Object.keys(priced.unpaid).forEach((key) => { delete penalties[key]; });
            updated.attendance_deductions = { ...penalties, 'Late Deduction': lateDeduction };
        } else {
            updated.attendance_deductions = {
                ...(updated.attendance_deductions || {}),
                'Absent Deduction': absentDeduction,
                'Late Deduction': lateDeduction
            };
            // Shown (and edited) in the same cells as on earned rows.
            updated.unpaid_attendance = { ...(updated.unpaid_attendance || {}) };
            EDITABLE_UNPAID.forEach((key) => {
                if (updated.attendance_deductions[key] !== undefined) {
                    updated.unpaid_attendance[key] = updated.attendance_deductions[key];
                }
            });
        }

        const totalAllowances = Object.values(updated.allowances || {}).reduce((sum, v) => sum + (parseFloat(v) || 0), 0);
        const totalOvertime = Object.values(updated.overtime || {}).reduce((sum, v) => sum + (parseFloat(v) || 0), 0);
        const totalBonuses = Object.values(updated.bonuses || {}).reduce((sum, v) => sum + (parseFloat(v) || 0), 0);
        const totalRemainingTax = Object.values(updated.remaining_amount_after_company_tax_policy || {}).reduce((sum, v) => sum + (parseFloat(v) || 0), 0);

        const gross = earnedBase + totalAllowances + totalOvertime + totalBonuses + totalRemainingTax;
        updated.gross_salary = gross.toFixed(2);

        // Every attendance key, not just the two modelled above — the server's
        // `calculate_total_deductions` sums the whole dict, and summing a subset here is
        // what made the net on screen differ from the net that was saved.
        const attDeductions = Object.values(updated.attendance_deductions || {})
            .reduce((sum, v) => sum + (parseFloat(v) || 0), 0);

        // An edit replays the deduction waterfall the server will run on save, in the run's
        // deduction order, so a row whose salary runs out shows who goes short before the
        // round trip. The server's figures stay authoritative: the save replaces the row.
        if (triggerField) {
            // A loan or advance figure typed (or pasted, or filled down) by the operator is
            // an instruction the waterfall bills; it is remembered apart from the paid
            // figure the cell shows afterwards.
            if ((triggerField === 'loan_deductions' || triggerField === 'advance_deductions') && triggerSubkey) {
                updated._overrides = {
                    ...(updated._overrides || {}),
                    [triggerField]: {
                        ...((updated._overrides || {})[triggerField] || {}),
                        [triggerSubkey]: num(updated[triggerField]?.[triggerSubkey]),
                    },
                };
            }
            const overrides = updated._overrides || {};
            const original = (field) => updated[`original_${field}`] || {};
            const loanDue = { ...original('loan_deductions'), ...(overrides.loan_deductions || {}) };
            const advanceDue = (overrides.advance_deductions || {})['Advance Recovery']
                ?? original('advance_deductions')['Advance Recovery'] ?? 0;
            const regularOrder = updated.deduction_order?.regular_deductions || [];
            const regularDue = Object.entries(original('regular_deductions'))
                .sort(([a], [b]) => {
                    const pa = regularOrder.indexOf(a); const pb = regularOrder.indexOf(b);
                    return (pa < 0 ? 1e6 : pa) - (pb < 0 ? 1e6 : pb);
                });
            const arrears = {};
            Object.entries(updated.arrears_owed_by_family || {}).forEach(([family, keys]) => {
                arrears[family] = Object.entries(keys || {});
            });

            const result = runDeductionWaterfall({
                gross,
                version: updated.deduction_policy_version || 2,
                attendance: Object.entries(updated.attendance_deductions || {}),
                tax: num(original('tax_deductions')['Monthly Tax']),
                regular: regularDue,
                loan: Object.entries(loanDue),
                advance: num(advanceDue),
                arrears,
            });

            const withZeros = (keys, paid) => {
                const out = {};
                keys.forEach((key) => { out[key] = 0; });
                return { ...out, ...paid };
            };
            updated.attendance_deductions = withZeros(
                Object.keys(updated.attendance_deductions || {}), result.paid.attendance);
            updated.regular_deductions = withZeros(Object.keys(original('regular_deductions')), result.paid.regular);
            if (Object.prototype.hasOwnProperty.call(updated.tax_deductions || {}, 'Monthly Tax')
                || Object.keys(original('tax_deductions')).length > 0) {
                updated.tax_deductions = { 'Monthly Tax': result.paid.tax['Monthly Tax'] || 0 };
            }
            updated.loan_deductions = withZeros(Object.keys(loanDue), result.paid.loan);
            updated.advance_deductions = withZeros(
                Object.keys(updated.advance_deductions || {}), result.paid.advance);
            const collected = {};
            Object.values(result.collected).forEach((keys) => Object.assign(collected, keys));
            updated.outstanding_deductions = collected;
            updated.carried_by_family = result.collected;
            updated.outstanding_deductions_for_current_month = result.carriedOut;

            const attendancePaid = sumValues(result.paid.attendance);
            updated.total_deductions = result.totalDeductions.toFixed(2);
            updated.net_salary = result.net.toFixed(2);
            updated.total_income = Math.max(0, gross - attendancePaid);
            updated.total = Math.max(0, result.totalDeductions - attendancePaid);
            return updated;
        }
        const loanDeductions = Object.values(updated.loan_deductions || {}).reduce((sum, v) => sum + (parseFloat(v) || 0), 0);
        const advDeductions = Object.values(updated.advance_deductions || {}).reduce((sum, v) => sum + (parseFloat(v) || 0), 0);
        const taxDeductions = Object.values(updated.tax_deductions || {}).reduce((sum, v) => sum + (parseFloat(v) || 0), 0);
        const regDeductions = Object.values(updated.regular_deductions || {}).reduce((sum, v) => sum + (parseFloat(v) || 0), 0);
        const actualOutDeductions = Object.values(updated.outstanding_deductions || {}).reduce((sum, v) => sum + (parseFloat(v) || 0), 0);

        const totalDeductions = attDeductions + loanDeductions + advDeductions + taxDeductions + regDeductions + actualOutDeductions;
        updated.total_deductions = Math.max(0, totalDeductions).toFixed(2);
        updated.net_salary = Math.max(0, gross - totalDeductions).toFixed(2);
        updated.total_income = Math.max(0, gross - attDeductions);

        // The Total column: deductions taken after Total Income, i.e. everything except
        // attendance, which Total Income has already netted off. Summed from the same five
        // dicts the server's `get_total` sums rather than derived as
        // `totalDeductions - attDeductions`, so the identity does not quietly depend on two
        // subtractions agreeing. Without this the column kept the server's stale `total`
        // through every optimistic edit.
        updated.total = Math.max(
            0,
            loanDeductions + advDeductions + taxDeductions + regDeductions + actualOutDeductions,
        );

        // Not an edit (a load, or a row the server just returned): the server's own figures,
        // never a re-derivation that might round or order differently.
        if (updated._server) {
            updated.net_salary = updated._server.net_salary ?? updated.net_salary;
            updated.total_deductions = updated._server.total_deductions ?? updated.total_deductions;
            if (updated._server.total !== undefined) updated.total = updated._server.total;
            if (updated._server.total_income !== undefined) updated.total_income = updated._server.total_income;
        }

        return updated;
    };

    const mergeOriginalDeductions = (recordsList, settings = companySettings) => {
        if (!recordsList) return [];
        return recordsList.map(r => {
            const updated = JSON.parse(JSON.stringify(r));
            // What the server stored, before anything here touches the row: the save echoes
            // it back (see toSavePayload) and a reload shows it unchanged.
            updated._server = {
                loan_deductions: { ...(r.loan_deductions || {}) },
                advance_deductions: { ...(r.advance_deductions || {}) },
                unpaid_attendance: { ...(r.unpaid_attendance || {}) },
                outstanding_deductions_for_current_month: { ...(r.outstanding_deductions_for_current_month || {}) },
                net_salary: r.net_salary,
                total_deductions: r.total_deductions,
                total: r.total,
                total_income: r.total_income,
            };
            updated._overrides = {};

            // Default top-level number fields to 0 if not provided
            const numFields = [
                'base_salary', 'days_present', 'days_absent', 'days_late', 'days_half_day',
                'days_on_leave', 'days_unrecorded', 'weekly_holidays', 'special_holidays',
                'overtime_hours', 'total_days_in_the_month', 'total_working_days',
                'unpaid_days', 'days_worked'
            ];
            numFields.forEach(field => {
                if (updated[field] === undefined || updated[field] === null || updated[field] === '') {
                    updated[field] = 0;
                } else {
                    const parsed = parseFloat(updated[field]);
                    updated[field] = isNaN(parsed) ? 0 : parsed;
                }
            });

            const categories = [
                { active: 'regular_deductions', original: 'original_regular_deductions' },
                { active: 'loan_deductions', original: 'original_loan_deductions' },
                { active: 'attendance_deductions', original: 'original_attendance_deductions' },
                { active: 'tax_deductions', original: 'original_tax_deductions' },
                { active: 'outstanding_deductions_for_current_month', original: 'original_outstanding_deductions_for_current_month' }
            ];

            // A key the calculation billed but could not collect (carried whole) still gets
            // its column. Paid families get it at 0 - what was *paid* - not at the amount
            // due, which overstated the deduction on exactly the rows that went short.
            const paidFamilies = ['regular_deductions', 'loan_deductions', 'tax_deductions'];
            categories.forEach(cat => {
                if (updated[cat.original] && Object.keys(updated[cat.original]).length > 0) {
                    updated[cat.active] = updated[cat.active] || {};
                    Object.keys(updated[cat.original]).forEach(k => {
                        if (updated[cat.active][k] === undefined) {
                            updated[cat.active][k] = paidFamilies.includes(cat.active)
                                ? 0 : updated[cat.original][k];
                        }
                    });
                }
            });

            // Default sub-object number fields to 0 if not provided
            const subObjectFields = [
                'allowances', 'overtime', 'bonuses', 'remaining_amount_after_company_tax_policy',
                'attendance_deductions', 'regular_deductions', 'tax_deductions', 'loan_deductions',
                'advance_deductions', 'outstanding_deductions_for_current_month', 'outstanding_deductions',
                'arrears_owed_at_period_start'
            ];
            subObjectFields.forEach(field => {
                updated[field] = updated[field] || {};
                Object.keys(updated[field]).forEach(k => {
                    if (updated[field][k] === undefined || updated[field][k] === null || updated[field][k] === '') {
                        updated[field][k] = 0;
                    } else {
                        const parsed = parseFloat(updated[field][k]);
                        updated[field][k] = isNaN(parsed) ? 0 : parsed;
                    }
                });
            });

            return recalculateRecord(updated, settings);
        });
    };

    const loadData = useCallback(async (showLoader = true) => {
        if (!requestId) return;
        if (showLoader) setPageLoading(true);
        try {
            // The company is usually in the URL, so its payroll settings load alongside the
            // records instead of waiting on the run detail to name it.
            const [recordsData, detailsData, earlySettings] = await Promise.all([
                payrollRunApi.fetchRecords(requestId),
                payrollRunApi.getDetail(requestId),
                companyId ? payrollRunApi.getCompanySettings(companyId) : Promise.resolve(null),
            ]);

            // Fetch company payroll settings
            const company = detailsData?.company || companyId;
            let settingsData = null;
            if (company) {
                const response = (earlySettings && String(company) === String(companyId))
                    ? earlySettings
                    : await payrollRunApi.getCompanySettings(company);
                settingsData = response?.payroll_setting?.results?.[0] || null;
                setCompanySettings(settingsData);
            }

            const processedData = mergeOriginalDeductions(recordsData || [], settingsData);
            setRecords(processedData);
            setExcelData(processedData);
            setHistory([{ data: processedData, edited: new Set() }]);
            setHistoryIndex(0);
            setRunDetails(detailsData);

            // Fetch disbursement status if approved
            if (detailsData?.status?.toUpperCase() === 'APPROVED') {
                const statusMap = {};
                processedData.forEach(item => {
                    statusMap[item.employee_id_display || item.employee] = item.is_paid;
                });
                setEmployeeDisbursementStatus(statusMap);
            }

            setEditedRecords(new Set());
            activeCellRef.current = null;
        } catch (err) {
            showToast(err.message || 'Failed to load payroll records.', 'danger');
        } finally {
            if (showLoader) setPageLoading(false);
        }
    }, [requestId, companyId]);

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

    const pendingChanges = useMemo(() => {
        const changes = [];
        if (!records || !excelData || records.length === 0 || excelData.length === 0) return changes;

        excelData.forEach(current => {
            const original = records.find(r => r.id === current.id);
            if (!original) return;

            const checkDiff = (field, displayName, subkey = null) => {
                const originalVal = subkey ? original[field]?.[subkey] : original[field];
                const currentVal = subkey ? current[field]?.[subkey] : current[field];

                const oNum = parseFloat(originalVal) || 0;
                const cNum = parseFloat(currentVal) || 0;

                if (oNum !== cNum) {
                    changes.push({
                        recordId: current.id,
                        employeeName: current.employee_name,
                        employeeIdDisplay: current.employee_id_display,
                        field,
                        subkey,
                        fieldName: displayName,
                        oldVal: oNum,
                        newVal: cNum
                    });
                }
            };

            checkDiff('days_present', 'Present');
            checkDiff('days_absent', 'Absent');
            checkDiff('days_late', 'Late');
            checkDiff('days_half_day', 'Half Day');
            checkDiff('days_on_leave', 'On Leave');
            checkDiff('weekly_holidays', 'Weekly Holidays');
            checkDiff('special_holidays', 'Special Holidays');

            // Check Base Salary
            checkDiff('base_salary', 'Gross Salary');

            // Salary Location: compared by id, shown by name.
            if (String(original.employee_payroll_location_id ?? '') !== String(current.employee_payroll_location_id ?? '')) {
                changes.push({
                    recordId: current.id,
                    employeeName: current.employee_name,
                    employeeIdDisplay: current.employee_id_display,
                    field: 'employee_payroll_location_id',
                    subkey: null,
                    fieldName: 'Salary Location',
                    oldVal: original.employee_location_short || '—',
                    newVal: current.employee_location_short || '—'
                });
            }

            // Allowances
            const allowanceKeys = new Set([
                ...Object.keys(original.allowances || {}),
                ...Object.keys(current.allowances || {})
            ]);
            allowanceKeys.forEach(k => checkDiff('allowances', `Allowance: ${k}`, k));

            // Overtime
            const overtimeKeys = new Set([
                ...Object.keys(original.overtime || {}),
                ...Object.keys(current.overtime || {})
            ]);
            overtimeKeys.forEach(k => checkDiff('overtime', `Overtime: ${k}`, k));

            // Bonuses
            const bonusKeys = new Set([
                ...Object.keys(original.bonuses || {}),
                ...Object.keys(current.bonuses || {})
            ]);
            bonusKeys.forEach(k => checkDiff('bonuses', `Bonus: ${k}`, k));

            // Remaining Tax
            const remainingTaxKeys = new Set([
                ...Object.keys(original.remaining_amount_after_company_tax_policy || {}),
                ...Object.keys(current.remaining_amount_after_company_tax_policy || {})
            ]);
            remainingTaxKeys.forEach(k => checkDiff('remaining_amount_after_company_tax_policy', `Tax Rebate: ${k}`, k));

            // Attendance Deductions
            const attDeductionKeys = new Set([
                ...Object.keys(original.attendance_deductions || {}),
                ...Object.keys(current.attendance_deductions || {})
            ]);
            attDeductionKeys.forEach(k => checkDiff('attendance_deductions', `Att. Deduction: ${k}`, k));
            EDITABLE_UNPAID.forEach(k => checkDiff('unpaid_attendance', `Att. Deduction: ${k}`, k));

            // Regular Deductions
            const regDeductionKeys = new Set([
                ...Object.keys(original.regular_deductions || {}),
                ...Object.keys(current.regular_deductions || {})
            ]);
            regDeductionKeys.forEach(k => checkDiff('regular_deductions', `Deduction: ${k}`, k));

            // Tax Deductions
            const taxDeductionKeys = new Set([
                ...Object.keys(original.tax_deductions || {}),
                ...Object.keys(current.tax_deductions || {})
            ]);
            taxDeductionKeys.forEach(k => checkDiff('tax_deductions', `Tax: ${k}`, k));

            // Loan Deductions
            const loanDeductionKeys = new Set([
                ...Object.keys(original.loan_deductions || {}),
                ...Object.keys(current.loan_deductions || {})
            ]);
            loanDeductionKeys.forEach(k => checkDiff('loan_deductions', `Loan: ${k}`, k));

            // Advance Deductions
            const advDeductionKeys = new Set([
                ...Object.keys(original.advance_deductions || {}),
                ...Object.keys(current.advance_deductions || {})
            ]);
            advDeductionKeys.forEach(k => checkDiff('advance_deductions', `Advance: ${k}`, k));

            // Outstanding Current Month
            const outstandingCurrentKeys = new Set([
                ...Object.keys(original.outstanding_deductions_for_current_month || {}),
                ...Object.keys(current.outstanding_deductions_for_current_month || {})
            ]);
            outstandingCurrentKeys.forEach(k => checkDiff('outstanding_deductions_for_current_month', `Outstanding: ${k}`, k));

            const originalRemarks = original.remarks || '';
            const currentRemarks = current.remarks || '';
            if (originalRemarks !== currentRemarks) {
                changes.push({
                    recordId: current.id,
                    employeeName: current.employee_name,
                    employeeIdDisplay: current.employee_id_display,
                    field: 'remarks',
                    subkey: null,
                    fieldName: 'Remarks',
                    oldVal: originalRemarks,
                    newVal: currentRemarks
                });
            }
        });
        return changes;
    }, [records, excelData]);

    const handleBackClick = () => {
        router.push(fallbackUrl);
        return Promise.resolve();
    };

    const isCalculating = useMemo(() => {
        return runDetails?.status?.toUpperCase() === 'PROCESSING';
    }, [runDetails]);

    // Employees may only be added while the run is still DRAFT or CALCULATED — the backend
    // refuses otherwise, and the button should not offer what will be refused.
    const canAddEmployees = useMemo(() => {
        const status = runDetails?.status?.toUpperCase();
        return can.update && !isCalculating && (status === 'DRAFT' || status === 'CALCULATED');
    }, [runDetails, can.update, isCalculating]);

    // Mirrors the server's rule for editing *records*: PayrollRecordViewSet.update_payroll_record
    // rejects only APPROVED and PAID runs, and update_payroll_record_calculation accepts
    // DRAFT / CALCULATED / FINALIZED. This used to branch on `runDetails.can_update`, which the API
    // has never returned - PayrollRunSerializer exposes `can_edit` - so the branch was dead and the
    // fallback always ran. `can_edit` is not the right flag to switch to either: it is the
    // run-level edit permission (DRAFT/CALCULATED only) and would lock FINALIZED runs the server
    // still accepts record edits for.
    const isReadOnly = useMemo(() => {
        if (isCalculating) return true;

        const status = (runDetails?.status || '').toUpperCase();
        return status === 'POSTED' ||
            status === 'APPROVED' ||
            runDetails?.is_paid ||
            !can.update;
    }, [runDetails, can.update, isCalculating]);

    useEffect(() => {
        if (isReadOnly) {
            setSelectedCell(null);
            setEditingCell(null);
        }
    }, [isReadOnly]);

    // Every day of the pay period lands in exactly one of these buckets. This is the same
    // identity `_calculate_working_data` guarantees on the backend:
    //
    //   present + late + half + absent + on_leave + unrecorded + weekly + special + unpaid
    //     == total_days
    //
    // Two of those terms used to be missing here. `unpaid_days` — the days a mid-month
    // joiner or leaver was not employed for, prorated away rather than deducted — was left
    // out entirely, so every joiner's row read as a deficit exactly its own length. And the
    // leave term summed `r.leave`, the per-type breakdown, instead of `days_on_leave`; the
    // two are reconciled by the backend now, but the breakdown is a *label* for those days,
    // not the count, and only the count belongs in the identity.
    //
    // `days_unrecorded` — working days with no attendance record at all — is the newest
    // term, and it must be in both sums: it is the whole of `total_working_days` on a month
    // the attendance sync never covered, and without it every row on such a run would read
    // as a deficit the length of the month.
    const getDayBuckets = (r) => {
        const present = parseFloat(r.days_present) || 0;
        const halfDay = parseFloat(r.days_half_day) || 0;
        const late = parseFloat(r.days_late) || 0;
        const absent = parseFloat(r.days_absent) || 0;
        const onLeave = parseFloat(r.days_on_leave) || 0;
        const unrecorded = parseFloat(r.days_unrecorded) || 0;
        const holidays = (parseFloat(r.weekly_holidays) || 0) + (parseFloat(r.special_holidays) || 0);
        const unpaid = parseFloat(r.unpaid_days) || 0;

        return {
            totalDays: parseFloat(r.total_days_in_the_month) || 0,
            onLeave,
            unpaid,
            sum: present + halfDay + late + absent + onLeave + unrecorded + holidays + unpaid,
            accounted: present + halfDay + late + absent + onLeave + unrecorded + holidays,
        };
    };

    const getRowValidationError = (r) => {
        const { totalDays, sum, accounted } = getDayBuckets(r);

        // If every bucket is 0, the row is uncalculated/empty; don't trigger a validation error.
        if (accounted === 0) {
            return null;
        }

        if (sum !== totalDays) {
            return `Total days mismatch (Sum: ${sum}, Expected: ${totalDays})`;
        }
        return null;
    };

    // A breakdown that does not account for every leave day is a data-quality note, not a
    // reason to refuse a save — the day counts themselves still add up. Deliberately kept
    // out of `isRowInvalid`.
    const getRowWarning = (r) => {
        const onLeave = parseFloat(r.days_on_leave) || 0;
        const breakdown = Object.values(r.leave || {}).reduce((sum, v) => sum + (parseFloat(v) || 0), 0);
        const diff = onLeave - breakdown;
        if (diff === 0) return null;
        return diff > 0
            ? `Leave breakdown does not account for ${diff} of ${onLeave} leave day${onLeave === 1 ? '' : 's'}`
            : `Leave breakdown lists ${Math.abs(diff)} day${Math.abs(diff) === 1 ? '' : 's'} more than the ${onLeave} recorded`;
    };

    const getDaysStatusTooltip = (r) => {
        const { totalDays, sum } = getDayBuckets(r);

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
        if (val === undefined || val === null || val === '') return '0.00';
        const num = parseFloat(val);
        return isNaN(num) ? '0.00' : num.toFixed(2);
    };

    const uniqueLocations = useMemo(() => {
        if (!excelData) return [];
        const locationsSet = new Set();
        // The payroll location (salary, else working) — the same one bank advice and the
        // reports group by, so a location's head count here matches theirs.
        excelData.forEach(r => {
            // Snapshotted on the record — no fallback to the employee's live working
            // location, which would move past runs whenever someone is transferred.
            const location = r.employee_payroll_location;
            if (location) {
                locationsSet.add(location);
            }
        });
        return Array.from(locationsSet)
            .sort((a, b) => a.localeCompare(b))
            .map(location => ({ value: location, label: location }));
    }, [excelData]);

    // Must read `excelData`, not `records`. `records` is the pristine server copy; `excelData` is
    // the edit buffer, and `handleCellChange` writes only to the latter. The table body, the
    // summary tiles, the Excel export and fill-down all render from this memo, so pointing it at
    // `records` bound every cell's controlled <input> to the *unedited* value - typing changed
    // nothing on screen and the whole sheet read as non-editable.
    const filteredRecords = useMemo(() => {
        let rows = excelData;
        if (selectedLocation) {
            rows = rows.filter(r => r.employee_payroll_location === selectedLocation);
        }
        rows = filterRecordsByGroups(rows, payrollGroups, selectedGroups,
            (r) => r.employee_id_display || r.employee);
        // The sheet holds the whole run for editing, so it is searched here — with the same
        // typo-tolerant rules the server uses ("toton" finds Tutan).
        return fuzzyFilter(rows, searchQuery, (r) => ({
            fuzzy: [r.employee_name],
            literal: [
                r.employee_id_display, r.employee_department, r.employee_designation,
                r.employee_location_short, r.employee_working_location,
            ],
            exact: r.employee_id_display,
        }));
    }, [excelData, searchQuery, selectedLocation, payrollGroups, selectedGroups]);

    const isApproved = useMemo(() => {
        return runDetails?.status?.toUpperCase() === 'APPROVED';
    }, [runDetails]);
    const canDisburse = isApproved && disbursementCan.markAsPay;

    // Extract unique dynamic keys from original records to build the columns
    const dynamicKeys = useMemo(() => buildDynamicKeys(records), [records]);

    // The run's own locations, for the Salary Location dropdown on each row.
    const locationOptions = useMemo(() => (runDetails?.locations || []).map((l) => ({
        value: l.id,
        label: l.short_name || l.name,
        name: l.name,
    })), [runDetails?.locations]);

    // Stable across renders so the column config is not rebuilt on every keystroke; it
    // reaches the current handleCellChange through the ref assigned below it.
    const handleCellChangeRef = useRef(null);
    const handleLocationChange = useCallback((recordId, locationId) => {
        handleCellChangeRef.current?.(recordId, 'employee_payroll_location_id', locationId);
    }, []);

    // Resolve column layout dynamically from the spreadsheet hook configuration
    const allColumns = usePayrollSpreadsheetConfig(dynamicKeys, {
        isApproved,
        // The server refuses a changed Monthly Salary without this, on top of `update`.
        canEditMonthlySalary: Boolean(can.editMonthlySalary),
        formatOvertimeHours,
        handleShowOutstandingItems,
        handleShowLineItems,
        employeeDisbursementStatus,
        selectedEmployeesForDisbursement,
        handleDisbursementCheckbox,
        isDisbursing,
        isReadOnly,
        handleDeleteRecord: handleDeleteRecordClick,
        handleRecalculateRecord: handleRecalculateRecordClick,
        isRecalculating: recalculatingRecord,
        syncIssues,
        isCalculating,
        locationOptions,
        handleLocationChange
    });

    // Everything below — headers, cells, keyboard navigation — works off the visible set.
    // Frozen columns move to just after the locked Employee Details columns, in freeze order;
    // each carries its sticky `left` offset and fixed width. A frozen column that is hidden
    // drops out of view but stays frozen, so unhiding it brings it back pinned.
    const columns = useMemo(() => {
        const visible = allColumns.filter((col) => !hiddenColumns.includes(col.key));
        const locked = visible.filter((col) => LOCKED_COLUMN_CATEGORIES.includes(col.category));
        const pinnedKeys = new Set();
        let left = LOCKED_COLUMNS_WIDTH;
        const pinned = frozenColumns
            .map((key) => visible.find((col) => col.key === key && !LOCKED_COLUMN_CATEGORIES.includes(col.category)))
            .filter(Boolean)
            .map((col) => {
                pinnedKeys.add(col.key);
                const width = col.minWidth || DEFAULT_PINNED_WIDTH;
                const pinnedCol = { ...col, isPinned: true, pinnedLeft: left, pinnedWidth: width };
                left += width;
                return pinnedCol;
            });
        if (pinned.length) pinned[pinned.length - 1].isLastPinned = true;
        const rest = visible.filter((col) => !LOCKED_COLUMN_CATEGORIES.includes(col.category) && !pinnedKeys.has(col.key));
        return [...locked, ...pinned, ...rest];
    }, [allColumns, hiddenColumns, frozenColumns]);
    const frozenColumnCount = columns.filter((col) => col.isPinned).length;

    // Class and inline style a pinned column's cells (header or body) need to stick.
    const pinnedCellProps = (col, baseStyle) => {
        if (!col.isPinned) return { className: '', style: baseStyle };
        const w = col.pinnedWidth;
        return {
            className: `pinned-col ${col.isLastPinned ? 'pinned-col-last' : ''}`,
            style: { ...(baseStyle || {}), left: col.pinnedLeft, width: w, minWidth: w, maxWidth: w }
        };
    };

    // The column picker lists hideable columns under the same groups as the header row.
    const columnPickerGroups = useMemo(() => {
        const groups = [];
        allColumns.forEach((col) => {
            if (LOCKED_COLUMN_CATEGORIES.includes(col.category)) return;
            const label = col.rowSpan === 2 ? col.header : (CATEGORY_LABELS[col.category] || col.category);
            let group = groups[groups.length - 1];
            if (!group || group.label !== label) {
                group = { label, columns: [] };
                groups.push(group);
            }
            group.columns.push(col);
        });
        return groups;
    }, [allColumns]);
    const hiddenColumnCount = allColumns.filter((col) => hiddenColumns.includes(col.key)).length;

    // Excel-style unhide markers: each run of hidden columns is pinned to the visible
    // header right after it (or, for a trailing run, to the last visible header).
    const hiddenRunsByKey = useMemo(() => {
        const runs = {};
        let pending = [];
        let lastVisibleKey = null;
        allColumns.forEach((col) => {
            if (hiddenColumns.includes(col.key)) {
                pending.push(col);
                return;
            }
            if (pending.length) runs[col.key] = { before: pending };
            pending = [];
            lastVisibleKey = col.key;
        });
        if (pending.length && lastVisibleKey) {
            runs[lastVisibleKey] = { ...runs[lastVisibleKey], after: pending };
        }
        return runs;
    }, [allColumns, hiddenColumns]);

    const unhideColumns = useCallback((cols) => {
        const keys = cols.map((c) => c.key);
        updateHiddenColumns(hiddenColumns.filter((k) => !keys.includes(k)));
    }, [hiddenColumns, updateHiddenColumns]);

    // Hover-to-hide button plus any unhide markers, rendered inside a header cell.
    const renderHeaderControls = (colKey, category) => {
        const runs = hiddenRunsByKey[colKey] || {};
        const marker = (cols, side) => (
            <button
                type="button"
                className={`col-unhide-marker ${side}`}
                onClick={(e) => {
                    e.stopPropagation();
                    unhideColumns(cols);
                }}
                title={`Unhide: ${cols.map((c) => c.header).join(', ')}`}
            />
        );
        return (
            <>
                {runs.before && marker(runs.before, 'before')}
                {runs.after && marker(runs.after, 'after')}
                {!LOCKED_COLUMN_CATEGORIES.includes(category) && (
                    <button
                        type="button"
                        className={`col-freeze-btn ${frozenColumns.includes(colKey) ? 'is-frozen' : ''}`}
                        onClick={(e) => {
                            e.stopPropagation();
                            toggleFreeze(colKey);
                        }}
                        title={frozenColumns.includes(colKey) ? 'Unfreeze column' : 'Freeze column'}
                    >
                        <IconifyIcon
                            icon={frozenColumns.includes(colKey) ? 'solar:pin-bold' : 'solar:pin-broken'}
                            width="13"
                            height="13"
                        />
                    </button>
                )}
                {!LOCKED_COLUMN_CATEGORIES.includes(category) && (
                    <button
                        type="button"
                        className="col-hide-btn"
                        onClick={(e) => {
                            e.stopPropagation();
                            toggleColumn(colKey);
                        }}
                        title="Hide column"
                    >
                        <IconifyIcon icon="solar:eye-closed-broken" width="13" height="13" />
                    </button>
                )}
            </>
        );
    };

    // Build two-row category header groups
    const categoryHeaders = useMemo(() => {
        if (!columns || columns.length === 0) return [];

        const groups = [];
        let i = 0;
        while (i < columns.length) {
            const col = columns[i];
            if (col.rowSpan === 2) {
                groups.push({
                    category: col.category,
                    colSpan: 1,
                    rowSpan: 2,
                    label: col.header,
                    colKey: col.key,
                    isSticky: col.isSticky,
                    stickyClass: col.key === 'serial' ? 'sticky-th-1' : (col.key === 'employee_id' ? 'sticky-th-2' : ''),
                    pinned: col.isPinned ? { left: col.pinnedLeft, width: col.pinnedWidth, isLast: !!col.isLastPinned } : null
                });
                i++;
            } else {
                let colSpan = 1;
                let j = i + 1;
                let pinnedWidth = col.isPinned ? col.pinnedWidth : 0;
                let isLastPinned = !!col.isLastPinned;
                // A pinned column never shares a group cell with an unpinned one.
                while (
                    j < columns.length &&
                    columns[j].category === col.category &&
                    columns[j].rowSpan !== 2 &&
                    !!columns[j].isPinned === !!col.isPinned
                ) {
                    if (columns[j].isPinned) {
                        pinnedWidth += columns[j].pinnedWidth;
                        isLastPinned = isLastPinned || !!columns[j].isLastPinned;
                    }
                    colSpan++;
                    j++;
                }

                groups.push({
                    category: col.category,
                    colSpan,
                    rowSpan: 1,
                    label: CATEGORY_LABELS[col.category] || col.category,
                    isSticky: col.isSticky,
                    stickyClass: col.category === 'frozen_info' ? 'sticky-hdr-group-1' : '',
                    pinned: col.isPinned ? { left: col.pinnedLeft, width: pinnedWidth, isLast: isLastPinned } : null
                });

                i = j;
            }
        }
        return groups;
    }, [columns]);

    // Calculate sum of columns for the bottom summary bar
    const summaryTotals = useMemo(() => {
        let totalBaseSalary = 0;
        let totalGrossPay = 0;
        let totalIncome = 0;
        let totalDeductions = 0;
        let totalAfterIncome = 0;
        let totalNetWages = 0;

        if (!isCalculating) {
            filteredRecords.forEach((r) => {
                totalBaseSalary += Math.max(0, parseFloat(r.base_salary) || 0);
                totalGrossPay += Math.max(0, parseFloat(r.gross_salary) || 0);
                totalIncome += Math.max(0, parseFloat(r.total_income) || 0);
                totalDeductions += Math.max(0, parseFloat(r.total_deductions) || 0);
                totalAfterIncome += Math.max(0, parseFloat(r.total) || 0);
                totalNetWages += Math.max(0, parseFloat(r.net_salary) || 0);
            });
        }

        return {
            totalBaseSalary,
            totalGrossPay,
            totalIncome,
            // Gross-based, attendance included. Kept because the deduction-family
            // reconciliation in the breakdown below compares against it.
            totalDeductions,
            // What the tiles show, because they sit in a row that reads Gross Pay → Total
            // Income → deductions → Net Wages. Showing the gross-based total there counted
            // the attendance deductions Total Income had already removed.
            totalAfterIncome,
            totalNetWages
        };
    }, [filteredRecords, isCalculating]);

    // The dynamic breakdown beneath the headline tiles. Same source rows as summaryTotals,
    // so the two can never disagree.
    const summaryBreakdown = useMemo(
        () => (isCalculating ? null : buildSummaryBreakdown(filteredRecords)),
        [filteredRecords, isCalculating]
    );

    // Rounds a money cell to the whole taka when its edit is committed (blur or Enter), as
    // the server will on save. Not on every keystroke: that would make "1234.5" untypeable.
    // Goes through handleCellChange, so it lands in the same undo step as the typing.
    const commitRoundedAmount = (record, field, subkey = null) => {
        if (!MONEY_FIELDS.has(field)) return;
        const current = subkey ? record[field]?.[subkey] : record[field];
        const rounded = roundTaka(current);
        if (typeof rounded !== 'number' || rounded === parseFloat(current)) return;
        handleCellChange(record.id, field, String(rounded), subkey);
    };

    const handleCellChange = (recordId, field, value, subkey = null) => {
        if (isReadOnly) return;

        const record = excelData.find(r => r.id === recordId);
        if (record) {
            const empId = record.employee_id_display || record.employee;
            if (record.is_paid === true || employeeDisbursementStatus?.[empId] === true) {
                return;
            }
        }



        const nextEdited = new Set(editedRecords);
        nextEdited.add(recordId);
        setEditedRecords(nextEdited);

        const updatedData = excelData.map((r) => {
            if (r.id !== recordId) return r;

            const updated = { ...r };
            if (subkey) {
                updated[field] = {
                    ...(updated[field] || {}),
                    [subkey]: value === '' ? '' : (parseFloat(value) || 0)
                };
            } else if (field === 'employee_payroll_location_id') {
                // Not an amount: nothing to recalculate. The names follow the id so the
                // location filter, search and export agree before the save returns.
                const location = locationOptions.find((o) => String(o.value) === String(value));
                if (!location) return r;
                updated.employee_payroll_location_id = location.value;
                updated.employee_payroll_location = location.name;
                updated.employee_location_short = location.label;
                return updated;
            } else {
                if (field === 'remarks') {
                    updated[field] = value;
                } else {
                    updated[field] = value === '' ? '' : (parseFloat(value) || 0);
                }
            }

            // Calculate dynamically computed values
            return recalculateRecord(updated, companySettings, field, subkey);
        });

        setExcelData(updatedData);

        // Update history
        const isSameCell = activeCellRef.current &&
            activeCellRef.current.recordId === recordId &&
            activeCellRef.current.field === field &&
            activeCellRef.current.subkey === subkey;

        setHistory((prevHistory) => {
            const truncated = prevHistory.slice(0, historyIndex + 1);
            if (isSameCell && truncated.length > 1) {
                const updatedStack = [...truncated];
                updatedStack[updatedStack.length - 1] = {
                    data: updatedData,
                    edited: nextEdited
                };
                return updatedStack;
            } else {
                activeCellRef.current = { recordId, field, subkey };
                setHistoryIndex(truncated.length);
                return [...truncated, {
                    data: updatedData,
                    edited: nextEdited
                }];
            }
        });
    };

    handleCellChangeRef.current = handleCellChange;

    const handleUndo = useCallback(() => {
        if (historyIndex > 0) {
            const prevIndex = historyIndex - 1;
            setHistoryIndex(prevIndex);
            setExcelData(JSON.parse(JSON.stringify(history[prevIndex].data)));
            setEditedRecords(new Set(history[prevIndex].edited));
            activeCellRef.current = null;
        }
    }, [history, historyIndex]);

    const handleRedo = useCallback(() => {
        if (historyIndex < history.length - 1) {
            const nextIndex = historyIndex + 1;
            setHistoryIndex(nextIndex);
            setExcelData(JSON.parse(JSON.stringify(history[nextIndex].data)));
            setEditedRecords(new Set(history[nextIndex].edited));
            activeCellRef.current = null;
        }
    }, [history, historyIndex]);

    useEffect(() => {
        if (!isActive) return;
        const handleKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && !e.shiftKey) {
                if (e.key?.toLowerCase() === 'z') {
                    e.preventDefault();
                    handleUndo();
                } else if (e.key?.toLowerCase() === 'y') {
                    e.preventDefault();
                    handleRedo();
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [handleUndo, handleRedo, isActive]);

    const handleFillDown = (recordId, field, subkey = null) => {
        if (isReadOnly) return;

        const sourceIndex = filteredRecords.findIndex(r => r.id === recordId);
        if (sourceIndex === -1) return;

        const sourceRecord = filteredRecords[sourceIndex];
        const valueToCopy = subkey ? sourceRecord[field]?.[subkey] : sourceRecord[field];

        const targetIds = new Set(filteredRecords.slice(sourceIndex + 1).map(r => r.id));
        if (targetIds.size === 0) return;

        const nextEdited = new Set(editedRecords);

        const updatedData = excelData.map((r) => {
            if (!targetIds.has(r.id)) return r;

            nextEdited.add(r.id);

            const updated = { ...r };
            if (subkey) {
                updated[field] = {
                    ...(updated[field] || {}),
                    [subkey]: valueToCopy === '' ? '' : roundIfMoney(field, parseFloat(valueToCopy) || 0)
                };
            } else {
                if (field === 'remarks') {
                    updated[field] = valueToCopy;
                } else {
                    updated[field] = valueToCopy === '' ? '' : roundIfMoney(field, parseFloat(valueToCopy) || 0);
                }
            }

            return recalculateRecord(updated, companySettings, field, subkey);
        });

        setEditedRecords(nextEdited);
        setExcelData(updatedData);

        setHistory((prevHistory) => {
            const truncated = prevHistory.slice(0, historyIndex + 1);
            activeCellRef.current = null;
            setHistoryIndex(truncated.length);
            return [...truncated, {
                data: updatedData,
                edited: nextEdited
            }];
        });

        showToast(`Filled value down to target records.`, 'success');
    };

    const handleFillHandleMouseDown = (e, recordId, field, subkey, currentValue) => {
        e.preventDefault();
        e.stopPropagation();

        const currentFiltered = filteredRecordsRef.current;
        const sourceIndex = currentFiltered.findIndex(r => String(r.id) === String(recordId));
        if (sourceIndex === -1) return;

        const columnCells = Array.from(document.querySelectorAll('td')).filter(td => {
            return td.getAttribute('data-field') === field &&
                String(td.getAttribute('data-subkey') || '') === String(subkey || '');
        });

        const startCell = {
            recordId,
            field,
            subkey,
            value: currentValue,
            index: sourceIndex
        };

        dragStartCellRef.current = startCell;
        dragHoveredCellRef.current = { recordId, index: sourceIndex };

        // Create floating tooltip
        const tooltip = document.createElement('div');
        tooltip.className = 'drag-fill-tooltip-floating';
        tooltip.innerText = currentValue === undefined || currentValue === null ? '' : currentValue;
        tooltip.style.display = 'none';
        document.body.appendChild(tooltip);

        // Block text selection and native drag events
        const preventDefaultSelection = (event) => {
            event.preventDefault();
        };
        document.addEventListener('selectstart', preventDefaultSelection);
        document.addEventListener('dragstart', preventDefaultSelection);
        document.body.classList.add('excel-dragging');

        // Coordinate-based mousemove tracking to bypass Pointer Capture
        const handleMouseMove = (moveEvent) => {
            const element = document.elementFromPoint(moveEvent.clientX, moveEvent.clientY);
            if (!element) return;

            const cell = element.closest('td[data-record-id]');
            if (cell) {
                const targetRecordId = cell.getAttribute('data-record-id');
                const targetIndex = columnCells.findIndex(c => String(c.getAttribute('data-record-id')) === String(targetRecordId));
                if (targetIndex !== -1) {
                    dragHoveredCellRef.current = {
                        recordId: targetRecordId,
                        index: targetIndex
                    };

                    const startIdx = Math.min(sourceIndex, targetIndex);
                    const endIdx = Math.max(sourceIndex, targetIndex);

                    columnCells.forEach((c, idx) => {
                        if (idx >= startIdx && idx <= endIdx) {
                            c.classList.add('drag-fill-target');
                            if (idx === startIdx) {
                                c.classList.add('drag-fill-target-top');
                            } else {
                                c.classList.remove('drag-fill-target-top');
                            }
                            if (idx === endIdx) {
                                c.classList.add('drag-fill-target-bottom');
                            } else {
                                c.classList.remove('drag-fill-target-bottom');
                            }
                        } else {
                            c.classList.remove('drag-fill-target', 'drag-fill-target-top', 'drag-fill-target-bottom');
                        }
                    });

                    // Position tooltip
                    const bottomCell = columnCells[endIdx];
                    if (bottomCell) {
                        const rect = bottomCell.getBoundingClientRect();
                        tooltip.style.left = `${rect.right + window.scrollX}px`;
                        tooltip.style.top = `${rect.bottom + window.scrollY}px`;
                        tooltip.style.display = 'block';
                    }
                }
            }
        };

        const handleMouseUp = () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
            document.removeEventListener('selectstart', preventDefaultSelection);
            document.removeEventListener('dragstart', preventDefaultSelection);
            document.body.classList.remove('excel-dragging');

            if (tooltip.parentNode) {
                tooltip.parentNode.removeChild(tooltip);
            }

            columnCells.forEach(c => {
                c.classList.remove('drag-fill-target', 'drag-fill-target-top', 'drag-fill-target-bottom');
            });

            const start = dragStartCellRef.current;
            const hovered = dragHoveredCellRef.current;

            if (start && hovered) {
                applyDragFill(start, hovered);
            }

            dragStartCellRef.current = null;
            dragHoveredCellRef.current = null;
        };

        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
    };

    const applyDragFill = (start, hovered) => {
        if (isReadOnly) return;

        const currentFiltered = filteredRecordsRef.current;
        const currentExcelData = excelDataRef.current;
        const currentEdited = editedRecordsRef.current;
        const currentCompanySettings = companySettingsRef.current;

        const startIndex = Math.min(start.index, hovered.index);
        const endIndex = Math.max(start.index, hovered.index);

        const targetIds = new Set(currentFiltered.slice(startIndex, endIndex + 1).map(r => String(r.id)));
        if (targetIds.size === 0) return;

        const nextEdited = new Set(currentEdited);
        const { field, subkey, value: valueToCopy } = start;

        const updatedData = currentExcelData.map((r) => {
            if (!targetIds.has(String(r.id))) return r;

            const empId = r.employee_id_display || r.employee;
            if (r.is_paid === true || employeeDisbursementStatus?.[empId] === true) {
                return r;
            }

            nextEdited.add(r.id);

            const updated = { ...r };
            if (subkey) {
                updated[field] = {
                    ...(updated[field] || {}),
                    [subkey]: valueToCopy === '' ? '' : roundIfMoney(field, parseFloat(valueToCopy) || 0)
                };
            } else {
                if (field === 'remarks') {
                    updated[field] = valueToCopy;
                } else {
                    updated[field] = valueToCopy === '' ? '' : roundIfMoney(field, parseFloat(valueToCopy) || 0);
                }
            }

            return recalculateRecord(updated, currentCompanySettings, field, subkey);
        });

        setEditedRecords(nextEdited);
        setExcelData(updatedData);

        const currentHistory = historyRef.current;
        const currentHistoryIndex = historyIndexRef.current;

        setHistory((prevHistory) => {
            const truncated = currentHistory.slice(0, currentHistoryIndex + 1);
            activeCellRef.current = null;
            setHistoryIndex(truncated.length);
            return [...truncated, {
                data: updatedData,
                edited: nextEdited
            }];
        });

        showToast(`Filled value down to target records.`, 'success');
    };

    const isCellInDragRange = () => null;

    useEffect(() => {
        if (!isActive) return;
        const handleGlobalKeyDown = (e) => {
            if (isReadOnly) return;
            if (editingCell) {
                if (e.key === 'Escape') {
                    setEditingCell(null);
                }
                return;
            }

            if (!selectedCell) return;

            if (e.key === 'Escape') {
                setSelectedCell(null);
                return;
            }

            const { recordId, field, subkey } = selectedCell;
            const currentFiltered = filteredRecordsRef.current;
            const currentRecordIndex = currentFiltered.findIndex(r => r.id === recordId);
            if (currentRecordIndex === -1) return;

            const record = currentFiltered[currentRecordIndex];
            const empId = record?.employee_id_display || record?.employee;
            const isRowPaid = record?.is_paid === true || employeeDisbursementStatus?.[empId] === true;

            if (isRowPaid) {
                if (e.key === 'Enter' || e.key === 'F2' || (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey)) {
                    e.preventDefault();
                    return;
                }
            }

            const currentColIndex = columns.findIndex(c => c.field === field && c.subkey === subkey);

            if (currentColIndex === -1) return;

            if (e.key === 'ArrowDown') {
                e.preventDefault();
                const nextRow = currentFiltered[currentRecordIndex + 1];
                if (nextRow) {
                    setSelectedCell({ recordId: nextRow.id, field, subkey });
                }
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                const prevRow = currentFiltered[currentRecordIndex - 1];
                if (prevRow) {
                    setSelectedCell({ recordId: prevRow.id, field, subkey });
                }
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                const nextCol = columns[currentColIndex + 1];
                if (nextCol && !nextCol.isStatic) {
                    setSelectedCell({ recordId, field: nextCol.field, subkey: nextCol.subkey });
                }
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                const prevCol = columns[currentColIndex - 1];
                if (prevCol && !prevCol.isStatic) {
                    setSelectedCell({ recordId, field: prevCol.field, subkey: prevCol.subkey });
                }
            } else if (e.key === 'Enter' || e.key === 'F2') {
                e.preventDefault();
                setEditingCell({ recordId, field, subkey });
            } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
                e.preventDefault();
                setEditingCell({ recordId, field, subkey });
                handleCellChange(recordId, field, e.key, subkey);
            }
        };

        window.addEventListener('keydown', handleGlobalKeyDown);
        return () => window.removeEventListener('keydown', handleGlobalKeyDown);
    }, [selectedCell, editingCell, columns, employeeDisbursementStatus, isReadOnly, isActive]);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (isReadOnly) return;
            if (editingCell) return;
            if (!selectedCell) return;

            const clickedCell = e.target.closest('td');
            const isEditableCell = clickedCell && (clickedCell.classList.contains('excel-center-cell') || clickedCell.classList.contains('excel-num-cell'));
            const isFillHandle = e.target.classList.contains('fill-handle');

            if (!isEditableCell && !isFillHandle) {
                setSelectedCell(null);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [selectedCell, editingCell, isReadOnly]);



    const isRowInvalid = useCallback((r) => {
        return getRowValidationError(r) !== null ||
            isInputInvalid(r, 'days_present') ||
            isInputInvalid(r, 'days_absent') ||
            isInputInvalid(r, 'days_late') ||
            isInputInvalid(r, 'days_half_day') ||
            isInputInvalid(r, 'days_on_leave') ||
            isInputInvalid(r, 'weekly_holidays') ||
            isInputInvalid(r, 'special_holidays');
    }, [getRowValidationError]);

    const hasValidationErrors = useMemo(() => {
        if (!excelData || excelData.length === 0) return false;
        return excelData.some(r => isRowInvalid(r));
    }, [excelData, isRowInvalid]);

    const handleSaveChanges = async (isManual = false) => {
        const changedRecordIds = new Set(pendingChanges.map(c => c.recordId));
        const changedRows = excelData.filter(r => changedRecordIds.has(r.id));

        const validChangedRows = changedRows.filter(r => !isRowInvalid(r));
        const invalidChangedRows = changedRows.filter(r => isRowInvalid(r));

        if (validChangedRows.length === 0) {
            if (isManual && invalidChangedRows.length > 0) {
                // Find the first row with error
                const firstErrorRow = invalidChangedRows[0];
                const rowElement = document.getElementById(`row-${firstErrorRow.id}`);
                if (rowElement) {
                    // Scroll to the row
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
            // Dismiss active syncing toast if only invalid changes exist
            toast.dismiss('payroll-sync');
            return false;
        }

        if (isManual && invalidChangedRows.length > 0) {
            const firstErrorRow = invalidChangedRows[0];
            const rowElement = document.getElementById(`row-${firstErrorRow.id}`);
            if (rowElement) {
                rowElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
                rowElement.classList.add('row-flash-highlight');
                setTimeout(() => {
                    rowElement.classList.remove('row-flash-highlight');
                }, 2000);
            }
        }

        setSaving(true);
        showToast('Syncing changes...', 'info', { id: 'payroll-sync', duration: 10000 });
        try {
            const response = await payrollRunApi.updateRecords(validChangedRows.map(toSavePayload));

            // Extract the updated records from the response if present
            let updatedRecordsFromBackend = null;
            if (response) {
                let rawRecords = null;
                if (Array.isArray(response)) {
                    rawRecords = response;
                } else if (Array.isArray(response.results)) {
                    rawRecords = response.results;
                } else if (Array.isArray(response.records)) {
                    rawRecords = response.records;
                } else if (response.record && !Array.isArray(response.record)) {
                    rawRecords = [response.record];
                }
                if (rawRecords) {
                    updatedRecordsFromBackend = mergeOriginalDeductions(rawRecords);
                }
            }

            // Dismiss the warning/syncing toast first to prevent color/icon persistence
            toast.dismiss('payroll-sync');

            if (invalidChangedRows.length > 0) {
                showToast('Valid changes saved. Please fix remaining validation errors.', 'warning');
            } else {
                showToast('Changes saved successfully.', 'success');
            }

            // Sync original records state so pendingChanges resets correctly
            setRecords(prevRecords => {
                return prevRecords.map(oldRec => {
                    if (updatedRecordsFromBackend) {
                        const matchingUpdated = updatedRecordsFromBackend.find(u => u.id === oldRec.id);
                        if (matchingUpdated) {
                            return matchingUpdated;
                        }
                    }
                    // `validChangedRows`: this was `sanitizedValidChangedRows`, a name that
                    // stopped existing when the sanitising step was folded into the filter
                    // above. Both survivors threw a ReferenceError inside the state updater,
                    // so saving the sheet failed after the server had already accepted the
                    // changes — the worst possible place for it.
                    const localUpdated = validChangedRows.find(u => u.id === oldRec.id);
                    if (localUpdated) {
                        return JSON.parse(JSON.stringify(localUpdated));
                    }
                    return oldRec;
                });
            });

            // Sync local spreadsheet values with any server-side calculated changes
            if (updatedRecordsFromBackend) {
                setExcelData(prevExcel => {
                    return prevExcel.map(excelRec => {
                        const matchingUpdated = updatedRecordsFromBackend.find(u => u.id === excelRec.id);
                        if (matchingUpdated) {
                            return JSON.parse(JSON.stringify(matchingUpdated));
                        }
                        return excelRec;
                    });
                });
            } else {
                setExcelData(prevExcel => {
                    return prevExcel.map(excelRec => {
                        const localUpdated = validChangedRows.find(u => u.id === excelRec.id);
                        if (localUpdated) {
                            return JSON.parse(JSON.stringify(localUpdated));
                        }
                        return excelRec;
                    });
                });
            }

            setEditedRecords(prev => {
                const next = new Set(prev);
                validChangedRows.forEach(r => next.delete(r.id));
                return next;
            });
            return true;
        } catch (err) {
            showToast(err.message || 'Failed to save changes.', 'danger', { id: 'payroll-sync' });
            return false;
        } finally {
            setSaving(false);
        }
    };

    // Debounced Auto-Save
    useEffect(() => {
        if (isReadOnly) return;
        if (pendingChanges.length === 0) return;
        if (editingCell !== null) return; // Do not auto-save while actively editing a cell

        const changedRecordIds = new Set(pendingChanges.map(c => c.recordId));
        const changedRows = excelData.filter(r => changedRecordIds.has(r.id));
        const hasValidChanges = changedRows.some(r => !isRowInvalid(r));

        if (!hasValidChanges) {
            // Dismiss any active syncing toast if no valid changes are pending
            toast.dismiss('payroll-sync');
            return;
        }

        showToast('Unsaved edits pending sync...', 'warning', { id: 'payroll-sync', duration: 5000 });

        const timer = setTimeout(() => {
            handleSaveChanges(false);
        }, 2000);

        return () => clearTimeout(timer);
    }, [pendingChanges, isReadOnly, editingCell, excelData, isRowInvalid]);

    // Leaving for the Summary tab saves now rather than in two seconds, so the summary is
    // fetched over the edits just made. Reassigned every render to see current state.
    if (flushRef) {
        flushRef.current = () => {
            setEditingCell(null);
            setSelectedCell(null);
            if (isReadOnly || pendingChanges.length === 0) return null;
            return handleSaveChanges(false);
        };
    }





    const handleExportExcel = () => {
        if (pendingChanges.length > 0) {
            showToast('You have unsaved changes. Please save them before exporting.', 'warning');
            return;
        }

        // The sheet's own layout (see CATEGORY_LABELS): benefits, Monthly Salary, attendance,
        // the Absent/Late Deduction block, Gross Salary, then TDS, Mess Fooding, other
        // deductions, Loan and Advance - each family's Carried beside its Current - Total,
        // Net Payable and Remarks. The balances follow.
        const carried = (r, family) => Object.values(r.carried_by_family?.[family] || {})
            .reduce((sum, v) => sum + num(v), 0);
        const messKeys = (dynamicKeys.regularDeductions || []).filter(isMessFooding);
        const otherKeys = (dynamicKeys.regularDeductions || []).filter((k) => !isMessFooding(k));
        const carriedFamilies = new Set(dynamicKeys.carriedFamilies || []);
        const messCurrent = (r) => messKeys.reduce((s, k) => s + num(r.regular_deductions?.[k]), 0);
        const otherCurrent = (r) => otherKeys.reduce((s, k) => s + num(r.regular_deductions?.[k]), 0);
        const otherColumns = (carriedFamilies.has('OTHER_REGULAR') ? 1 : 0) + otherKeys.length;
        const spec = [
            ['Employee ID', (r) => r.employee_id_display || r.employee || '—'],
            ['Employee Name', (r) => r.employee_name || '—'],
            ['Department', (r) => r.employee_department || '—'],
            ['Designation', (r) => r.employee_designation || '—'],
            ['Salary Location', (r) => r.employee_payroll_location || '—'],
            ['Joining Date', (r) => r.employee_joining_date || '—'],
            ...dynamicKeys.allowances.map(k => [`Benefit: ${k}`, (r) => num(r.allowances?.[k])]),
            ...dynamicKeys.overtime.map(k => [`Benefit: ${k} (OT)`, (r) => num(r.overtime?.[k])]),
            ...dynamicKeys.bonuses.map(k => [`Benefit: ${k} (Bonus)`, (r) => num(r.bonuses?.[k])]),
            ['Total Benefits', (r) => num(r.total_allowances)],
            ['Monthly Salary', (r) => num(r.base_salary)],
            ['Total Days', (r) => r.total_days_in_the_month ?? 0],
            ['Work Days', (r) => r.total_working_days ?? 0],
            ['Unrecorded Days', (r) => r.days_unrecorded ?? 0],
            ['Present', (r) => r.days_present ?? 0],
            ['Half Day', (r) => r.days_half_day ?? 0],
            ['Absent Days', (r) => r.days_absent ?? 0],
            ['Late Days', (r) => r.days_late ?? 0],
            ['On Leave', (r) => r.days_on_leave ?? 0],
            ['Holidays', (r) => (r.weekly_holidays ?? 0) + (r.special_holidays ?? 0)],
            ['Unpaid Days', (r) => r.unpaid_days ?? 0],
            ...dynamicKeys.attendanceDeductions.map(k => [`Absent/Late Deduction: ${k}`,
                (r) => num(r.attendance_deductions?.[k]) || num(r.unpaid_attendance?.[k])]),
            ['Gross Salary', (r) => num(r.total_income)],
            ...(carriedFamilies.has('ATTENDANCE') ? [['Attendance: Carried', (r) => carried(r, 'ATTENDANCE')]] : []),
            ['TDS: Carried', (r) => carried(r, 'TAX')],
            ['TDS: Current', (r) => sumValues(r.tax_deductions)],
            ['TDS: Total', (r) => carried(r, 'TAX') + sumValues(r.tax_deductions)],
            ['Mess Fooding: Carried', (r) => carried(r, 'MESS')],
            ['Mess Fooding: Current', messCurrent],
            ['Mess Fooding: Total', (r) => carried(r, 'MESS') + messCurrent(r)],
            ...(carriedFamilies.has('OTHER_REGULAR') ? [['Other Deductions: Carried', (r) => carried(r, 'OTHER_REGULAR')]] : []),
            ...otherKeys.map(k => [`Other Deductions: ${k}`, (r) => num(r.regular_deductions?.[k])]),
            ...(otherColumns > 1 ? [['Other Deductions: Total', (r) => carried(r, 'OTHER_REGULAR') + otherCurrent(r)]] : []),
            ['Loan: Carried', (r) => carried(r, 'LOAN')],
            ...dynamicKeys.loanDeductions.map(k => [`Loan: Current — ${k}`, (r) => num(r.loan_deductions?.[k])]),
            ...(dynamicKeys.loanDeductions.length ? [['Loan: Total', (r) => carried(r, 'LOAN') + sumValues(r.loan_deductions)]] : []),
            ['Advance: Carried', (r) => carried(r, 'ADVANCE')],
            ['Advance: Current', (r) => sumValues(r.advance_deductions)],
            ['Advance: Total', (r) => carried(r, 'ADVANCE') + sumValues(r.advance_deductions)],
            ...(carriedFamilies.has('UNCLASSIFIED') ? [['Other Arrears: Carried', (r) => carried(r, 'UNCLASSIFIED')]] : []),
            ['Total', (r) => num(r.total)],
            ['Net Payable', (r) => num(r.net_salary)],
            ['Remarks', (r) => r.remarks || '—'],
            ...dynamicKeys.outstandingDeductionsCurrentMonth.map(k => [`Carried to Next Period: ${k.replace(/^Outstanding /, '')}`,
                (r) => num(carriedToNextPeriod(r)[k])]),
            ...dynamicKeys.arrearsOwed.map(k => [`Owed Coming In: ${k.replace(/^Outstanding /, '')}`,
                (r) => num(r.arrears_owed_at_period_start?.[k])]),
            ['Is Paid', (r) => (r.is_paid ? 'Yes' : 'No')],
            ['Payment Date', (r) => r.payment_date || '—'],
        ];
        const headers = spec.map(([header]) => header);
        const rows = filteredRecords.map((r) => spec.map(([, read]) => read(r)));

        const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Payroll Sheet');
        XLSX.writeFile(workbook, `payroll_sheet_${runDetails?.run_name?.replace(/\s+/g, '_') || requestId}.xlsx`);
    };

    const fallbackUrl = `/payroll/payroll-run-management/${requestId}?company_id=${companyId}`;

    if (permissionsLoading || pageLoading) {
        return <LoadingComponent />;
    }

    return (
        <>

                <PayrollSyncIssuesBanner
                    payrollRunId={requestId}
                    runStatus={runDetails?.status}
                    canRecalculate={Boolean(runDetails?.can_recalculate)}
                    onLoaded={setSyncIssues}
                    onRecalculated={() => loadData(false)}
                    refreshKey={`${runDetails?.status}-${syncRefreshKey}`}
                />
                <EmergencyRecordsBanner payrollRunId={requestId} refreshKey={runDetails?.status} />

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
                    @keyframes spin {
                        to { transform: rotate(360deg); }
                    }
                    .animate-spin {
                        animation: spin 2s linear infinite;
                    }
                    @keyframes rowFlash {
                        0% { background-color: rgba(220, 53, 69, 0.2) !important; }
                        50% { background-color: rgba(220, 53, 69, 0.35) !important; }
                        100% { background-color: transparent; }
                    }
                    .row-flash-highlight td {
                        animation: rowFlash 1.5s ease-in-out;
                    }
                    .paid-row-disabled td {
                        background-color: #f8fafc !important;
                        opacity: 0.9;
                    }
                    .paid-row-disabled td.static-cell {
                        background-color: #f1f5f9 !important;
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
                        -webkit-font-smoothing: antialiased;
                        -moz-osx-font-smoothing: grayscale;
                        text-rendering: optimizeLegibility;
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
                    .excel-table th {
                        position: sticky;
                        top: 0;
                        background-color: #f8f9fa !important;
                        color: #343a40 !important;
                        font-weight: 600;
                        text-align: center;
                        border-top: 1px solid #dee2e6 !important;
                        border-bottom: 2px solid #dee2e6 !important;
                        border-right: 1px solid #dee2e6 !important;
                        padding: 10px 12px;
                        white-space: nowrap;
                        z-index: 10;
                    }
                    /* Excel-style column hiding: eye button on header hover, double-line unhide marker */
                    /* Reserve a gutter on the right so the eye never sits on the header text */
                    .excel-table thead tr th.th-hideable.th-hideable {
                        padding-right: 42px !important;
                    }
                    /* Freeze (pin) button sits left of the eye; stays visible while frozen */
                    .excel-table th .col-freeze-btn {
                        position: absolute;
                        top: 50%;
                        right: 22px;
                        transform: translateY(-50%);
                        opacity: 0;
                        border: 0;
                        background: transparent;
                        padding: 0 2px;
                        line-height: 1;
                        color: #6c757d;
                        cursor: pointer;
                        transition: opacity 0.12s;
                    }
                    .excel-table th:hover .col-freeze-btn,
                    .excel-table th .col-freeze-btn.is-frozen {
                        opacity: 1;
                    }
                    .excel-table th .col-freeze-btn.is-frozen,
                    .excel-table th .col-freeze-btn:hover {
                        color: #0d6efd;
                    }
                    .excel-table th .col-hide-btn {
                        position: absolute;
                        top: 50%;
                        right: 4px;
                        transform: translateY(-50%);
                        opacity: 0;
                        border: 0;
                        background: transparent;
                        padding: 0 2px;
                        line-height: 1;
                        color: #6c757d;
                        cursor: pointer;
                        transition: opacity 0.12s;
                    }
                    .excel-table th:hover .col-hide-btn {
                        opacity: 1;
                    }
                    .excel-table th .col-hide-btn:hover {
                        color: #dc3545;
                    }
                    .excel-table th .col-unhide-marker {
                        position: absolute;
                        top: 0;
                        bottom: 0;
                        width: 6px;
                        padding: 0;
                        border: 0;
                        background: transparent;
                        cursor: pointer;
                        z-index: 1;
                    }
                    .excel-table th .col-unhide-marker.before {
                        left: 0;
                        border-left: 3px double #0d6efd;
                    }
                    .excel-table th .col-unhide-marker.after {
                        right: 0;
                        border-right: 3px double #0d6efd;
                    }
                    .excel-table th .col-unhide-marker:hover {
                        background: rgba(13, 110, 253, 0.15);
                    }
                    /* Top section accent borders and pastel tints for logical category grouping */
                    .excel-table th.hdr-frozen_info,
                    .excel-table th.hdr-info {
                        border-top: 3px solid #64748b !important;
                        background-color: #f8fafc !important;
                        color: #475569 !important;
                    }
                    .excel-table th.hdr-attendance {
                        border-top: 3px solid #3b82f6 !important;
                        background-color: #f0f7ff !important; /* Soft Blue */
                        color: #1d4ed8 !important;
                    }
                    .excel-table th.hdr-leave {
                        border-top: 3px solid #06b6d4 !important;
                        background-color: #ecfeff !important; /* Soft Teal */
                        color: #0891b2 !important;
                    }
                    .excel-table th.hdr-allowance,
                    .excel-table th.hdr-gross_pay,
                    .excel-table th.hdr-base_salary {
                        border-top: 3px solid #10b981 !important;
                        background-color: #f0fdf4 !important; /* Soft Green */
                        color: #047857 !important;
                    }
                    .excel-table th.hdr-ded_attendance,
                    .excel-table th.hdr-ded_tax,
                    .excel-table th.hdr-ded_mess,
                    .excel-table th.hdr-ded_loan,
                    .excel-table th.hdr-ded_advance,
                    .excel-table th.hdr-ded_unclassified,
                    .excel-table th.hdr-attendance_deductions, 
                    .excel-table th.hdr-other_deductions, 
                    .excel-table th.hdr-total_deductions {
                        border-top: 3px solid #ef4444 !important;
                        background-color: #fef2f2 !important; /* Soft Red */
                        color: #b91c1c !important;
                    }
                    .excel-table th.hdr-total_income {
                        border-top: 3px solid #6366f1 !important;
                        background-color: #eef2ff !important; /* Soft Indigo */
                        color: #4338ca !important;
                    }
                    .excel-table th.hdr-net_wages {
                        border-top: 3px solid #8b5cf6 !important;
                        background-color: #f5f3ff !important; /* Soft Purple */
                        color: #6d28d9 !important;
                    }
                    .excel-table th.hdr-arrears_owed,
                    .excel-table th.hdr-outstanding_this_month, 
                    .excel-table th.hdr-outstanding_items, 
                    .excel-table th.hdr-line_items, 
                    .excel-table th.hdr-disbursed, 
                    .excel-table th.hdr-remarks,
                    .excel-table th.hdr-summary {
                        border-top: 3px solid #f59e0b !important;
                        background-color: #fffbeb !important; /* Soft Amber */
                        color: #b45309 !important;
                    }
                    /* Remove top category border from sub-headers in Row 2 */
                    .excel-table thead tr:nth-child(2) th {
                        border-top: 1px solid #dee2e6 !important;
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
                        background-color: #f1f5f9 !important;
                        color: #475569;
                    }
                    .excel-table tr:hover td {
                        background-color: #f8f9fa;
                    }
                    /* Sticky first columns */
                    .sticky-td-1 {
                        position: sticky !important;
                        left: 0 !important;
                        width: 50px !important;
                        min-width: 50px !important;
                        max-width: 50px !important;
                        background-color: #f8f9fa !important;
                        z-index: 10 !important;
                        border-right: 1px solid #dee2e6 !important;
                        will-change: transform;
                        transform: translate3d(0, 0, 0);
                    }
                    .sticky-td-2 {
                        position: sticky !important;
                        left: 50px !important;
                        width: 100px !important;
                        min-width: 100px !important;
                        max-width: 100px !important;
                        background-color: #f8f9fa !important;
                        z-index: 10 !important;
                        border-right: 1px solid #dee2e6 !important;
                        will-change: transform;
                        transform: translate3d(0, 0, 0);
                    }
                    .sticky-td-3 {
                        position: sticky !important;
                        left: 150px !important;
                        width: 220px !important;
                        min-width: 220px !important;
                        max-width: 220px !important;
                        background-color: #f8f9fa !important;
                        z-index: 10 !important;
                        border-right: 2px solid #dee2e6 !important;
                        box-shadow: 2px 0 5px rgba(0,0,0,0.04);
                        will-change: transform;
                        transform: translate3d(0, 0, 0);
                    }
                    /* Frozen Headers - Vertical Scrolling (Row 1 and Row 2) */
                    .excel-table thead tr:nth-child(1) {
                        height: 28px !important;
                    }
                    .excel-table thead tr:nth-child(1) th.row1-colspan-header {
                        height: 28px !important;
                        padding: 0 4px !important;
                        line-height: 27px !important;
                        vertical-align: middle !important;
                        box-sizing: border-box !important;
                    }
                    .excel-table thead tr:nth-child(1) th {
                        position: sticky !important;
                        top: 0 !important;
                        z-index: 100 !important;
                        will-change: transform;
                        transform: translate3d(0, 0, 0);
                    }
                    .excel-table thead tr:nth-child(2) th {
                        position: sticky !important;
                        top: 28px !important;
                        z-index: 100 !important;
                        will-change: transform;
                        transform: translate3d(0, 0, 0);
                    }
                    /* Sticky category group header in Row 1 (Employee Details) */
                    .excel-table thead tr:nth-child(1) th.sticky-hdr-group-1 {
                        position: sticky !important;
                        top: 0 !important;
                        left: 0 !important;
                        z-index: 125 !important;
                        background-color: #f8f9fa !important;
                        width: 370px !important;
                        min-width: 370px !important;
                        max-width: 370px !important;
                        border-right: 2px solid #dee2e6 !important;
                        will-change: transform;
                        transform: translate3d(0, 0, 0);
                    }
                    /* Intersection of Frozen Headers & Frozen Columns (Top-Left Corner) */
                    .excel-table thead tr:nth-child(2) th.sticky-th-1 {
                        position: sticky !important;
                        top: 28px !important;
                        left: 0 !important;
                        z-index: 120 !important;
                        background-color: #f1f3f5 !important;
                        width: 50px !important;
                        min-width: 50px !important;
                        max-width: 50px !important;
                        border-right: 1px solid #dee2e6 !important;
                        will-change: transform;
                        transform: translate3d(0, 0, 0);
                    }
                    .excel-table thead tr:nth-child(2) th.sticky-th-2 {
                        position: sticky !important;
                        top: 28px !important;
                        left: 50px !important;
                        z-index: 120 !important;
                        background-color: #f1f3f5 !important;
                        width: 100px !important;
                        min-width: 100px !important;
                        max-width: 100px !important;
                        border-right: 1px solid #dee2e6 !important;
                        will-change: transform;
                        transform: translate3d(0, 0, 0);
                    }
                    .excel-table thead tr:nth-child(2) th.sticky-th-3 {
                        position: sticky !important;
                        top: 28px !important;
                        left: 150px !important;
                        z-index: 120 !important;
                        background-color: #f1f3f5 !important;
                        width: 220px !important;
                        min-width: 220px !important;
                        max-width: 220px !important;
                        border-right: 2px solid #dee2e6 !important;
                        will-change: transform;
                        transform: translate3d(0, 0, 0);
                    }
                    .excel-table tr:hover td.sticky-td-1,
                    .excel-table tr:hover td.sticky-td-2,
                    .excel-table tr:hover td.sticky-td-3 {
                        background-color: #f1f3f5 !important;
                    }
                    /* User-frozen columns: pinned right after Employee Details. left/width are inline. */
                    .excel-table tbody td.pinned-col {
                        position: sticky !important;
                        z-index: 10 !important;
                        background-color: #f8f9fa !important;
                        will-change: transform;
                        transform: translate3d(0, 0, 0);
                    }
                    /* Read-only text is clipped to the fixed width; editable cells are not, so the fill handle stays whole */
                    .excel-table tbody td.pinned-col:not(.position-relative) {
                        overflow: hidden;
                        text-overflow: ellipsis;
                        white-space: nowrap;
                    }
                    .excel-table tbody tr:hover td.pinned-col {
                        background-color: #f1f3f5 !important;
                    }
                    /* Drag-fill tint is translucent; keep pinned cells opaque under it */
                    .excel-table tbody td.pinned-col.drag-fill-target {
                        background-color: #eef3fb !important;
                    }
                    .excel-table thead tr th.pinned-col {
                        position: sticky !important;
                        overflow: hidden;
                        text-overflow: ellipsis;
                    }
                    .excel-table thead tr:nth-child(1) th.pinned-col {
                        top: 0 !important;
                        z-index: 125 !important;
                    }
                    .excel-table thead tr:nth-child(2) th.pinned-col {
                        top: 28px !important;
                        z-index: 120 !important;
                    }
                    .excel-table .pinned-col.pinned-col-last {
                        border-right: 2px solid #dee2e6 !important;
                        box-shadow: 2px 0 5px rgba(0,0,0,0.04);
                    }

                    .excel-num-cell {
                        text-align: right;
                        font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
                        font-variant-numeric: tabular-nums !important;
                        font-weight: 600;
                        letter-spacing: -0.01em;
                    }
                    .excel-num-cell-calc {
                        text-align: right;
                        font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
                        font-variant-numeric: tabular-nums !important;
                        font-weight: 700; /* Bolder for calculations */
                        letter-spacing: -0.01em;
                    }
                    .excel-table .font-monospace {
                        font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
                        font-variant-numeric: tabular-nums !important;
                        letter-spacing: -0.01em;
                        font-weight: 600;
                    }
                    .excel-center-cell {
                        text-align: center;
                        font-weight: 600;
                    }
                    /* High-contrast premium text colors for the grid */
                    .excel-table .text-success {
                        color: #16a34a !important; /* Premium Forest Green */
                    }
                    .excel-table .text-danger {
                        color: #dc2626 !important; /* Premium Crimson Red */
                    }
                    .excel-table .text-warning {
                        color: #ea580c !important; /* Premium Amber Orange */
                    }
                    .excel-table .text-muted {
                        color: #4b5563 !important; /* Premium Slate Gray */
                    }
                    .excel-table .grid-cell-zero {
                        color: #94a3b8 !important; /* Slate-400 for clean zeros */
                        font-weight: 400 !important;
                    }
                    /* Soft background for static columns (read-only designations, leaves, etc.) to show they are read-only */
                    .excel-table td.static-cell:not(.sticky-td-1):not(.sticky-td-2):not(.sticky-td-3) {
                        background-color: #f1f5f9 !important; /* Distinct Soft Slate Gray */
                    }
                    /* Slightly deeper cool neutral background for calculated summary columns (Total Benefits, Gross Pay, Total Income, Deductions, Net Wages, etc.) */
                    .excel-table td.excel-num-cell-calc {
                        background-color: #e2e8f0 !important; /* Deeper Gray for Calculations */
                    }
                    /* Maintain proper row hover backgrounds even over static/calculated cells */
                    .excel-table tr:hover td.static-cell:not(.sticky-td-1):not(.sticky-td-2):not(.sticky-td-3) {
                        background-color: #e2e8f0 !important;
                    }
                    .excel-table tr:hover td.excel-num-cell-calc {
                        background-color: #cbd5e1 !important;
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
                        font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
                        font-variant-numeric: tabular-nums !important;
                        font-weight: 500;
                        letter-spacing: -0.01em;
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
                    .fill-handle {
                        position: absolute;
                        bottom: -3px;
                        right: -3px;
                        width: 7px;
                        height: 7px;
                        background-color: #1a73e8;
                        border: 1px solid #ffffff;
                        cursor: crosshair;
                        z-index: 12;
                        display: none;
                    }
                    .fill-handle::before {
                        content: '';
                        position: absolute;
                        top: -8px;
                        left: -8px;
                        right: -8px;
                        bottom: -8px;
                        background: transparent;
                        cursor: crosshair;
                    }
                    body.excel-dragging,
                    body.excel-dragging * {
                        cursor: crosshair !important;
                        user-select: none !important;
                    }
                    .excel-cell-selected {
                        outline: 2px solid #1a73e8 !important;
                        outline-offset: -1px;
                        z-index: 5 !important;
                    }
                    .excel-cell-selected .fill-handle {
                        display: block !important;
                    }
                    .excel-table td.drag-fill-target {
                        background-color: rgba(26, 115, 232, 0.04) !important;
                        border-left: 2px solid #1a73e8 !important;
                        border-right: 2px solid #1a73e8 !important;
                        z-index: 4 !important;
                    }
                    .excel-table td.drag-fill-target-top {
                        border-top: 2px solid #1a73e8 !important;
                    }
                    .excel-table td.drag-fill-target-bottom {
                        border-bottom: 2px solid #1a73e8 !important;
                    }
                    /* Prevent child input borders from covering the parent's solid drag outline */
                    .excel-table td.drag-fill-target input {
                        border-left-color: transparent !important;
                        border-right-color: transparent !important;
                        background-color: transparent !important;
                    }
                    .excel-table td.drag-fill-target-top input {
                        border-top-color: transparent !important;
                    }
                    .excel-table td.drag-fill-target-bottom input {
                        border-bottom-color: transparent !important;
                    }
                    .excel-table td.drag-fill-target input:focus {
                        box-shadow: none !important;
                    }
                    .drag-fill-tooltip-floating {
                        position: absolute;
                        background: #ffffff;
                        border: 1px solid #70757a;
                        border-radius: 3px;
                        padding: 1px 5px;
                        font-size: 11px;
                        font-family: sans-serif;
                        color: #202124;
                        box-shadow: 0 1px 3px rgba(60,64,67,0.3);
                        z-index: 10000;
                        pointer-events: none;
                        white-space: nowrap;
                        transform: translate(-50%, 5px);
                    }
                    /* One breakpoint, no overlap.
                       These used to be max-width 967.98px for the stacked layout and
                       min-width 768px for a 460px search — ranges that overlap between
                       768px and 967.98px. Both were !important at equal specificity, so
                       source order decided, and the 460px rule won: right through the
                       tablet range the search was pinned to a fixed 460px inside a
                       container that had already become flex-direction column with
                       align-items stretch. Two controls in one row must not change
                       layout at two different widths. */
                    @media (max-width: 991.98px) {
                        .responsive-actions-container {
                            width: 100% !important;
                            flex-direction: column !important;
                            align-items: stretch !important;
                        }
                        .responsive-action-btn {
                            width: 100% !important;
                        }
                        .responsive-search {
                            width: 100% !important;
                            max-width: 100% !important;
                        }
                        .location-filter-wrapper {
                            width: 100% !important;
                        }
                    }
                    @media (min-width: 768px) {
                        .responsive-search {
                            width: 240px !important;
                        }
                        .location-filter-wrapper {
                            width: 190px !important;
                        }
                    }
                    .excel-container::-webkit-scrollbar,
                    .custom-scrollable-container::-webkit-scrollbar {
                        width: 6px;
                        height: 6px;
                        cursor: var(--nexora-cursor-default) !important;
                    }
                    .excel-container::-webkit-scrollbar-track,
                    .custom-scrollable-container::-webkit-scrollbar-track {
                        background: rgba(0, 0, 0, 0.02);
                        border-radius: 4px;
                        cursor: var(--nexora-cursor-default) !important;
                    }
                    .excel-container::-webkit-scrollbar-thumb,
                    .custom-scrollable-container::-webkit-scrollbar-thumb {
                        background: #cbd5e1;
                        border-radius: 4px;
                        cursor: var(--nexora-cursor-default) !important;
                    }
                    .excel-container::-webkit-scrollbar-thumb:hover,
                    .custom-scrollable-container::-webkit-scrollbar-thumb:hover {
                        background: #94a3b8;
                        cursor: var(--nexora-cursor-pointer) !important;
                    }

                    /* ── Dark Mode Overrides ───────────────────────── */
                    html[data-bs-theme='dark'] {
                        --bs-excel-border: #334155;
                        --bs-excel-bg: #1e293b;
                        --bs-excel-th-bg: #0f172a;
                        --bs-excel-static-bg: #1e293b;
                        --bs-excel-calc-bg: #0f172a;
                        --bs-excel-hover-bg: #334155;
                    }
                    html[data-bs-theme='dark'] .excel-container {
                        border: 1px solid var(--bs-excel-border);
                        background: var(--bs-excel-bg);
                    }
                    html[data-bs-theme='dark'] .excel-table {
                        background-color: var(--bs-excel-bg);
                    }
                    html[data-bs-theme='dark'] .excel-table th {
                        background-color: var(--bs-excel-th-bg) !important;
                        color: #cbd5e1 !important;
                        border-top: 1px solid var(--bs-excel-border) !important;
                        border-bottom: 2px solid var(--bs-excel-border) !important;
                        border-right: 1px solid var(--bs-excel-border) !important;
                    }
                    html[data-bs-theme='dark'] .excel-table thead tr:nth-child(2) th {
                        border-top: 1px solid var(--bs-excel-border) !important;
                    }
                    html[data-bs-theme='dark'] .excel-table td {
                        border-bottom: 1px solid var(--bs-excel-border);
                        border-right: 1px solid var(--bs-excel-border);
                        color: #e2e8f0;
                    }
                    html[data-bs-theme='dark'] .excel-table td.static-cell {
                        background-color: var(--bs-excel-static-bg) !important;
                        color: #94a3b8;
                    }
                    html[data-bs-theme='dark'] .excel-table tr:hover td {
                        background-color: var(--bs-excel-hover-bg);
                    }
                    html[data-bs-theme='dark'] .excel-table tbody td.pinned-col,
                    html[data-bs-theme='dark'] .sticky-td-1,
                    html[data-bs-theme='dark'] .sticky-td-2,
                    html[data-bs-theme='dark'] .sticky-td-3 {
                        background-color: var(--bs-excel-th-bg) !important;
                        border-right: 1px solid var(--bs-excel-border) !important;
                    }
                    html[data-bs-theme='dark'] .sticky-td-3 {
                        border-right: 2px solid var(--bs-excel-border) !important;
                    }
                    html[data-bs-theme='dark'] .excel-table tbody td.pinned-col.drag-fill-target {
                        background-color: #1f2a3d !important;
                    }
                    html[data-bs-theme='dark'] .excel-table tbody td.pinned-col.pinned-col-last,
                    html[data-bs-theme='dark'] .excel-table thead tr th.pinned-col.pinned-col-last {
                        border-right: 2px solid var(--bs-excel-border) !important;
                    }
                    html[data-bs-theme='dark'] .excel-table thead tr:nth-child(1) th.sticky-hdr-group-1 {
                        background-color: var(--bs-excel-th-bg) !important;
                        border-right: 2px solid var(--bs-excel-border) !important;
                    }
                    html[data-bs-theme='dark'] .excel-table thead tr:nth-child(2) th.sticky-th-1,
                    html[data-bs-theme='dark'] .excel-table thead tr:nth-child(2) th.sticky-th-2,
                    html[data-bs-theme='dark'] .excel-table thead tr:nth-child(2) th.sticky-th-3 {
                        background-color: var(--bs-excel-th-bg) !important;
                        border-right: 1px solid var(--bs-excel-border) !important;
                    }
                    html[data-bs-theme='dark'] .excel-table thead tr:nth-child(2) th.sticky-th-3 {
                        border-right: 2px solid var(--bs-excel-border) !important;
                    }
                    html[data-bs-theme='dark'] .excel-table tbody tr:hover td.pinned-col,
                    html[data-bs-theme='dark'] .excel-table tr:hover td.sticky-td-1,
                    html[data-bs-theme='dark'] .excel-table tr:hover td.sticky-td-2,
                    html[data-bs-theme='dark'] .excel-table tr:hover td.sticky-td-3 {
                        background-color: var(--bs-excel-hover-bg) !important;
                    }
                    html[data-bs-theme='dark'] .excel-table .text-muted {
                        color: #94a3b8 !important;
                    }
                    html[data-bs-theme='dark'] .excel-table td.static-cell:not(.sticky-td-1):not(.sticky-td-2):not(.sticky-td-3) {
                        background-color: var(--bs-excel-static-bg) !important;
                    }
                    html[data-bs-theme='dark'] .excel-table td.excel-num-cell-calc {
                        background-color: var(--bs-excel-calc-bg) !important;
                    }
                    html[data-bs-theme='dark'] .excel-table tr:hover td.static-cell:not(.sticky-td-1):not(.sticky-td-2):not(.sticky-td-3) {
                        background-color: var(--bs-excel-hover-bg) !important;
                    }
                    html[data-bs-theme='dark'] .excel-table tr:hover td.excel-num-cell-calc {
                        background-color: var(--bs-excel-hover-bg) !important;
                    }
                    @media (max-width: 768px) {
                        html[data-bs-theme='dark'] .sticky-td-2,
                        html[data-bs-theme='dark'] .excel-table thead tr:nth-child(2) th.sticky-th-2 {
                            border-right: 2px solid var(--bs-excel-border) !important;
                        }
                        html[data-bs-theme='dark'] .sticky-td-3,
                        html[data-bs-theme='dark'] .excel-table thead tr:nth-child(2) th.sticky-th-3 {
                            border-right: 1px solid var(--bs-excel-border) !important;
                        }
                    }
                    html[data-bs-theme='dark'] .excel-input {
                        border: 1px solid var(--bs-excel-border); 
                        background-color: var(--bs-excel-bg);
                        color: #e2e8f0;
                    }
                    html[data-bs-theme='dark'] .excel-input:hover:not(:disabled) {
                        border-color: #475569;
                        background-color: #1e293b;
                    }
                    html[data-bs-theme='dark'] .excel-input:focus:not(:disabled) {
                        background-color: var(--bs-excel-bg) !important;
                        border-color: #3b82f6;
                        box-shadow: inset 0 0 0 1px #3b82f6, 0 0 0 2px rgba(59, 130, 246, 0.25) !important;
                    }
                    html[data-bs-theme='dark'] .excel-input-edited {
                        background-color: rgba(245, 158, 11, 0.15) !important;
                        border-color: #f59e0b !important;
                    }
                    html[data-bs-theme='dark'] .excel-input-error {
                        background-color: rgba(239, 68, 68, 0.15) !important;
                        border: 1px solid #ef4444 !important;
                        color: #f87171 !important;
                    }
                    html[data-bs-theme='dark'] .fill-handle {
                        border: 1px solid var(--bs-excel-bg);
                    }
                    html[data-bs-theme='dark'] .drag-fill-tooltip-floating {
                        background: var(--bs-excel-bg);
                        border: 1px solid var(--bs-excel-border);
                        color: #e2e8f0;
                    }
                    html[data-bs-theme='dark'] .paid-row-disabled td {
                        background-color: #1e293b !important;
                        opacity: 0.75;
                    }
                    html[data-bs-theme='dark'] .paid-row-disabled td.static-cell {
                        background-color: #0f172a !important;
                    }

                    /* Category Headers Overrides */
                    html[data-bs-theme='dark'] .excel-table th.hdr-frozen_info,
                    html[data-bs-theme='dark'] .excel-table th.hdr-info {
                        background-color: #1e293b !important;
                        color: #cbd5e1 !important;
                    }
                    html[data-bs-theme='dark'] .excel-table th.hdr-attendance {
                        background-color: #172554 !important;
                        color: #60a5fa !important;
                    }
                    html[data-bs-theme='dark'] .excel-table th.hdr-leave {
                        background-color: #083344 !important;
                        color: #22d3ee !important;
                    }
                    html[data-bs-theme='dark'] .excel-table th.hdr-allowance,
                    html[data-bs-theme='dark'] .excel-table th.hdr-gross_pay,
                    html[data-bs-theme='dark'] .excel-table th.hdr-base_salary {
                        background-color: #064e3b !important;
                        color: #34d399 !important;
                    }
                    html[data-bs-theme='dark'] .excel-table th.hdr-ded_attendance,
                    html[data-bs-theme='dark'] .excel-table th.hdr-ded_tax,
                    html[data-bs-theme='dark'] .excel-table th.hdr-ded_mess,
                    html[data-bs-theme='dark'] .excel-table th.hdr-ded_loan,
                    html[data-bs-theme='dark'] .excel-table th.hdr-ded_advance,
                    html[data-bs-theme='dark'] .excel-table th.hdr-ded_unclassified,
                    html[data-bs-theme='dark'] .excel-table th.hdr-attendance_deductions, 
                    html[data-bs-theme='dark'] .excel-table th.hdr-other_deductions, 
                    html[data-bs-theme='dark'] .excel-table th.hdr-total_deductions {
                        background-color: #450a0a !important;
                        color: #f87171 !important;
                    }
                    html[data-bs-theme='dark'] .excel-table th.hdr-total_income {
                        background-color: #1e1b4b !important;
                        color: #818cf8 !important;
                    }
                    html[data-bs-theme='dark'] .excel-table th.hdr-net_wages {
                        background-color: #2e1065 !important;
                        color: #a78bfa !important;
                    }
                    html[data-bs-theme='dark'] .excel-table th.hdr-arrears_owed,
                    html[data-bs-theme='dark'] .excel-table th.hdr-outstanding_this_month, 
                    html[data-bs-theme='dark'] .excel-table th.hdr-outstanding_items, 
                    html[data-bs-theme='dark'] .excel-table th.hdr-line_items, 
                    html[data-bs-theme='dark'] .excel-table th.hdr-disbursed, 
                    html[data-bs-theme='dark'] .excel-table th.hdr-remarks,
                    html[data-bs-theme='dark'] .excel-table th.hdr-summary {
                        background-color: #451a03 !important;
                        color: #fbbf24 !important;
                    }

                    /* Excel Action Buttons styling */
                    .excel-action-btn {
                        font-size: 11px;
                        font-weight: 500;
                        border-radius: 12px;
                        padding: 3px 8px;
                        border: none;
                        display: inline-flex;
                        align-items: center;
                        gap: 4px;
                        cursor: pointer;
                        transition: all 0.2s ease;
                        background-color: rgba(26, 115, 232, 0.08) !important;
                        color: #1a73e8 !important;
                    }
                    .excel-action-btn:hover {
                        background-color: rgba(26, 115, 232, 0.15) !important;
                        transform: translateY(-0.5px);
                    }
                    html[data-bs-theme='dark'] .excel-action-btn {
                        background-color: rgba(96, 165, 250, 0.15) !important;
                        color: #60a5fa !important;
                    }
                    html[data-bs-theme='dark'] .excel-action-btn:hover {
                        background-color: rgba(96, 165, 250, 0.25) !important;
                    }

                    .excel-outstanding-btn {
                        font-size: 10px;
                        font-weight: 500;
                        border-radius: 12px;
                        padding: 3px 8px;
                        border: none;
                        display: inline-flex;
                        align-items: center;
                        gap: 4px;
                        cursor: pointer;
                        transition: all 0.2s ease;
                        background-color: rgba(220, 53, 69, 0.08) !important;
                        color: #dc3545 !important;
                    }
                    .excel-outstanding-btn:hover {
                        background-color: rgba(220, 53, 69, 0.15) !important;
                        transform: translateY(-0.5px);
                    }
                    html[data-bs-theme='dark'] .excel-outstanding-btn {
                        background-color: rgba(248, 113, 113, 0.15) !important;
                        color: #f87171 !important;
                    }
                    html[data-bs-theme='dark'] .excel-outstanding-btn:hover {
                        background-color: rgba(248, 113, 113, 0.25) !important;
                    }

                    /* Outline Buttons Overrides (Back, Undo, Redo, etc.) */
                    .btn-outline-secondary:not(:disabled) {
                        border-color: #7c3aed !important;
                        color: #7c3aed !important;
                        background-color: transparent !important;
                    }
                    .btn-outline-secondary:not(:disabled):hover {
                        background-color: rgba(124, 58, 237, 0.08) !important;
                        border-color: #6d28d9 !important;
                        color: #6d28d9 !important;
                    }
                    .btn-outline-secondary:disabled,
                    .btn-outline-secondary.disabled {
                        opacity: 0.35 !important;
                        border-color: #cbd5e1 !important;
                        color: #94a3b8 !important;
                        background-color: transparent !important;
                        cursor: not-allowed !important;
                    }
                    
                    html[data-bs-theme='dark'] .btn-outline-secondary:not(:disabled) {
                        border-color: #7c3aed !important;
                        color: #a78bfa !important;
                        background-color: transparent !important;
                    }
                    html[data-bs-theme='dark'] .btn-outline-secondary:not(:disabled):hover {
                        background-color: rgba(124, 58, 237, 0.15) !important;
                        border-color: #a78bfa !important;
                        color: #c084fc !important;
                    }
                    html[data-bs-theme='dark'] .btn-outline-secondary:disabled,
                    html[data-bs-theme='dark'] .btn-outline-secondary.disabled {
                        opacity: 0.25 !important;
                        border-color: #334155 !important;
                        color: #64748b !important;
                        background-color: transparent !important;
                        cursor: not-allowed !important;
                    }

                `}</style>

                <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
                    <div className="d-flex align-items-center gap-3">
                        <BackButton fallbackUrl={fallbackUrl} onClick={handleBackClick} />
                        <div>
                            <h5 className="mb-1 fw-bold">Payroll Record Sheet</h5>
                            <small className="text-muted">
                                {runDetails?.run_name} | {runDetails?.company_name} | {records.length} Employees
                            </small>
                        </div>
                    </div>

                    {/* Fixed geometry, deliberately.
                        Every control below is *always rendered* and disabled when it does
                        not apply, and each sits in a slot with a reserved width. The old
                        row unmounted controls as async data landed — the location filter
                        appeared once `excelData` produced a second location, the
                        Disbursement dropdown once `runDetails` said APPROVED, undo/redo
                        once permissions resolved — and swapped a "Bulk Update" button for
                        a wider "Export to Excel" one. Every one of those changed the row's
                        width, and because the row was `justify-content-end` the change
                        reflowed every sibling leftward. Reserving the space is what stops
                        the toolbar moving; disabling rather than hiding is also what tells
                        somebody *why* a control is unavailable. */}
                    {/* `ms-auto` pushes the whole cluster right; the items inside stay
                        left-aligned. The row used to be `justify-content-end`, where any
                        control changing width re-anchored every sibling to its left.
                        Right-aligning the block instead of its contents keeps each
                        control's position independent of its neighbours' widths. */}
                    <div className="d-flex align-items-center flex-wrap gap-2 ms-auto responsive-actions-container">
                        <div className="d-flex align-items-center gap-1 me-1">
                            <button
                                type="button"
                                className="btn btn-sm btn-outline-secondary p-1.5 d-flex align-items-center justify-content-center"
                                onClick={handleUndo}
                                disabled={isReadOnly || historyIndex <= 0}
                                title="Undo (Ctrl+Z)"
                            >
                                <IconifyIcon icon="solar:undo-left-round-broken" className="fs-16" />
                            </button>
                            <button
                                type="button"
                                className="btn btn-sm btn-outline-secondary p-1.5 d-flex align-items-center justify-content-center"
                                onClick={handleRedo}
                                disabled={isReadOnly || historyIndex >= history.length - 1}
                                title="Redo (Ctrl+Y)"
                            >
                                <IconifyIcon icon="solar:undo-right-round-broken" className="fs-16" />
                            </button>
                        </div>
                        <TableSearch
                            placeholder="Search employee, ID..."
                            value={searchQuery}
                            onChange={(val) => setSearchQuery(val)}
                            disabled={isCalculating}
                            className="responsive-search"
                        />

                        {uniqueLocations.length > 1 && (
                            <div className="location-filter-wrapper flex-shrink-0">
                                <UniversalSearchableDropdown
                                    name="location_filter"
                                    size="sm"
                                    options={uniqueLocations}
                                    value={selectedLocation}
                                    onChange={(e) => setSelectedLocation(e.target.value)}
                                    disabled={isCalculating}
                                    placeholder="All Locations"
                                    showIcon={false}
                                    isClearable
                                    style={{ minHeight: '32px' }}
                                />
                            </div>
                        )}

                        <div className="flex-shrink-0">
                            <PayrollGroupFilter
                                groups={payrollGroups}
                                value={selectedGroups}
                                onChange={setSelectedGroups}
                            />
                        </div>

                        {/* Fixed label so the toolbar keeps its geometry; the variant flags hidden columns. */}
                        <Dropdown autoClose="outside" align="end" className="flex-shrink-0">
                            <Dropdown.Toggle
                                variant={hiddenColumnCount > 0 ? 'primary' : 'outline-secondary'}
                                size="sm"
                                title={[
                                    hiddenColumnCount > 0 ? `${hiddenColumnCount} column(s) hidden` : '',
                                    frozenColumnCount > 0 ? `${frozenColumnCount} column(s) frozen` : ''
                                ].filter(Boolean).join(', ') || 'Show, hide or freeze columns'}
                            >
                                <IconifyIcon icon="solar:eye-closed-broken" className="me-1" />
                                Columns
                            </Dropdown.Toggle>
                            <Dropdown.Menu style={{ minWidth: '280px', maxHeight: '420px', overflowY: 'auto' }}>
                                <div className="d-flex justify-content-between align-items-center px-3 pb-2 border-bottom">
                                    <small className="text-muted fw-medium">
                                        Show columns{hiddenColumnCount > 0 ? ` (${hiddenColumnCount} hidden)` : ''}
                                    </small>
                                    <button
                                        type="button"
                                        className="btn btn-link btn-sm p-0"
                                        disabled={hiddenColumnCount === 0}
                                        onClick={() => updateHiddenColumns([])}
                                    >
                                        Show all
                                    </button>
                                </div>
                                <div className="d-flex justify-content-between align-items-center px-3 py-2 border-bottom">
                                    <small className="text-muted fw-medium">
                                        <IconifyIcon icon="solar:pin-broken" className="me-1" />
                                        Freeze columns{frozenColumnCount > 0 ? ` (${frozenColumnCount} frozen)` : ''}
                                    </small>
                                    <button
                                        type="button"
                                        className="btn btn-link btn-sm p-0"
                                        disabled={frozenColumns.length === 0}
                                        onClick={() => updateFrozenColumns([])}
                                    >
                                        Unfreeze all
                                    </button>
                                </div>
                                {columnPickerGroups.map((group, gIdx) => (
                                    <div key={`${group.label}-${gIdx}`} className="px-3 pt-2">
                                        <div className="text-uppercase text-muted fw-semibold mb-1" style={{ fontSize: '10px', letterSpacing: '0.05em' }}>
                                            {group.label}
                                        </div>
                                        {group.columns.map((col) => {
                                            const isFrozen = frozenColumns.includes(col.key);
                                            return (
                                                <div key={col.key} className="d-flex align-items-center justify-content-between gap-2 mb-1">
                                                    <Form.Check
                                                        type="checkbox"
                                                        id={`sheet-col-${col.key}`}
                                                        label={col.header}
                                                        checked={!hiddenColumns.includes(col.key)}
                                                        onChange={() => toggleColumn(col.key)}
                                                        className="small mb-0"
                                                    />
                                                    <button
                                                        type="button"
                                                        className={`btn btn-link btn-sm p-0 lh-1 flex-shrink-0 ${isFrozen ? 'text-primary' : 'text-muted'}`}
                                                        onClick={() => toggleFreeze(col.key)}
                                                        title={isFrozen ? 'Unfreeze column' : 'Freeze column'}
                                                        aria-pressed={isFrozen}
                                                    >
                                                        <IconifyIcon icon={isFrozen ? 'solar:pin-bold' : 'solar:pin-broken'} width="14" height="14" />
                                                    </button>
                                                </div>
                                            );
                                        })}
                                    </div>
                                ))}
                            </Dropdown.Menu>
                        </Dropdown>

                        {canAddEmployees && (
                            <AppButton
                                variant="outline-primary"
                                size="sm"
                                onClick={addEmployeesModal.show}
                                icon="solar:user-plus-broken"
                                disabled={isCalculating}
                                className="responsive-action-btn"
                            >
                                Add Employees
                            </AppButton>
                        )}

                        {canBulkUpload && (
                            <AppButton
                                variant="outline-secondary"
                                size="sm"
                                onClick={() => setShowBulkHistory(true)}
                                icon="solar:clock-circle-broken"
                                className="responsive-action-btn"
                            >
                                Upload History
                            </AppButton>
                        )}

                        {runDetails?.can_edit && canBulkUpload ? (
                            <AppButton
                                variant="primary"
                                size="sm"
                                onClick={() => setShowBulkModal(true)}
                                icon="solar:upload-broken"
                                disabled={isCalculating}
                                className="responsive-action-btn"
                            >
                                Bulk Update
                            </AppButton>
                        ) : (
                            can.export !== false && can.bulkUpload && (
                                <AppButton
                                    variant="success"
                                    size="sm"
                                    onClick={handleExportExcel}
                                    icon="solar:file-check-broken"
                                    disabled={isCalculating}
                                    className="responsive-action-btn"
                                >
                                    Export to Excel
                                </AppButton>
                            )
                        )}
                        {/* One control, not three.
                            The old row put "Select All Unpaid in {selectedLocation}",
                            "Deselect All (n)" and "Disburse Selected" side by side, and
                            AppButton forces `text-nowrap` at a fixed 32px height — so a
                            location named anything longer than a word pushed the toolbar off
                            its own card with no way to wrap or shrink. The selection actions
                            belong together anyway: they are three verbs on one noun.

                            The count stays in the label, but the toggle now has a fixed
                            `minWidth` wide enough for it. Unconstrained, "Disbursement"
                            → "Disbursement (17)" re-measured the button on every tick of
                            a checkbox, and in a right-anchored row that width change
                            shoved every sibling — the "jumps with different selections"
                            symptom. Inside a fixed box the text changes and nothing
                            moves; tabular figures stop the digits themselves jittering. */}
                        <RichActionDropdown
                            label={selectedEmployeesForDisbursement.length > 0
                                ? `Disbursement (${selectedEmployeesForDisbursement.length})`
                                : 'Disbursement'}
                            icon="solar:card-send-broken"
                            variant={selectedEmployeesForDisbursement.length > 0
                                ? 'primary' : 'outline-primary'}
                            disabled={isCalculating || !canDisburse}
                            className="responsive-action-btn"
                            style={{ minWidth: 215, fontVariantNumeric: 'tabular-nums' }}
                            items={[
                                {
                                    label: 'Disburse Selected',
                                    subtitle: selectedEmployeesForDisbursement.length > 0
                                        ? `Pay ${selectedEmployeesForDisbursement.length} employee(s) on the Disbursement page`
                                        : 'Select someone first',
                                    icon: 'solar:card-send-broken',
                                    iconVariant: 'primary',
                                    onClick: () => openDisbursement(true),
                                    disabled: selectedEmployeesForDisbursement.length === 0,
                                    disabledReason: 'Nobody is selected yet.',
                                },
                                {
                                    label: 'Open Payroll Disbursement',
                                    subtitle: 'Pay, part-pay or hold salaries for this run',
                                    icon: 'solar:arrow-right-up-broken',
                                    iconVariant: 'info',
                                    onClick: () => openDisbursement(false),
                                },
                                {
                                    label: selectedLocation
                                        ? `Select All Unpaid in ${selectedLocation}`
                                        : 'Select All Unpaid',
                                    subtitle: 'Everyone in this run still awaiting payment',
                                    icon: 'solar:check-square-broken',
                                    iconVariant: 'success',
                                    onClick: handleSelectAllUnpaidForDisbursement,
                                    disabled: isDisbursing,
                                },
                                {
                                    label: `Deselect All (${selectedEmployeesForDisbursement.length})`,
                                    subtitle: 'Clear the current selection',
                                    icon: 'solar:close-square-broken',
                                    iconVariant: 'warning',
                                    onClick: handleDeselectAllForDisbursement,
                                    visible: selectedEmployeesForDisbursement.length > 0,
                                    disabled: isDisbursing,
                                },
                            ]}
                        />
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
                                        const stickyClass = grp.stickyClass || '';
                                        const pinnedClass = grp.pinned
                                            ? `pinned-col ${grp.pinned.isLast ? 'pinned-col-last' : ''}`
                                            : '';
                                        const pinnedStyle = grp.pinned
                                            ? { left: grp.pinned.left, width: grp.pinned.width, minWidth: grp.pinned.width, maxWidth: grp.pinned.width }
                                            : null;
                                        return (
                                            <th
                                                key={`cat-${idx}`}
                                                colSpan={grp.colSpan}
                                                rowSpan={grp.rowSpan}
                                                className={`hdr-${grp.category} ${stickyClass} ${pinnedClass} text-center fw-bold ${grp.rowSpan === 2 ? 'row1-rowspan-header' : 'row1-colspan-header'} ${grp.colKey && !LOCKED_COLUMN_CATEGORIES.includes(grp.category) ? 'th-hideable' : ''}`}
                                                title={grp.pinned ? grp.label : undefined}
                                                style={{
                                                    borderBottom: grp.rowSpan === 2 ? '2px solid #dee2e6' : '1px solid rgba(0,0,0,0.1)',
                                                    borderRight: '1px solid #dee2e6',
                                                    fontSize: '11px',
                                                    textTransform: 'uppercase',
                                                    letterSpacing: '0.05em',
                                                    padding: grp.rowSpan === 2 ? '10px 12px' : '6px 4px',
                                                    verticalAlign: 'middle',
                                                    ...pinnedStyle
                                                }}
                                            >
                                                {grp.label}
                                                {grp.colKey && renderHeaderControls(grp.colKey, grp.category)}
                                            </th>
                                        );
                                    })}
                                </tr>
                                {/* Row 2: Sub-column Header Names */}
                                <tr>
                                    {columns.filter(col => col.rowSpan !== 2).map((col, idx) => {
                                        const stickyClass = idx === 0
                                            ? 'sticky-th-1'
                                            : (idx === 1 ? 'sticky-th-2' : (idx === 2 ? 'sticky-th-3' : ''));
                                        const pinned = pinnedCellProps(col, col.minWidth ? { minWidth: col.minWidth } : undefined);
                                        return (
                                            <th
                                                key={col.key}
                                                className={`hdr-${col.category} ${stickyClass} ${pinned.className} ${LOCKED_COLUMN_CATEGORIES.includes(col.category) ? '' : 'th-hideable'}`}
                                                style={pinned.style}
                                                title={col.isPinned ? col.header : undefined}
                                            >
                                                {col.header}
                                                {renderHeaderControls(col.key, col.category)}
                                            </th>
                                        );
                                    })}
                                </tr>
                            </thead>
                            <tbody>
                                {(!isCalculating && filteredRecords.length > 0) ? (
                                    filteredRecords.map((r, index) => {
                                        const rowError = getRowValidationError(r);
                                        const hasRowWarning = rowError !== null;
                                        const rowNotice = rowError ? null : getRowWarning(r);
                                        const empId = r.employee_id_display || r.employee;
                                        const isRowPaid = r.is_paid === true || employeeDisbursementStatus?.[empId] === true;
                                        const isRowReadOnly = isReadOnly || isRowPaid;

                                        return (
                                            <tr key={r.id} id={`row-${r.id}`} title={rowError || rowNotice || ''} className={isRowPaid ? 'paid-row-disabled' : ''}>
                                                {columns.map((col, colIdx) => {
                                                    const stickyTdClass = colIdx === 0
                                                        ? 'sticky-td-1'
                                                        : (colIdx === 1 ? 'sticky-td-2' : (colIdx === 2 ? 'sticky-td-3' : ''));
                                                    const pinned = pinnedCellProps(col, col.minWidth ? { minWidth: col.minWidth } : undefined);

                                                    if (col.isStatic || col.isStaticFor?.(r)) {
                                                        return (
                                                            <td
                                                                key={col.key}
                                                                className={`${col.alignClass || ''} ${stickyTdClass} ${pinned.className}`}
                                                                style={pinned.style}
                                                                data-record-id={r.id}
                                                                data-field={col.field}
                                                                data-subkey={col.subkey || ''}
                                                            >
                                                                {col.renderCell
                                                                    ? col.renderCell(r, {
                                                                        hasRowWarning,
                                                                        rowError,
                                                                        rowNotice,
                                                                        index,
                                                                        formatOvertimeHours,
                                                                        handleShowOutstandingItems,
                                                                        handleShowLineItems,
                                                                        employeeDisbursementStatus,
                                                                        selectedEmployeesForDisbursement,
                                                                        handleDisbursementCheckbox,
                                                                        isDisbursing,
                                                                        isRowReadOnly
                                                                    })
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
                                                            ? (value === undefined || value === null || value === '' ? 0 : parseFloat(value))
                                                            : formatInputValue(value))
                                                        : (value || '');

                                                    const isEdited = pendingChanges.some(c =>
                                                        c.recordId === r.id &&
                                                        c.field === col.field &&
                                                        c.subkey === col.subkey
                                                    );
                                                    const inputClass = `excel-input ${col.inputClass || ''} ${isEdited ? 'excel-input-edited' : ''} ${isFieldInvalid ? 'excel-input-error' : ''}`;

                                                    const cellTitle = col.isDayField
                                                        ? (isInvalid
                                                            ? `Invalid: Input cannot exceed total days (${totalDays})`
                                                            : getDaysStatusTooltip(r))
                                                        : '';

                                                    const isEditing = editingCell && editingCell.recordId === r.id && editingCell.field === col.field && editingCell.subkey === col.subkey;
                                                    const isSelected = (selectedCell && selectedCell.recordId === r.id && selectedCell.field === col.field && selectedCell.subkey === col.subkey) || isEditing;
                                                    const dragRange = isCellInDragRange(r.id, col.field, col.subkey);

                                                    const cellClass = `
                                                            ${col.inputClass?.includes('center') ? 'excel-center-cell' : 'excel-num-cell'}
                                                            ${stickyTdClass}
                                                            ${pinned.className}
                                                            position-relative
                                                            ${isSelected ? 'excel-cell-selected' : ''}
                                                            ${dragRange?.inRange ? 'drag-fill-target' : ''}
                                                            ${dragRange?.isTop ? 'drag-fill-target-top' : ''}
                                                            ${dragRange?.isBottom ? 'drag-fill-target-bottom' : ''}
                                                        `.replace(/\s+/g, ' ').trim();

                                                    const numericVal = parseFloat(value);
                                                    const isZero = value !== undefined && value !== null && value !== '' && !isNaN(numericVal) && numericVal === 0;

                                                    const baseColorClass = col.inputClass?.split(' ').find(cls => cls.startsWith('text-')) || 'text-body';
                                                    const colorClass = isZero
                                                        ? 'grid-cell-zero'
                                                        : `${baseColorClass} fw-semibold`;

                                                    return (
                                                        <td
                                                            key={col.key}
                                                            className={cellClass}
                                                            style={pinned.style}
                                                            title={cellTitle}
                                                            data-record-id={r.id}
                                                            data-field={col.field}
                                                            data-subkey={col.subkey || ''}
                                                        >
                                                            {isEditing ? (
                                                                <input
                                                                    type={col.inputType}
                                                                    className={inputClass}
                                                                    value={value === undefined || value === null || value === '' ? '' : value}
                                                                    disabled={isRowReadOnly}
                                                                    autoFocus
                                                                    onBlur={() => {
                                                                        commitRoundedAmount(r, col.field, col.subkey);
                                                                        setEditingCell(null);
                                                                        activeCellRef.current = null;
                                                                    }}
                                                                    onKeyDown={(e) => {
                                                                        if (e.key === 'Enter') {
                                                                            commitRoundedAmount(r, col.field, col.subkey);
                                                                            setEditingCell(null);
                                                                            const nextRow = filteredRecords[filteredRecords.findIndex(row => row.id === r.id) + 1];
                                                                            if (nextRow) {
                                                                                setSelectedCell({ recordId: nextRow.id, field: col.field, subkey: col.subkey });
                                                                            }
                                                                        }
                                                                    }}
                                                                    onChange={(e) => handleCellChange(r.id, col.field, e.target.value, col.subkey)}
                                                                    title={cellTitle}
                                                                />
                                                            ) : (
                                                                <div
                                                                    className={`w-100 h-100 d-flex align-items-center px-2 font-monospace ${colorClass}`}
                                                                    style={{
                                                                        minHeight: '32px',
                                                                        cursor: isRowReadOnly ? 'default' : 'cell',
                                                                        userSelect: 'none',
                                                                        justifyContent: col.inputClass?.includes('center') ? 'center' : (col.inputClass?.includes('right') || col.inputType === 'number' ? 'flex-end' : 'flex-start')
                                                                    }}
                                                                    onClick={() => !isRowReadOnly && setSelectedCell({ recordId: r.id, field: col.field, subkey: col.subkey })}
                                                                    onDoubleClick={() => !isRowReadOnly && setEditingCell({ recordId: r.id, field: col.field, subkey: col.subkey })}
                                                                >
                                                                    {formattedVal}
                                                                </div>
                                                            )}
                                                            {!isRowReadOnly && isSelected && (
                                                                <div
                                                                    className="fill-handle"
                                                                    onMouseDown={(e) => handleFillHandleMouseDown(e, r.id, col.field, col.subkey, value)}
                                                                    title="Drag down to fill values"
                                                                />
                                                            )}
                                                        </td>
                                                    );
                                                })}
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr style={{ height: '250px' }}>
                                        <td colSpan={columns.length} className="text-center align-middle py-5 text-muted fs-14 bg-body-tertiary bg-opacity-10">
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

            {/* Summary panel */}
            <PayrollSummaryMetrics
                summaryTotals={summaryTotals}
                formatCurrency={formatCurrency}
                onViewBreakdown={breakdownModal.show}
                isCalculating={isCalculating}
                isSyncing={saving}
                hasChanges={pendingChanges.length > 0}
            />

            {/* What those totals are made of — derived from the records on screen, so
                    it follows the location filter the same way the tiles above it do. */}
            <PayrollSummaryBreakdown
                breakdown={summaryBreakdown}
                formatCurrency={formatCurrency}
                scopeLabel={selectedLocation || null}
            />

            {/* Add employees to an already-calculated run — only the new people are
                    calculated, so the sheet's manual edits survive. */}
            <AddEmployeesModal
                show={addEmployeesModal.open}
                onHide={addEmployeesModal.hide}
                payrollRunId={requestId}
                locations={runDetails?.locations || []}
                onAdded={loadData}
            />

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
                    <h5 className="fw-bold text-body mb-2">Discard Unsaved Changes?</h5>
                    <p className="text-muted fs-13 mb-0 px-2">
                        You have made modifications to the payroll record sheet. Leaving now will permanently discard all unsaved edits. Are you sure you want to proceed?
                    </p>
                </div>
            </AppModal>

            {/* Recalculate Confirmation Modal */}
            <AppModal
                show={recalculateConfirmModal.open}
                onHide={recalculateConfirmModal.hide}
                title="Recalculate Payroll Record"
                showFooter={true}
                submitLabel={recalculatingRecord ? "Recalculating..." : "Recalculate"}
                submitVariant="primary"
                onSubmit={handleConfirmRecalculate}
                cancelLabel="Cancel"
                cancelVariant="outline-secondary"
                centered={true}
                size="md"
                disabled={recalculatingRecord}
            >
                <div className="text-center py-3">
                    <div className="d-flex align-items-center justify-content-center rounded-circle mx-auto mb-3" style={{ width: '56px', height: '56px', backgroundColor: 'rgba(13, 110, 253, 0.1)', color: '#0d6efd' }}>
                        <IconifyIcon icon="solar:restart-broken" width="32" height="32" />
                    </div>
                    <h5 className="fw-bold text-body mb-2">Recalculate Employee Record?</h5>
                    <p className="text-muted fs-13 mb-0 px-2">
                        Are you sure you want to recalculate the payroll record for <strong>{recordToRecalculate?.employee_name}</strong> ({recordToRecalculate?.employee_id_display || recordToRecalculate?.employee})? This will recompute all salary components, deductions, and tax values for this employee.
                    </p>
                </div>
            </AppModal>

            {/* Delete Confirmation Modal */}
            <AppModal
                show={deleteConfirmModal.open}
                onHide={deleteConfirmModal.hide}
                title="Delete Payroll Record"
                showFooter={true}
                submitLabel={deletingRecord ? "Deleting..." : "Delete Record"}
                submitVariant="danger"
                onSubmit={handleConfirmDelete}
                cancelLabel="Cancel"
                cancelVariant="outline-secondary"
                centered={true}
                size="md"
                disabled={deletingRecord}
            >
                <div className="text-center py-3">
                    <div className="d-flex align-items-center justify-content-center rounded-circle mx-auto mb-3" style={{ width: '56px', height: '56px', backgroundColor: 'rgba(220, 53, 69, 0.1)', color: '#dc3545' }}>
                        <IconifyIcon icon="solar:trash-bin-trash-broken" width="32" height="32" />
                    </div>
                    <h5 className="fw-bold text-body mb-2">Delete Employee Record?</h5>
                    <p className="text-muted fs-13 mb-0 px-2">
                        Are you sure you want to delete the payroll record for <strong>{recordToDelete?.employee_name}</strong> ({recordToDelete?.employee_id_display || recordToDelete?.employee})? This action is permanent and cannot be undone.
                    </p>
                </div>
            </AppModal>

            {/* Outstanding Items Modal */}
            <OutstandingItemsModal
                show={showOutstandingModal}
                onHide={() => {
                    setShowOutstandingModal(false);
                    setSelectedOutstandingItems([]);
                    setSelectedEmployeeForOutstanding('');
                }}
                employeeName={selectedEmployeeForOutstanding}
                outstandingItems={selectedOutstandingItems}
                formatCurrency={formatCurrency}
            />

            {/* Line Items Modal */}
            <LineItemsModal
                show={showLineItemsModal}
                onHide={() => {
                    setShowLineItemsModal(false);
                    setSelectedRecordLineItems(null);
                    setSelectedEmployeeName('');
                }}
                employeeName={selectedEmployeeName}
                lineItems={selectedRecordLineItems}
                formatCurrency={formatCurrency}
                parseProgressiveTaxBreakdown={parseProgressiveTaxBreakdown}
            />

            {/* The same stepped modal the run page uses. Disbursing from the record
                    sheet used to be an "are you sure?" that posted with no method, so which
                    account the money left from depended on where you happened to press the
                    button. One modal, one set of choices, either way in. */}
            {/* Bulk Update - the bulk_operations engine, as every other module uses it:
                    template in Excel/CSV/JSON pre-filled with this run's records, validated
                    in the background, reviewed, then imported. */}
            <BulkUploadModal
                show={showBulkModal}
                onHide={() => setShowBulkModal(false)}
                api={payrollRecordBulkApi}
                company={companyId}
                can={bulkCan}
                title="Bulk Update Payroll Records"
                templateParams={bulkParams}
                onCompleted={() => loadData()}
            />

            <BulkJobHistoryModal
                show={showBulkHistory}
                onHide={() => setShowBulkHistory(false)}
                api={payrollRecordBulkApi}
                company={companyId}
                title="Payroll Records Bulk Update History"
                onCompleted={() => loadData()}
            />

        </>
    );
};

export default PayrollSpreadsheetTab;
