import { formatAmount } from '@/utils/numberFormatter';

/** Re-export the shared list normaliser. */
export { toArray } from '../../accounting-configuration/shared/normalize';

export const fmt = (v) => formatAmount(v);

export const toOpt = (arr, getValue, getLabel) => arr.map((i) => ({ value: getValue(i), label: getLabel(i) }));

// ── Enums (mirrored from accounting/bank_management/models.py) ────────────────
// Bank.status
export const BANK_STATUS_OPTIONS = [
    { value: 'ACTIVE', label: 'Active' },
    { value: 'INACTIVE', label: 'Inactive' },
];

// BankAccountStatus
export const ACCOUNT_STATUS_OPTIONS = [
    { value: 'ACTIVE', label: 'Active' },
    { value: 'DORMANT', label: 'Dormant' },
    { value: 'FROZEN', label: 'Frozen' },
    { value: 'CLOSED', label: 'Closed' },
];

// BankAccount.ACCOUNT_TYPE_CHOICES
export const ACCOUNT_TYPE_OPTIONS = [
    { value: 'current_account', label: 'Current Account' },
    { value: 'checking_account', label: 'Checking Account' },
    { value: 'savings_account', label: 'Savings Account' },
    { value: 'salary_account', label: 'Salary Account' },
    { value: 'payroll_account', label: 'Payroll Account' },
    { value: 'project_account', label: 'Project Account' },
    { value: 'escrow_account', label: 'Escrow Account' },
    { value: 'foreign_currency_account', label: 'Foreign Currency Account' },
    { value: 'loan_account', label: 'Loan Account' },
    { value: 'fdr_account', label: 'FDR Account' },
    { value: 'merchant_account', label: 'Merchant Account' },
    { value: 'awca', label: 'Al-Wadeeah Current Account (AWCA)' },
    { value: 'snd', label: 'Special/Short Notice Deposit Account (SND)' },
];

/** Bootstrap badge color per status (banks + accounts share the same vocabulary). */
export const STATUS_COLORS = {
    ACTIVE: 'success',
    INACTIVE: 'secondary',
    DORMANT: 'warning',
    FROZEN: 'info',
    CLOSED: 'danger',
};

// ── Pagination (CustomPageNumberPagination → {pagination:{…}, results:[…]}) ────
// Same shape requisition-list consumes.
export const EMPTY_PAGINATION = { currentPage: 1, totalPage: 1, previousPage: null, nextPage: null, totalData: 0 };

export const parsePagination = (data) => {
    const p = data?.pagination || {};
    return {
        currentPage: p.current_page ?? 1,
        totalPage: p.total_pages ?? 1,
        previousPage: p.previous_page ?? null,
        nextPage: p.next_page ?? null,
        totalData: p.total_count ?? 0,
    };
};
