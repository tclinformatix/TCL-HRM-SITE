import { mergeDeductionOrder, orderWithinFamily, orderCarriedForward, carriedToNextPeriod } from './deductionOrder';

/**
 * Every component key present across `records`, grouped by family and put in the order the
 * deductions were applied. The record sheet builds its dynamic columns from this, and the
 * simulation's component breakdown reads it so both group a payroll the same way.
 */
export const buildDynamicKeys = (records) => {
    const allowanceKeys = new Set();
    const overtimeKeys = new Set();
    const bonusKeys = new Set();
    // Absent, Late and Unrecorded always have a column: the sheet's Absent/Late Deduction
    // block shows all three whether or not anybody on this run was charged for them.
    const attendanceDeductionKeys = new Set(['Absent Deduction', 'Late Deduction', 'Unrecorded Deduction']);
    const taxKeys = new Set();
    const loanKeys = new Set();
    const advanceKeys = new Set();
    const outstandingKeys = new Set();
    const leaveKeys = new Set();
    const remainingTaxKeys = new Set();
    const regularDeductionKeys = new Set();
    const outstandingDeductionKeys = new Set();
    const arrearsOwedKeys = new Set();
    // Families with an amount collected from earlier payrolls on some row, so the optional
    // Carried columns (attendance, other deductions, unclassified) appear only when used.
    const carriedFamilies = new Set();

    records.forEach(r => {
        Object.keys(r.allowances || {}).forEach(k => allowanceKeys.add(k));
        Object.keys(r.overtime || {}).forEach(k => overtimeKeys.add(k));
        Object.keys(r.bonuses || {}).forEach(k => bonusKeys.add(k));
        Object.keys(r.attendance_deductions || {}).forEach(k => attendanceDeductionKeys.add(k));
        Object.keys(r.original_attendance_deductions || {}).forEach(k => attendanceDeductionKeys.add(k));
        // Earned pay keeps the unpaid days (Absent Deduction, ...) apart from the penalties,
        // for information only. They are shown in the same attendance columns.
        Object.keys(r.unpaid_attendance || {}).forEach(k => attendanceDeductionKeys.add(k));
        Object.keys(r.tax_deductions || {}).forEach(k => taxKeys.add(k));
        Object.keys(r.original_tax_deductions || {}).forEach(k => taxKeys.add(k));
        Object.keys(r.loan_deductions || {}).forEach(k => loanKeys.add(k));
        Object.keys(r.original_loan_deductions || {}).forEach(k => loanKeys.add(k));
        Object.keys(r.advance_deductions || {}).forEach(k => advanceKeys.add(k));
        Object.keys(r.original_advance_deductions || {}).forEach(k => advanceKeys.add(k));
        // Everything handed to the next period, which includes arrears brought in and
        // only part-paid. Keyed off the stored field alone, a month that billed nothing
        // new and cleared part of an arrear produced no carry-forward column at all.
        Object.keys(carriedToNextPeriod(r)).forEach(k => outstandingKeys.add(k));
        Object.keys(r.original_outstanding_deductions_for_current_month || {}).forEach(k => outstandingKeys.add(k));
        Object.keys(r.leave || {}).forEach(k => leaveKeys.add(k));
        Object.keys(r.remaining_amount_after_company_tax_policy || {}).forEach(k => remainingTaxKeys.add(k));
        Object.keys(r.regular_deductions || {}).forEach(k => regularDeductionKeys.add(k));
        Object.keys(r.original_regular_deductions || {}).forEach(k => regularDeductionKeys.add(k));
        Object.keys(r.outstanding_deductions || {}).forEach(k => outstandingDeductionKeys.add(k));
        Object.keys(r.arrears_owed_at_period_start || {}).forEach(k => arrearsOwedKeys.add(k));
        Object.entries(r.carried_by_family || {}).forEach(([family, keys]) => {
            if (Object.values(keys || {}).some(v => (parseFloat(v) || 0) > 0)) carriedFamilies.add(family);
        });
    });

    // The deduction columns are ordered by what the backend reports, not by the order
    // the keys came out of the JSON. Postgres stores those blobs as jsonb, which sorts
    // keys by length and then bytes — so without this the deduction columns appear in
    // an order nobody chose and which can differ between records. See
    // utils/deductionOrder.js.
    const order = mergeDeductionOrder(records);

    return {
        allowances: Array.from(allowanceKeys),
        overtime: Array.from(overtimeKeys),
        bonuses: Array.from(bonusKeys),
        // Absent then Late first, as the sheet has always shown them; an EARNED run's line
        // items rank only the penalties, so the unpaid days need the explicit lead.
        attendanceDeductions: orderWithinFamily(
            Array.from(attendanceDeductionKeys),
            [...new Set(['Unpaid Days (Not Employed)', 'Absent Deduction', 'Late Deduction', 'Unrecorded Deduction',
                ...(order.attendance_deductions || [])])],
        ),
        taxDeductions: orderWithinFamily(Array.from(taxKeys), order.tax_deductions),
        loanDeductions: orderWithinFamily(Array.from(loanKeys), order.loan_deductions),
        advanceDeductions: orderWithinFamily(Array.from(advanceKeys), order.advance_deductions),
        outstandingDeductionsCurrentMonth: orderCarriedForward(Array.from(outstandingKeys), order),
        leave: Array.from(leaveKeys),
        remainingTax: Array.from(remainingTaxKeys),
        regularDeductions: orderWithinFamily(Array.from(regularDeductionKeys), order.regular_deductions),
        outstandingDeductions: orderWithinFamily(Array.from(outstandingDeductionKeys), order.outstanding_deductions),
        // Same keys the carried-forward columns use, so they order the same way:
        // "Outstanding X" belongs beside wherever X sits in the deduction order.
        arrearsOwed: orderCarriedForward(Array.from(arrearsOwedKeys), order),
        carriedFamilies: Array.from(carriedFamilies)
    };
};
