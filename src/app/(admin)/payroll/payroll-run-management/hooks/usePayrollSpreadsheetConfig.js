import React, { useMemo } from 'react';
import { formatCurrency } from '@/utils/numberFormatter';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Form } from 'react-bootstrap';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { carriedToNextPeriod } from '../utils/deductionOrder';
import { isMessFooding } from '../utils/deductionWaterfall';
import { EDITABLE_UNPAID, isUnpaidAttendanceCell } from '../utils/earnedPay';

const formatCellNumber = (amount) => {
    if (amount === undefined || amount === null || amount === '') return '0.00';
    const num = parseFloat(amount);
    const cappedNum = isNaN(num) ? 0 : Math.max(0, num);
    return cappedNum.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

/**
 * Custom hook to generate column configurations for the payroll spreadsheet.
 * Decouples column rendering, sticky attributes, styling, and categories from records page view.
 */
export const usePayrollSpreadsheetConfig = (dynamicKeys, { isApproved, canEditMonthlySalary, formatOvertimeHours, handleShowOutstandingItems, handleShowLineItems, employeeDisbursementStatus, selectedEmployeesForDisbursement, handleDisbursementCheckbox, isDisbursing, isReadOnly, handleDeleteRecord, handleRecalculateRecord, isRecalculating, isCalculating, syncIssues, locationOptions, handleLocationChange } = {}) => {
    return useMemo(() => {
        const columns = [];
        const generalColumns = [
            // Sticky Employee Detail columns (rowSpan: 1, under General Information group)
            {
                key: 'serial',
                header: 'S/N',
                category: 'frozen_info',
                isStatic: true,
                minWidth: 50,
                isSticky: true,
                leftOffset: 0,
                alignClass: 'static-cell text-center font-monospace fw-medium',
                rowSpan: 1,
                renderCell: (r, { index }) => index + 1
            },
            {
                key: 'employee_id',
                header: 'Employee ID',
                category: 'frozen_info',
                isStatic: true,
                minWidth: 100,
                isSticky: true,
                leftOffset: 50,
                alignClass: 'static-cell font-monospace fw-medium',
                rowSpan: 1,
                renderCell: (r, { hasRowWarning, rowError }) => (
                    <>
                        {hasRowWarning && (
                            <IconifyIcon 
                                icon="solar:danger-triangle-bold-duotone" 
                                className="text-danger me-1 align-middle" 
                                width="15" 
                                height="15" 
                                title={rowError} 
                                style={{ cursor: 'help' }}
                            />
                        )}
                        {r.employee_id_display || r.employee}
                    </>
                )
            },
            {
                key: 'employee_name',
                header: 'Name',
                category: 'frozen_info',
                isStatic: true,
                minWidth: 220,
                isSticky: true,
                leftOffset: 150,
                alignClass: 'static-cell fw-semibold text-body',
                rowSpan: 1,
                renderCell: (r) => {
                    // Inputs changed after this run was calculated — see PayrollSyncIssuesBanner.
                    const issues = syncIssues?.[r.employee_id_display || r.employee];
                    return (
                        <>
                            {r.employee_name}
                            {issues?.length > 0 && (
                                <IconifyIcon
                                    icon="solar:refresh-circle-bold-duotone"
                                    className="text-warning ms-1 align-middle"
                                    width="15"
                                    height="15"
                                    title={`Out of sync — changed after calculation: ${issues.map((i) => i.source_label).join(', ')}. Recalculate this employee.`}
                                    style={{ cursor: 'help' }}
                                />
                            )}
                        </>
                    );
                }
            },
            {
                // The location the employee is *paid* against — salary location falling back
                // to working location, frozen on the record when it is calculated. Filtering,
                // bank advice and bulk disbursement key off it. Editable here from the run's
                // own locations: the pick autosaves like any other cell and moves both this
                // record and the employee's salary location (see the backend's
                // apply_record_location_change). Paid rows and read-only runs show text.
                key: 'employee_location_short',
                header: 'Salary Location',
                category: 'info',
                isStatic: true,
                minWidth: 160,
                // Not excel-center-cell: that class marks a cell as editable to the
                // click-outside handler, which would keep a selected number cell grabbing
                // the arrow keys while this dropdown is open.
                alignClass: 'static-cell text-center fw-medium text-muted',
                rowSpan: 1,
                renderCell: (r, { isRowReadOnly } = {}) => {
                    const label = r.employee_location_short || '—';
                    if (isReadOnly || isRowReadOnly || !handleLocationChange || !locationOptions?.length) {
                        return label;
                    }
                    const currentId = r.employee_payroll_location_id;
                    // A record calculated against a location the run no longer lists keeps
                    // showing it rather than appearing blank.
                    const known = locationOptions.some((o) => String(o.value) === String(currentId));
                    const options = currentId != null && !known
                        ? [{ value: currentId, label }, ...locationOptions]
                        : locationOptions;
                    return (
                        // Searchable, scrollable, and portalled out of the sheet's scroll
                        // container so the menu is never clipped by the table.
                        <div onClick={(e) => e.stopPropagation()} title={r.employee_payroll_location || ''}>
                            <UniversalSearchableDropdown
                                name={`salary_location_${r.id}`}
                                options={options}
                                value={currentId != null ? String(currentId) : ''}
                                onChange={(e) => handleLocationChange(r.id, e.target.value)}
                                placeholder="Select Location"
                                size="sm"
                                isClearable={false}
                                hidePlaceholderOption
                                truncateLength={18}
                            />
                        </div>
                    );
                }
            },
            {
                key: 'employee_designation',
                header: 'Designation',
                category: 'info',
                isStatic: true,
                minWidth: 120,
                alignClass: 'static-cell text-muted',
                rowSpan: 1,
                renderCell: (r) => r.employee_designation || '—'
            },
            {
                key: 'employee_working_location',
                header: 'Working Location',
                category: 'info',
                isStatic: true,
                minWidth: 180,
                alignClass: 'static-cell text-muted text-wrap',
                rowSpan: 1,
                renderCell: (r) => r.employee_working_location || '—'
            },
            {
                key: 'employee_joining_date',
                header: 'Joining Date',
                category: 'info',
                isStatic: true,
                minWidth: 110,
                alignClass: 'excel-center-cell static-cell text-muted',
                rowSpan: 1,
                renderCell: (r) => {
                    if (!r.employee_joining_date) return '—';
                    try {
                        return new Date(r.employee_joining_date).toLocaleDateString();
                    } catch (e) {
                        return r.employee_joining_date;
                    }
                }
            },
            
        ];
        columns.push(...generalColumns);

        // Dynamic Allowances (Editable)
        dynamicKeys.allowances.forEach(k => {
            columns.push({
                key: `allowance_${k}`,
                header: k,
                category: 'allowance',
                isStatic: false,
                field: 'allowances',
                subkey: k,
                inputType: 'number',
                inputClass: 'excel-input-num',
                minWidth: 110,
                rowSpan: 1
            });
        });

        // Dynamic Overtime (Editable)
        dynamicKeys.overtime.forEach(k => {
            columns.push({
                key: `overtime_${k}`,
                header: k,
                category: 'allowance',
                isStatic: false,
                field: 'overtime',
                subkey: k,
                inputType: 'number',
                inputClass: 'excel-input-num',
                minWidth: 110,
                rowSpan: 1
            });
        });

        // Dynamic Bonuses (Editable)
        dynamicKeys.bonuses.forEach(k => {
            columns.push({
                key: `bonus_${k}`,
                header: k,
                category: 'allowance',
                isStatic: false,
                field: 'bonuses',
                subkey: k,
                inputType: 'number',
                inputClass: 'excel-input-num',
                minWidth: 110,
                rowSpan: 1
            });
        });

        // Dynamic Remaining Tax (Editable)
        if (dynamicKeys.remainingTax && Array.isArray(dynamicKeys.remainingTax)) {
            dynamicKeys.remainingTax.forEach(k => {
                columns.push({
                    key: `remaining_tax_${k}`,
                    header: k,
                    category: 'allowance',
                    isStatic: false,
                    field: 'remaining_amount_after_company_tax_policy',
                    subkey: k,
                    inputType: 'number',
                    inputClass: 'excel-input-num',
                    minWidth: 110,
                    rowSpan: 1
                });
            });
        }

        // Total Benefits (rowSpan: 1)
        columns.push({
            key: 'total_benefits',
            header: 'Total Benefits (৳)',
            category: 'allowance',
            isStatic: true,
            alignClass: 'excel-num-cell-calc fw-semibold text-body static-cell',
            minWidth: 120,
            rowSpan: 1,
            renderCell: (r) => {
                const total = Object.values(r.allowances || {}).reduce((sum, val) => sum + (parseFloat(val) || 0), 0) +
                              Object.values(r.overtime || {}).reduce((sum, val) => sum + (parseFloat(val) || 0), 0) +
                              Object.values(r.bonuses || {}).reduce((sum, val) => sum + (parseFloat(val) || 0), 0) +
                              Object.values(r.remaining_amount_after_company_tax_policy || {}).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);
                return formatCellNumber(total);
            }
        });

        // Monthly Salary: the contract base salary (rowSpan: 2). Editable only with
        // `edit-monthly-salary` - the server refuses a changed salary without it.
        columns.push({
            key: 'base_salary',
            header: 'Monthly Salary (৳)',
            category: 'base_salary',
            isStatic: !canEditMonthlySalary,
            field: 'base_salary',
            inputType: 'number',
            inputClass: 'excel-input-num',
            minWidth: 120,
            rowSpan: 2,
            ...(!canEditMonthlySalary && {
                alignClass: 'excel-num-cell-calc static-cell',
                renderCell: (r) => (
                    <span title="You need the 'Edit Monthly Salary' permission to change this.">
                        {formatCellNumber(r.base_salary)}
                    </span>
                ),
            }),
        });

        const attendanceColumns = [
            // Read-only static day count cells
            {
                key: 'total_days_in_the_month',
                header: 'Total Days',
                category: 'attendance',
                isStatic: true,
                minWidth: 90,
                alignClass: 'excel-center-cell fw-medium text-muted static-cell',
                rowSpan: 1,
                renderCell: (r, { hasRowWarning, rowError, rowNotice }) => (
                    <div className="d-flex align-items-center justify-content-center" title={rowError || rowNotice || ''}>
                        {hasRowWarning && (
                            <IconifyIcon
                                icon="solar:danger-triangle-bold-duotone"
                                className="text-danger me-1 align-middle"
                                width="14"
                                height="14"
                                style={{ cursor: 'help' }}
                            />
                        )}
                        {/* Advisory, not an error: the day counts add up, only the per-type
                            leave split is incomplete. Distinct icon and colour so it is not
                            mistaken for a row that refuses to save. */}
                        {!hasRowWarning && rowNotice && (
                            <IconifyIcon
                                icon="solar:info-circle-bold-duotone"
                                className="text-warning me-1 align-middle"
                                width="14"
                                height="14"
                                style={{ cursor: 'help' }}
                            />
                        )}
                        <span className={hasRowWarning ? 'text-danger fw-bold' : ''}>
                            {r.total_days_in_the_month}
                        </span>
                    </div>
                )
            },
            {
                key: 'days_worked',
                header: 'Work Days',
                category: 'attendance',
                isStatic: true,
                minWidth: 90,
                alignClass: 'excel-center-cell fw-medium text-muted static-cell',
                rowSpan: 1,
                renderCell: (r) => r.total_working_days ?? 0
            },
            // Working days no attendance record covers. Derived, never editable: the
            // backend takes it from whatever the five editable counts leave over, so an
            // operator recording a day by hand watches this fall as it should. It exists
            // because those days used to be counted as Present, which made a month the
            // attendance sync never ran for read as full attendance for everybody.
            {
                key: 'days_unrecorded',
                header: 'Unrecorded',
                category: 'attendance',
                isStatic: true,
                minWidth: 95,
                alignClass: 'excel-center-cell static-cell text-muted',
                rowSpan: 1,
                renderCell: (r) => {
                    const total = parseFloat(r.days_unrecorded) || 0;
                    // Whether these days cost anything is a company policy — the
                    // 'unrecorded' attendance pay rule, which is at full pay unless
                    // somebody changed it — so the tooltip reports what this row actually
                    // shows rather than promising the salary is unaffected.
                    // Earned pay reports it as unpaid rather than deducted - same figure.
                    const deducted = parseFloat(
                        r.attendance_deductions?.['Unrecorded Deduction']
                        ?? r.unpaid_attendance?.['Unrecorded Deduction'],
                    ) || 0;
                    return total === 0 ? (
                        <span className="text-muted opacity-40">0</span>
                    ) : (
                        <span
                            className={deducted > 0 ? 'text-danger fw-medium' : 'text-warning fw-medium'}
                            title={
                                deducted > 0
                                    ? `Working days with no attendance record at all. Your company's Unrecorded attendance pay rule deducts for them — ${formatCellNumber(deducted)} on this row. Record the attendance for this period to clear it.`
                                    : "Working days with no attendance record at all. Not counted as present or absent, and your company's Unrecorded attendance pay rule leaves them at full pay, so the salary is unaffected. Record the attendance for this period to clear it."
                            }
                        >
                            {total}
                        </span>
                    );
                }
            },

            // Writable Day Count fields
            {
                key: 'days_present',
                header: 'Present',
                category: 'attendance',
                isStatic: false,
                field: 'days_present',
                inputType: 'number',
                inputClass: 'excel-input-center text-success',
                isDayField: true,
                minWidth: 80,
                rowSpan: 1
            },
            {
                key: 'days_half_day',
                header: 'Half Day',
                category: 'attendance',
                isStatic: false,
                field: 'days_half_day',
                inputType: 'number',
                inputClass: 'excel-input-center text-warning',
                isDayField: true,
                minWidth: 85,
                rowSpan: 1
            },
            {
                key: 'days_absent',
                header: 'Absent',
                category: 'attendance',
                isStatic: false,
                field: 'days_absent',
                inputType: 'number',
                inputClass: 'excel-input-center text-danger',
                isDayField: true,
                minWidth: 80,
                rowSpan: 1
            },
            {
                key: 'days_late',
                header: 'Late',
                category: 'attendance',
                isStatic: false,
                field: 'days_late',
                inputType: 'number',
                inputClass: 'excel-input-center text-warning',
                isDayField: true,
                minWidth: 80,
                rowSpan: 1
            },
            // On Leave and Unpaid complete the day-sum identity the sheet validates against:
            //   present + half + late + absent + on_leave + unrecorded + holiday + unpaid
            //     == total days
            // Both were previously invisible, which made a flagged row unexplainable — the
            // operator could see the mismatch but not the two terms causing it.
            {
                key: 'days_on_leave',
                header: 'On Leave',
                category: 'attendance',
                isStatic: true,
                minWidth: 85,
                alignClass: 'excel-center-cell static-cell text-muted',
                rowSpan: 1,
                renderCell: (r) => {
                    const total = parseFloat(r.days_on_leave) || 0;
                    return total === 0 ? (
                        <span className="text-muted opacity-40">0</span>
                    ) : (
                        <span title="Approved leave taken on a working day. The Leave columns split this by type.">
                            {total}
                        </span>
                    );
                }
            },
            {
                key: 'holiday',
                header: 'Holiday',
                category: 'attendance',
                isStatic: true,
                minWidth: 90,
                alignClass: 'excel-center-cell static-cell text-muted',
                rowSpan: 1,
                renderCell: (r) => {
                    const total = (parseFloat(r.weekly_holidays) || 0) + (parseFloat(r.special_holidays) || 0);
                    return total === 0 ? (
                        <span className="text-muted opacity-40">0</span>
                    ) : total;
                }
            },
            {
                key: 'unpaid_days',
                header: 'Unpaid',
                category: 'attendance',
                isStatic: true,
                minWidth: 85,
                alignClass: 'excel-center-cell static-cell text-muted',
                rowSpan: 1,
                renderCell: (r) => {
                    const total = parseFloat(r.unpaid_days) || 0;
                    return total === 0 ? (
                        <span className="text-muted opacity-40">0</span>
                    ) : (
                        <span
                            className="text-info"
                            title="Working days the employee was not employed for — before joining or after exit. Prorated off the salary, not deducted as absence."
                        >
                            {total}
                        </span>
                    );
                }
            },
            {
                key: 'overtime_hours',
                header: 'Overtime Hours',
                category: 'attendance',
                isStatic: true,
                minWidth: 110,
                alignClass: 'excel-center-cell static-cell text-muted',
                rowSpan: 1,
                renderCell: (r) => {
                    const hrs = parseFloat(r.overtime_hours) || 0;
                    if (hrs === 0) {
                        return <span className="text-muted opacity-40">0 hours</span>;
                    }
                    return formatOvertimeHours ? formatOvertimeHours(r.overtime_hours) : `${hrs} hours`;
                }
            }
        ];
        columns.push(...attendanceColumns);

        // Dynamic Leave (Read-only static cells, rowSpan: 1)
        if (dynamicKeys.leave && Array.isArray(dynamicKeys.leave)) {
            dynamicKeys.leave.forEach(k => {
                columns.push({
                    key: `leave_${k}`,
                    header: k,
                    category: 'leave',
                    isStatic: true,
                    alignClass: 'excel-center-cell static-cell',
                    minWidth: 90,
                    rowSpan: 1,
                    renderCell: (r) => {
                        const val = r.leave?.[k] ?? 0;
                        return val === 0 ? (
                            <span className="text-muted opacity-50 font-monospace">0</span>
                        ) : (
                            <span className="fw-semibold text-primary font-monospace">{val}</span>
                        );
                    }
                });
            });
        }

        // Total Leave (rowSpan: 1)
        columns.push({
            key: 'total_leave',
            header: 'Total Leave',
            category: 'leave',
            isStatic: true,
            alignClass: 'excel-center-cell fw-bold static-cell',
            minWidth: 100,
            rowSpan: 1,
            renderCell: (r) => {
                const total = Object.values(r.leave || {}).reduce((sum, v) => sum + (parseFloat(v) || 0), 0);
                return total === 0 ? (
                    <span className="text-muted opacity-50 font-monospace">0</span>
                ) : (
                    <span className="fw-bold text-primary font-monospace">{total}</span>
                );
            }
        });

        // Dynamic Attendance Deductions (Editable, rowSpan: 1)
        //
        // On an earned-pay row (salary_basis EARNED) a cell other than a penalty is the
        // unpaid salary for those days - read-only, muted, and never part of Total Income:
        // Gross Pay already pays only the paid days. `isStaticFor` makes just that cell
        // static; the same column stays editable on older full-salary rows.
        dynamicKeys.attendanceDeductions.forEach(k => {
            columns.push({
                key: `att_deduction_${k}`,
                header: k,
                category: 'attendance_deductions',
                isStatic: false,
                isStaticFor: (r) => isUnpaidAttendanceCell(r, k),
                // Editable unpaid amounts are edited where an earned-pay row keeps them.
                field: EDITABLE_UNPAID.has(k) ? 'unpaid_attendance' : 'attendance_deductions',
                subkey: k,
                inputType: 'number',
                inputClass: 'excel-input-num',
                minWidth: 120,
                rowSpan: 1,
                alignClass: 'excel-num-cell-calc static-cell text-muted',
                renderCell: (r) => {
                    const amount = parseFloat(r.unpaid_attendance?.[k]) || 0;
                    return (
                        <span
                            className={amount > 0 ? 'text-muted' : 'text-muted opacity-40'}
                            title="Not paid - shown for information. The earned salary already leaves these days out, so this is not deducted again."
                        >
                            {formatCellNumber(amount)}
                        </span>
                    );
                },
            });
        });

        // Gross Salary (rowSpan: 2): Monthly Salary + Total Benefits - the Absent/Late
        // Deduction block. The figure formerly called Total Income.
        columns.push({
            key: 'total_income',
            header: 'Gross Salary (৳)',
            category: 'total_income',
            isStatic: true,
            minWidth: 120,
            alignClass: 'excel-num-cell-calc fw-bold text-body static-cell',
            rowSpan: 2,
            renderCell: (r) => formatCellNumber(r.total_income)
        });

        // ── Other Deductions, in the order the salary is spent ────────────────────
        // TDS, Mess Fooding, the other regular deductions, Loan, Advance - each family's
        // "Carried" (what this month collected for it from earlier payrolls) just before
        // its "Current". The same serial the deduction waterfall runs (policy v2) and the
        // PDF/Excel exports print.
        const carriedOf = (r, family) => Object.values(r.carried_by_family?.[family] || {})
            .reduce((sum, v) => sum + (parseFloat(v) || 0), 0);
        const carriedColumn = (family, category, header = 'Carried') => ({
            key: `carried_${family}`,
            header,
            category,
            isStatic: true,
            alignClass: 'excel-num-cell-calc static-cell',
            minWidth: 100,
            rowSpan: 1,
            renderCell: (r) => {
                const amount = carriedOf(r, family);
                return amount > 0 ? (
                    <span className="fw-semibold" title="Collected this month for an amount an earlier payroll could not deduct.">
                        {formatCellNumber(amount)}
                    </span>
                ) : <span className="text-muted opacity-40">{formatCellNumber(0)}</span>;
            }
        });
        const staticSum = (key, header, category, read) => ({
            key,
            header,
            category,
            isStatic: true,
            minWidth: 100,
            rowSpan: 1,
            alignClass: 'excel-num-cell-calc static-cell',
            renderCell: (r) => formatCellNumber(read(r)),
        });
        // Closes a family's group: Carried + Current summed from the row, so it follows
        // live edits to the Loan/Advance installments. Skipped when the group has a
        // single column - the total would only repeat it.
        const familyTotal = (category, read) => {
            const groupSize = columns.filter((c) => c.category === category).length;
            if (groupSize < 2) return;
            columns.push({
                key: `total_${category}`,
                header: 'Total',
                category,
                isStatic: true,
                minWidth: 110,
                rowSpan: 1,
                alignClass: 'excel-num-cell-calc static-cell fw-bold',
                renderCell: (r) => formatCellNumber(read(r)),
            });
        };
        const sumOf = (obj) => Object.values(obj || {}).reduce((s, v) => s + (parseFloat(v) || 0), 0);
        const carriedFamilies = new Set(dynamicKeys.carriedFamilies || []);
        const regularKeys = dynamicKeys.regularDeductions || [];
        const messKeys = regularKeys.filter(isMessFooding);
        const otherRegularKeys = regularKeys.filter((k) => !isMessFooding(k));
        const messCurrent = (r) => messKeys.reduce((s, k) => s + (parseFloat(r.regular_deductions?.[k]) || 0), 0);

        if (carriedFamilies.has('ATTENDANCE')) {
            columns.push(carriedColumn('ATTENDANCE', 'ded_attendance'));
        }

        // TDS: system owned - recalculated on every save, never typed.
        columns.push(carriedColumn('TAX', 'ded_tax'));
        columns.push(staticSum('tds_current', 'Current', 'ded_tax',
            (r) => sumOf(r.tax_deductions)));
        familyTotal('ded_tax', (r) => carriedOf(r, 'TAX') + sumOf(r.tax_deductions));

        columns.push(carriedColumn('MESS', 'ded_mess'));
        columns.push(staticSum('mess_current', 'Current', 'ded_mess', messCurrent));
        familyTotal('ded_mess', (r) => carriedOf(r, 'MESS') + messCurrent(r));

        if (carriedFamilies.has('OTHER_REGULAR')) {
            columns.push(carriedColumn('OTHER_REGULAR', 'other_deductions'));
        }
        otherRegularKeys.forEach((k) => {
            columns.push(staticSum(`regular_${k}`, k, 'other_deductions',
                (r) => parseFloat(r.regular_deductions?.[k]) || 0));
        });
        familyTotal('other_deductions', (r) => carriedOf(r, 'OTHER_REGULAR')
            + otherRegularKeys.reduce((s, k) => s + (parseFloat(r.regular_deductions?.[k]) || 0), 0));

        // Loan: the current installment is the operator's to adjust.
        columns.push(carriedColumn('LOAN', 'ded_loan'));
        (dynamicKeys.loanDeductions || []).forEach((k) => {
            columns.push({
                key: `loan_deduction_${k}`,
                header: (dynamicKeys.loanDeductions || []).length > 1 ? `Current — ${k}` : 'Current',
                category: 'ded_loan',
                isStatic: false,
                field: 'loan_deductions',
                subkey: k,
                inputType: 'number',
                inputClass: 'excel-input-num text-body',
                minWidth: 110,
                rowSpan: 1
            });
        });
        familyTotal('ded_loan', (r) => carriedOf(r, 'LOAN') + sumOf(r.loan_deductions));

        columns.push(carriedColumn('ADVANCE', 'ded_advance'));
        (dynamicKeys.advanceDeductions?.length ? dynamicKeys.advanceDeductions : ['Advance Recovery'])
            .forEach((k) => {
                columns.push({
                    key: `advance_deduction_${k}`,
                    header: 'Current',
                    category: 'ded_advance',
                    isStatic: false,
                    field: 'advance_deductions',
                    subkey: k,
                    inputType: 'number',
                    inputClass: 'excel-input-num text-body',
                    minWidth: 110,
                    rowSpan: 1
                });
            });
        familyTotal('ded_advance', (r) => carriedOf(r, 'ADVANCE') + sumOf(r.advance_deductions));

        if (carriedFamilies.has('UNCLASSIFIED')) {
            columns.push(carriedColumn('UNCLASSIFIED', 'ded_unclassified'));
        }

        // Total (rowSpan: 2)
        //
        // The deductions taken *after* Total Income — which is what this position means and
        // what the PDF and Excel sheets have always called "Total". It used to render
        // `total_deductions`, which is gross-based: it counts the attendance deductions the
        // Total Income column to the left has already netted off. On a 150,000 salary with
        // 130,000 of unrecorded days it read 150,000 beside deduction columns summing to
        // 20,000. `total_income - total === net_salary`, exactly as
        // `gross_salary - total_deductions === net_salary`; the two totals are different
        // numbers and this column wants the first one.
        columns.push({
            key: 'total_deductions',
            header: 'Total (৳)',
            category: 'total_deductions',
            isStatic: true,
            minWidth: 120,
            alignClass: 'excel-num-cell-calc fw-bold text-danger static-cell',
            rowSpan: 2,
            renderCell: (r) => formatCellNumber(r.total)
        });

        // Net Payable (rowSpan: 2)
        columns.push({
            key: 'net_salary',
            header: 'Net Payable (৳)',
            category: 'net_wages',
            isStatic: true,
            minWidth: 120,
            alignClass: 'excel-num-cell-calc fw-bold text-success static-cell',
            rowSpan: 2,
            renderCell: (r) => formatCellNumber(r.net_salary)
        });

        // Remarks (rowSpan: 2)
        columns.push({
            key: 'remarks',
            header: 'Remarks',
            category: 'summary',
            isStatic: false,
            field: 'remarks',
            inputType: 'text',
            minWidth: 150,
            rowSpan: 2
        });

        // What this month could not collect and is handing to the next one (read-only).
        //
        // Both halves of it: this month's own shortfall *and* the part of the brought-forward
        // balance the salary could not clear. The record only stores the first, so a month
        // that billed nothing new - because the recovery was already in arrears and correctly
        // not re-billed - read 0 here while still owing the remainder. See
        // `carriedToNextPeriod`.
        //
        // The header drops the "Outstanding " prefix because with the group label above it
        // that read as a debt owed *now*, in the very month the shortfall arose — the
        // opposite of what it is. What is owed coming in is the Outstanding Brought Forward
        // group, further left.
        if (dynamicKeys.outstandingDeductionsCurrentMonth && Array.isArray(dynamicKeys.outstandingDeductionsCurrentMonth)) {
            dynamicKeys.outstandingDeductionsCurrentMonth.forEach(k => {
                columns.push({
                    key: `outstanding_current_${k}`,
                    header: k.replace(/^Outstanding /, ''),
                    category: 'outstanding_this_month',
                    isStatic: true,
                    alignClass: 'excel-num-cell-calc static-cell',
                    minWidth: 110,
                    rowSpan: 1,
                    renderCell: (r) => formatCellNumber(carriedToNextPeriod(r)[k])
                });
            });
        }

        // Total Outstanding Current Month (rowSpan: 1)
        columns.push({
            key: 'total_outstanding_current_month',
            header: 'Total Carried Forward (৳)',
            category: 'outstanding_this_month',
            isStatic: true,
            alignClass: 'excel-num-cell-calc fw-bold text-body static-cell',
            minWidth: 120,
            rowSpan: 1,
            renderCell: (r) => {
                const total = Object.values(carriedToNextPeriod(r)).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);
                return formatCellNumber(total);
            }
        });

        // Arrears already owed when the period opened (read-only, rowSpan: 1)
        //
        // Sits between Total Income and the deductions so the row reads "you owed this much
        // coming in, here is what we could take". Until this existed the debt was invisible
        // in the month it was owed: the columns on the far right are what *this* month
        // carried out, and "Paid Outstanding …" is only what was actually collected — so an
        // employee whose salary was already spent showed a 555,555 advance nowhere at all.
        //
        // A balance, not a deduction: it is deliberately outside the group the Total column
        // sums, and it is never editable.
        if (dynamicKeys.arrearsOwed && Array.isArray(dynamicKeys.arrearsOwed)) {
            dynamicKeys.arrearsOwed.forEach(k => {
                columns.push({
                    key: `arrears_owed_${k}`,
                    header: k,
                    category: 'arrears_owed',
                    isStatic: true,
                    alignClass: 'excel-num-cell-calc static-cell',
                    minWidth: 120,
                    rowSpan: 1,
                    renderCell: (r) => formatCellNumber(r.arrears_owed_at_period_start?.[k])
                });
            });

            if (dynamicKeys.arrearsOwed.length > 0) {
                columns.push({
                    key: 'total_arrears_owed',
                    header: 'Total Owed (৳)',
                    category: 'arrears_owed',
                    isStatic: true,
                    alignClass: 'excel-num-cell-calc fw-bold text-body static-cell',
                    minWidth: 120,
                    rowSpan: 1,
                    renderCell: (r) => {
                        const total = Object.values(r.arrears_owed_at_period_start || {})
                            .reduce((sum, val) => sum + (parseFloat(val) || 0), 0);
                        return formatCellNumber(total);
                    }
                });
            }
        }


        // Outstanding Items (rowSpan: 2)
        columns.push({
            key: 'outstanding_items_col',
            header: 'Outstanding Items (৳)',
            category: 'outstanding_items',
            isStatic: true,
            minWidth: 120,
            alignClass: 'excel-num-cell-calc static-cell',
            rowSpan: 2,
            renderCell: (r) => {
                const totalOutstanding = r.outstanding_items && r.outstanding_items.length > 0
                    ? r.outstanding_items.reduce((total, item) => total + (parseFloat(item.total_outstanding) || 0), 0)
                    : 0;

                if (totalOutstanding > 0) {
                    return (
                        <div className="d-flex align-items-center justify-content-end gap-2 w-100 pe-2">
                            <span className="fw-semibold text-danger font-monospace" style={{ fontSize: '11px', whiteSpace: 'nowrap' }}>
                                {formatCellNumber(totalOutstanding)}
                            </span>
                            <button
                                type="button"
                                className="excel-outstanding-btn"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    if (handleShowOutstandingItems) handleShowOutstandingItems(r);
                                }}
                            >
                                <IconifyIcon icon="solar:clipboard-list-broken" width="12" height="12" />
                                <span>{r.outstanding_items.length} item{r.outstanding_items.length > 1 ? 's' : ''}</span>
                            </button>
                        </div>
                    );
                } else {
                    return (
                        <span className="text-muted opacity-50 font-monospace">—</span>
                    );
                }
            }
        });

        // Line Items (rowSpan: 2)
        columns.push({
            key: 'line_items_col',
            header: 'Line Items',
            category: 'line_items',
            isStatic: true,
            minWidth: 100,
            alignClass: 'excel-center-cell static-cell',
            rowSpan: 2,
            renderCell: (r) => (
                <button
                    type="button"
                    className="excel-action-btn"
                    onClick={(e) => {
                        e.stopPropagation();
                        if (handleShowLineItems) handleShowLineItems(r);
                    }}
                >
                    <IconifyIcon icon="solar:eye-broken" width="12" height="12" className="align-middle" />
                    <span>View</span>
                </button>
            )
        });

        // Disbursed (rowSpan: 2, conditional)
        if (isApproved) {
            columns.push({
                key: 'disbursed',
                header: 'Disbursed',
                category: 'disbursed',
                isStatic: true,
                minWidth: 80,
                alignClass: 'excel-center-cell static-cell',
                rowSpan: 2,
                renderCell: (r) => {
                    const empId = r.employee_id_display || r.employee;
                    const isPaid = r.is_paid === true || employeeDisbursementStatus?.[empId] === true;

                    if (isPaid) {
                        return (
                            <div className="d-flex flex-column align-items-center justify-content-center text-success">
                                <IconifyIcon icon="solar:check-circle-bold" width="18" height="18" />
                                <span className="fw-semibold mt-0.5" style={{ fontSize: '8px' }}>PAID</span>
                            </div>
                        );
                    } else if (empId) {
                        const isChecked = selectedEmployeesForDisbursement?.some(id => id?.toString() === empId.toString()) || false;
                        // Part of the salary already paid: still selectable for the rest.
                        const partPaid = parseFloat(r.amount_paid) > 0;
                        return (
                            <div className="d-flex flex-column align-items-center justify-content-center"
                                title={partPaid ? `Part paid — ${r.amount_paid} of ${r.net_salary}` : undefined}>
                            <input
                                type="checkbox"
                                className="form-check-input"
                                checked={isChecked}
                                onChange={(e) => {
                                    e.stopPropagation();
                                    if (handleDisbursementCheckbox) handleDisbursementCheckbox(empId);
                                }}
                                disabled={isDisbursing}
                                style={{
                                    cursor: isDisbursing ? 'not-allowed' : 'pointer',
                                    width: '20px',
                                    height: '20px',
                                    margin: '0 auto',
                                    display: 'block'
                                }}
                            />
                            {partPaid && (
                                <span className="fw-semibold text-warning mt-0.5" style={{ fontSize: '8px' }}>PART</span>
                            )}
                            </div>
                        );
                    } else {
                        return <span className="text-muted small">No ID</span>;
                    }
                }
            });
        }

        // Action Column (Recalculate & Delete Row) (rowSpan: 2, conditional)
        if (!isReadOnly) {
            columns.push({
                key: 'action',
                header: 'Action',
                category: 'summary',
                isStatic: true,
                minWidth: 80,
                alignClass: 'excel-center-cell static-cell',
                rowSpan: 2,
                renderCell: (r) => (
                    <div className="d-flex align-items-center justify-content-center gap-1">
                        <button
                            type="button"
                            className="btn btn-sm btn-link text-primary p-1 d-flex align-items-center justify-content-center"
                            onClick={(e) => {
                                e.stopPropagation();
                                if (handleRecalculateRecord) handleRecalculateRecord(r);
                            }}
                            title="Recalculate Record"
                            disabled={isRecalculating || isCalculating}
                            style={{ transition: 'all 0.2s' }}
                        >
                            <IconifyIcon icon="solar:restart-broken" width="16" height="16" />
                        </button>
                        <button
                            type="button"
                            className="btn btn-sm btn-link text-danger p-1 d-flex align-items-center justify-content-center"
                            onClick={(e) => {
                                e.stopPropagation();
                                if (handleDeleteRecord) handleDeleteRecord(r);
                            }}
                            title="Delete Record"
                            disabled={isRecalculating || isCalculating}
                            style={{ transition: 'all 0.2s' }}
                        >
                            <IconifyIcon icon="solar:trash-bin-trash-broken" width="16" height="16" />
                        </button>
                    </div>
                )
            });
        }

        return columns;
    }, [dynamicKeys, isApproved, canEditMonthlySalary, employeeDisbursementStatus, selectedEmployeesForDisbursement, isDisbursing, isReadOnly, handleDeleteRecord, handleRecalculateRecord, isRecalculating, isCalculating, syncIssues, locationOptions, handleLocationChange]);
};
