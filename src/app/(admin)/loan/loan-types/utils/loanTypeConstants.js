export const REPAYMENT_TYPE_OPTIONS = [
    { value: 'MONTHLY', label: 'Monthly Installments' },
    { value: 'QUARTERLY', label: 'Quarterly Installments' },
    { value: 'LUMP_SUM', label: 'Lump Sum' },
    { value: 'DEDUCTION', label: 'Salary Deduction' },
];

export const CALCULATION_TYPE_OPTIONS = [
    { value: 'FIXED', label: 'Fixed Amount' },
    { value: 'PERCENTAGE', label: 'Percentage of Salary' },
];

// Only consulted when the company has interest enabled in Loan Settings;
// FLAT with a 0% rate reproduces the pre-interest behaviour exactly, which
// is why it is the default.
export const INTEREST_METHOD_OPTIONS = [
    { value: 'FLAT', label: 'Flat Rate' },
    { value: 'REDUCING_BALANCE', label: 'Reducing Balance' },
];

export const MULTIPLE_OPTIONS = [
    { value: 'true', label: 'Multiple Allowed' },
    { value: 'false', label: 'Single Only' },
];

export const STATUS_OPTIONS = [
    { value: 'true', label: 'Active' },
    { value: 'false', label: 'Inactive' },
];

// The utils endpoint returns choices as { VALUE: 'Label' }.
export const choicesToOptions = (choices, fallback) => {
    if (Array.isArray(choices)) return choices;
    if (choices && typeof choices === 'object') {
        return Object.entries(choices).map(([value, label]) => ({ value, label }));
    }
    return fallback;
};

export const formatMaxLimit = (row) => {
    if (row?.max_loan_calculation_type === 'PERCENTAGE') {
        return row?.max_loan_percentage != null ? `${Number(row.max_loan_percentage)}% of salary` : '—';
    }
    const num = Number(row?.max_loan_amount);
    if (row?.max_loan_amount == null || isNaN(num)) return '—';
    return `৳${num.toLocaleString('en-BD', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};
