/**
 * The record sheet's bottom summary, broken down by where the money actually went.
 *
 * The five headline tiles (gross salary, gross pay, total income, total deductions, net
 * wages) answer "how much", never "of what". With a dozen deduction columns on screen,
 * reconciling a total against them meant adding up a column by eye.
 *
 * Every earning and deduction on a record is a `{description: amount}` object whose keys
 * are per-company configuration, so the breakdown has to be derived at render time rather
 * than declared. The rows come out in the order the engine applied them — see
 * `deductionOrder.js` for why that order cannot be read off the JSON.
 *
 * Sums run over the records passed in, which is the *filtered* set: with a location filter
 * active the breakdown describes that location, matching what is on screen.
 */

import { DEDUCTION_FAMILY_ORDER, mergeDeductionOrder, orderWithinFamily, carriedToNextPeriod } from './deductionOrder';

/** Human labels for the deduction families, in waterfall order. */
export const FAMILY_LABELS = {
    attendance_deductions: 'Attendance',
    regular_deductions: 'Regular Deductions',
    tax_deductions: 'Tax',
    loan_deductions: 'Loan Recovery',
    advance_deductions: 'Advance Recovery',
    outstanding_deductions: 'Arrears Recovered',
};

const toNumber = (value) => {
    const num = parseFloat(value);
    return Number.isNaN(num) ? 0 : num;
};

/**
 * Sum one `{description: amount}` field across records, per description.
 *
 * `field` may also be a function taking the record, for a blob that is derived rather than
 * stored — see `carriedToNextPeriod`.
 */
const sumByKey = (records, field, keys) => {
    const totals = new Map();
    records.forEach((record) => {
        const blob = (typeof field === 'function' ? field(record) : record?.[field]) || {};
        Object.entries(blob).forEach(([key, amount]) => {
            totals.set(key, (totals.get(key) || 0) + toNumber(amount));
        });
    });

    // Ordered keys first; anything unexpected still shows rather than vanishing.
    const ordered = orderWithinFamily(Array.from(totals.keys()), keys || []);
    return ordered.map((key) => ({ label: key, amount: totals.get(key) || 0 }));
};

const sumField = (records, field) =>
    records.reduce((sum, record) => sum + Math.max(0, toNumber(record?.[field])), 0);

export const buildSummaryBreakdown = (records = []) => {
    const order = mergeDeductionOrder(records);

    const earnings = [
        { label: 'Base Salary', amount: sumField(records, 'base_salary') },
        ...sumByKey(records, 'allowances'),
        ...sumByKey(records, 'overtime'),
        ...sumByKey(records, 'bonuses'),
    ].filter((row) => row.amount !== 0);

    const deductionGroups = DEDUCTION_FAMILY_ORDER.map((family) => {
        const rows = sumByKey(records, family, order[family]);
        return {
            family,
            label: FAMILY_LABELS[family] || family,
            rows,
            subtotal: rows.reduce((sum, row) => sum + row.amount, 0),
        };
    }).filter((group) => group.rows.length > 0);

    // What this month could not collect and pushed into the next one. Reported separately:
    // it is not a deduction taken, it is one that could not be. Derived rather than read off
    // the record, so arrears brought in and only part-paid are counted too.
    const carriedForward = sumByKey(records, carriedToNextPeriod);

    return {
        earnings,
        earningsTotal: earnings.reduce((sum, row) => sum + row.amount, 0),
        deductionGroups,
        // The record's own cached total_deductions — which *includes* attendance, unlike
        // the sheet's "Total" column. The per-family subtotals above must reconcile to
        // this, which is the entire point of showing them.
        deductionsTotal: sumField(records, 'total_deductions'),
        // The sheet's "Total" column: the same deductions minus attendance, because the
        // Total Income figure below has already taken those off. This is what the
        // Income/Deductions/Net trio has to use, or it reports attendance twice and the
        // three numbers do not tie.
        afterIncomeTotal: sumField(records, 'total'),
        carriedForward,
        carriedForwardTotal: carriedForward.reduce((sum, row) => sum + row.amount, 0),
        grossPay: sumField(records, 'gross_salary'),
        totalIncome: sumField(records, 'total_income'),
        netWages: sumField(records, 'net_salary'),
        employeeCount: records.length,
    };
};
