// Earned pay on the record sheet - the live twin of `attendance_rules.earned_pay`.
//
// A record with `salary_basis === 'EARNED'` pays the daily rate for each paid day:
//   Gross Pay    = earned base + benefits
//   earned base  = per_day_rate x paid days (present, late, paid leave, holidays at 100%;
//                  half day, unrecorded, absent at their attendance rule), never more than
//                  the salary, and exactly the salary when nothing is unpaid
//   Total Income = Gross Pay - penalties (attendance_deductions: the late penalty)
//
// The days not paid (Absent Deduction, ...) live in `unpaid_attendance`. They are shown in
// the attendance columns for information and are never subtracted - the pay was never
// earned. Records calculated before earned pay existed are `FULL` and keep the old sheet
// arithmetic (full salary, every attendance amount deducted).

import { roundTaka } from './roundTaka';

export const SALARY_BASIS_EARNED = 'EARNED';

/** Matches `attendance_rules.SHEET_FIXED_PAID_DAYS` - paid days the sheet cannot edit. */
const FIXED_PAID_DAYS = '_fixed_paid_days';

/** The attendance statuses the sheet edits (or derives), and the description each is unpaid under. */
const EDITABLE_STATUSES = [
    { status: 'present', field: 'days_present', unpaid: 'Present Day Deduction' },
    { status: 'late', field: 'days_late', unpaid: null },
    { status: 'half_day', field: 'days_half_day', unpaid: 'Half Day Deduction' },
    { status: 'absent', field: 'days_absent', unpaid: 'Absent Deduction' },
    { status: 'unrecorded', field: 'days_unrecorded', unpaid: 'Unrecorded Deduction' },
];

export const isEarnedBasis = (record) => record?.salary_basis === SALARY_BASIS_EARNED;

/**
 * Whether an attendance column's cell on this row is information only. On an EARNED row
 * every attendance amount except a penalty (the late deduction, or one the server put in
 * `attendance_deductions`) is unpaid salary, derived from the day counts.
 */
export const isUnpaidAttendanceCell = (record, key) =>
    isEarnedBasis(record)
    && key !== 'Late Deduction'
    && !EDITABLE_UNPAID.has(key)
    && !Object.prototype.hasOwnProperty.call(record?.attendance_deductions || {}, key);

/**
 * The unpaid amounts an operator can type over; every other unpaid figure is derived.
 * Matches `attendance_rules.OPERATOR_UNPAID_STATUSES` on the server.
 */
export const EDITABLE_UNPAID = new Set(['Unpaid Days (Not Employed)', 'Absent Deduction', 'Unrecorded Deduction']);

/** Whether an edit to this field re-prices the unpaid amounts, replacing any typed over. */
export const repricesUnpaid = (field) => field === 'base_salary' || String(field || '').startsWith('days_');

const num = (value) => parseFloat(value) || 0;

/**
 * Re-price an EARNED row from its (possibly edited) day counts.
 * Returns `{ earnedBase, unpaid }`; `unpaid` keeps the server's figures for what the
 * sheet cannot edit (not-employed days, unpaid leave) and recomputes the rest.
 */
export const recomputeEarnedPay = (record, triggerField = null) => {
    // An amount the operator can type over stands - typed, or as the server priced it -
    // until a day count or the salary changes.
    const reprice = repricesUnpaid(triggerField);
    const rate = num(record.per_day_rate);
    const rates = record.attendance_pay_rates || {};
    const pct = (status) => (rates[status] === undefined ? 100 : num(rates[status]));
    const salary = num(record.base_salary);

    let paidDays = num(rates[FIXED_PAID_DAYS]);
    const unpaid = { ...(record.unpaid_attendance || {}) };

    EDITABLE_STATUSES.forEach(({ status, field, unpaid: description }) => {
        const count = num(record[field]);
        const share = pct(status);
        paidDays += (count * share) / 100;
        if (!description) return;
        if (EDITABLE_UNPAID.has(description) && !reprice) return;
        const lost = roundTaka((rate * count * (100 - share)) / 100);
        if (lost > 0) unpaid[description] = lost;
        else delete unpaid[description];
    });

    // Monthly salary less every unpaid day - the twin of `attendance_rules.earned_pay`.
    const totalUnpaid = Object.values(unpaid).reduce((sum, value) => sum + num(value), 0);
    return { earnedBase: Math.max(0, roundTaka(salary - totalUnpaid)), unpaid };
};
