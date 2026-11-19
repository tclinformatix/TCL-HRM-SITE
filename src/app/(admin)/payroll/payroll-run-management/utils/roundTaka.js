// Payroll's rounding rule, as the backend applies it (service_payroll/utils/utils_payroll/money.py):
// whole taka, a fraction of .5 or more rounds up, less rounds down.
//
// The server rounds every amount typed on the sheet when it saves the row. Rounding the
// same way here, the moment an edit is committed, keeps the row's live totals equal to
// what the save will return instead of showing paisa until the round trip.

// The record sheet's money fields - the same list as `PayrollUtils.RECORD_INPUT_AMOUNT_FIELDS`
// and `RECORD_INPUT_AMOUNT_DICTS`. Day counts and remarks are deliberately not in it.
export const MONEY_FIELDS = new Set([
    'base_salary', 'gross_salary',
    'allowances', 'overtime', 'bonuses', 'remaining_amount_after_company_tax_policy',
    'attendance_deductions', 'unpaid_attendance', 'regular_deductions', 'tax_deductions', 'loan_deductions',
    'advance_deductions', 'outstanding_deductions',
]);

// Half away from zero, like Python's ROUND_HALF_UP. Math.round alone takes -2.5 to -2.
// Anything that is not a number (an empty cell) is returned as it is.
export const roundTaka = (value) => {
    if (value === '' || value === null || value === undefined) return value;
    const number = parseFloat(value);
    if (Number.isNaN(number)) return value;
    return Math.sign(number) * Math.round(Math.abs(number));
};

export const roundIfMoney = (field, value) => (MONEY_FIELDS.has(field) ? roundTaka(value) : value);
