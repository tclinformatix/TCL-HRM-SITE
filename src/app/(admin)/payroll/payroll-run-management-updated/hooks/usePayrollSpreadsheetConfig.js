import React, { useMemo } from 'react';
import { formatCurrency } from '@/utils/numberFormatter';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

/**
 * Custom hook to generate column configurations for the payroll spreadsheet.
 * Decouples column rendering, sticky attributes, styling, and categories from records page view.
 */
export const usePayrollSpreadsheetConfig = (dynamicKeys) => {
    return useMemo(() => {
        const columns = [
            // Sticky Employee Detail columns
            {
                key: 'employee_id',
                header: 'Employee ID',
                category: 'info',
                isStatic: true,
                minWidth: 120,
                isSticky: true,
                leftOffset: 0,
                alignClass: 'static-cell font-monospace fw-medium',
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
                header: 'Employee Name',
                category: 'info',
                isStatic: true,
                minWidth: 160,
                isSticky: true,
                leftOffset: 120,
                alignClass: 'static-cell fw-semibold text-dark',
                renderCell: (r) => r.employee_name
            },
            {
                key: 'employee_department',
                header: 'Department',
                category: 'info',
                isStatic: true,
                minWidth: 120,
                alignClass: 'static-cell text-muted',
                renderCell: (r) => r.employee_department || '—'
            },
            {
                key: 'employee_designation',
                header: 'Designation',
                category: 'info',
                isStatic: true,
                minWidth: 130,
                alignClass: 'static-cell text-muted',
                renderCell: (r) => r.employee_designation || '—'
            },
            {
                key: 'employee_working_location',
                header: 'Location',
                category: 'info',
                isStatic: true,
                minWidth: 110,
                alignClass: 'static-cell text-muted',
                renderCell: (r) => r.employee_working_location || '—'
            },
            {
                key: 'employee_joining_date',
                header: 'Joining Date',
                category: 'info',
                isStatic: true,
                minWidth: 110,
                alignClass: 'excel-center-cell static-cell text-muted',
                renderCell: (r) => r.employee_joining_date || '—'
            },
            
            // Writable Base Salary cell
            {
                key: 'base_salary',
                header: 'Base Salary',
                category: 'attendance',
                isStatic: false,
                field: 'base_salary',
                inputType: 'number',
                inputClass: 'excel-input-num',
                minWidth: 120
            },

            // Read-only static day count cells
            {
                key: 'total_days_in_the_month',
                header: 'Total Days',
                category: 'attendance',
                isStatic: true,
                minWidth: 90,
                alignClass: 'excel-center-cell fw-medium text-muted static-cell',
                renderCell: (r, { hasRowWarning, rowError }) => (
                    <div className="d-flex align-items-center justify-content-center" title={rowError || ''}>
                        {hasRowWarning && (
                            <IconifyIcon 
                                icon="solar:danger-triangle-bold-duotone" 
                                className="text-danger me-1 align-middle" 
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
                header: 'Days Worked',
                category: 'attendance',
                isStatic: true,
                minWidth: 90,
                alignClass: 'excel-center-cell fw-medium text-muted static-cell',
                renderCell: (r) => r.days_worked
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
                minWidth: 80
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
                minWidth: 80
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
                minWidth: 80
            },
            {
                key: 'days_half_day',
                header: 'Half Day',
                category: 'attendance',
                isStatic: false,
                field: 'days_half_day',
                inputType: 'number',
                inputClass: 'excel-input-center',
                isDayField: true,
                minWidth: 85
            },
            {
                key: 'days_on_leave',
                header: 'On Leave',
                category: 'attendance',
                isStatic: false,
                field: 'days_on_leave',
                inputType: 'number',
                inputClass: 'excel-input-center text-info',
                isDayField: true,
                minWidth: 85
            },
            {
                key: 'weekly_holidays',
                header: 'Weekly Holidays',
                category: 'attendance',
                isStatic: false,
                field: 'weekly_holidays',
                inputType: 'number',
                inputClass: 'excel-input-center text-muted',
                isDayField: true,
                minWidth: 110
            },
            {
                key: 'special_holidays',
                header: 'Special Holidays',
                category: 'attendance',
                isStatic: false,
                field: 'special_holidays',
                inputType: 'number',
                inputClass: 'excel-input-center text-muted',
                isDayField: true,
                minWidth: 110
            }
        ];

        // Dynamic Allowances (Editable)
        dynamicKeys.allowances.forEach(k => {
            columns.push({
                key: `allowance_${k}`,
                header: `Allowance: ${k}`,
                category: 'allowance',
                isStatic: false,
                field: 'allowances',
                subkey: k,
                inputType: 'number',
                inputClass: 'excel-input-num',
                minWidth: 110
            });
        });

        // Dynamic Overtime (Editable)
        dynamicKeys.overtime.forEach(k => {
            columns.push({
                key: `overtime_${k}`,
                header: `Overtime: ${k}`,
                category: 'allowance',
                isStatic: false,
                field: 'overtime',
                subkey: k,
                inputType: 'number',
                inputClass: 'excel-input-num',
                minWidth: 110
            });
        });

        // Dynamic Bonuses (Editable)
        dynamicKeys.bonuses.forEach(k => {
            columns.push({
                key: `bonus_${k}`,
                header: `Bonus: ${k}`,
                category: 'allowance',
                isStatic: false,
                field: 'bonuses',
                subkey: k,
                inputType: 'number',
                inputClass: 'excel-input-num',
                minWidth: 110
            });
        });

        // Dynamic Attendance Deductions (Read-only static cells)
        dynamicKeys.attendanceDeductions.forEach(k => {
            columns.push({
                key: `att_deduction_${k}`,
                header: `Att. Deduction: ${k}`,
                category: 'deduction',
                isStatic: true,
                alignClass: 'excel-num-cell-calc static-cell',
                minWidth: 110,
                renderCell: (r) => formatCurrency(r.attendance_deductions?.[k])
            });
        });

        // Dynamic Loan Deductions (Read-only static cells)
        dynamicKeys.loanDeductions.forEach(k => {
            columns.push({
                key: `loan_deduction_${k}`,
                header: `Loan: ${k}`,
                category: 'deduction',
                isStatic: true,
                alignClass: 'excel-num-cell-calc static-cell',
                minWidth: 110,
                renderCell: (r) => formatCurrency(r.loan_deductions?.[k])
            });
        });

        // Dynamic Advance Deductions (Read-only static cells)
        dynamicKeys.advanceDeductions.forEach(k => {
            columns.push({
                key: `advance_deduction_${k}`,
                header: `Advance: ${k}`,
                category: 'deduction',
                isStatic: true,
                alignClass: 'excel-num-cell-calc static-cell',
                minWidth: 110,
                renderCell: (r) => formatCurrency(r.advance_deductions?.[k])
            });
        });

        // Dynamic Tax Deductions (Read-only static cells)
        dynamicKeys.taxDeductions.forEach(k => {
            columns.push({
                key: `tax_deduction_${k}`,
                header: `Tax: ${k}`,
                category: 'deduction',
                isStatic: true,
                alignClass: 'excel-num-cell-calc static-cell',
                minWidth: 110,
                renderCell: (r) => formatCurrency(r.tax_deductions?.[k])
            });
        });

        // Dynamic Outstanding Deductions (Editable)
        dynamicKeys.outstandingDeductions.forEach(k => {
            columns.push({
                key: `outstanding_${k}`,
                header: `Outstanding: ${k}`,
                category: 'deduction',
                isStatic: false,
                field: 'outstanding_deductions_for_current_month',
                subkey: k,
                inputType: 'number',
                inputClass: 'excel-input-num',
                minWidth: 110
            });
        });

        // Calculated Gross, Deductions, Net, Payment Status summary columns
        columns.push(
            {
                key: 'gross_salary',
                header: 'Gross Salary',
                category: 'summary',
                isStatic: true,
                minWidth: 120,
                alignClass: 'excel-num-cell-calc fw-semibold text-dark static-cell',
                renderCell: (r) => formatCurrency(r.gross_salary)
            },
            {
                key: 'total_deductions',
                header: 'Total Deductions',
                category: 'summary',
                isStatic: true,
                minWidth: 120,
                alignClass: 'excel-num-cell-calc text-danger static-cell',
                renderCell: (r) => `-${formatCurrency(r.total_deductions)}`
            },
            {
                key: 'net_salary',
                header: 'Net Salary',
                category: 'summary',
                isStatic: true,
                minWidth: 120,
                alignClass: 'excel-num-cell-calc fw-bold text-primary static-cell',
                renderCell: (r) => formatCurrency(r.net_salary)
            },
            {
                key: 'is_paid',
                header: 'Paid',
                category: 'summary',
                isStatic: true,
                alignClass: 'excel-center-cell static-cell',
                renderCell: (r) => (
                    <span className={`badge ${r.is_paid ? 'bg-success bg-opacity-10 text-success' : 'bg-warning bg-opacity-10 text-warning'}`}>
                        {r.is_paid ? 'Paid' : 'Unpaid'}
                    </span>
                )
            },
            {
                key: 'payment_date',
                header: 'Payment Date',
                category: 'summary',
                isStatic: true,
                alignClass: 'excel-center-cell static-cell',
                renderCell: (r) => r.payment_date || '—'
            },
            {
                key: 'remarks',
                header: 'Remarks',
                category: 'summary',
                isStatic: false,
                field: 'remarks',
                inputType: 'text',
                minWidth: 150
            }
        );

        return columns;
    }, [dynamicKeys]);
};
