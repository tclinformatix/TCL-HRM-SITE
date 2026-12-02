import { formatAmount } from '@/utils/numberFormatter';
import { buildStandardLifecycleFields } from '@/components/modals/LifecycleActionModal';

export { toArray } from '../../accounting-configuration/shared/normalize';

export const fmt = (v) => formatAmount(v);

export const toOpt = (arr, getValue, getLabel) => (arr || []).map((i) => ({ value: getValue(i), label: getLabel(i) }));

/** CustomPageNumberPagination → { pagination:{…}, results:[…] }. */
export const parsePagination = (data) => {
    const p = data?.pagination || {};
    return {
        currentPage: p.current_page ?? data?.current_page ?? 1,
        totalPage: p.total_pages ?? data?.total_pages ?? 1,
        totalRecords: p.total_count ?? data?.count ?? 0,
    };
};

// ── Enums (mirrored from accounting/payment_management/models.py) ─────────────
export const PAYMENT_STATUSES = [
    { value: 'DRAFT', label: 'Draft' },
    { value: 'SUBMITTED', label: 'Submitted' },
    { value: 'APPROVED', label: 'Approved' },
    { value: 'RELEASED', label: 'Released' },
    { value: 'POSTED', label: 'Posted' },
    { value: 'REVERSED', label: 'Reversed' },
    { value: 'REJECTED', label: 'Rejected' },
    { value: 'CANCELLED', label: 'Cancelled' },
];

export const PAYMENT_TYPES = [
    { value: 'VENDOR', label: 'Vendor Payment' },
    { value: 'EMPLOYEE', label: 'Employee Payment' },
    { value: 'TAX', label: 'Tax Payment' },
    { value: 'UTILITY', label: 'Utility Payment' },
    { value: 'PROJECT', label: 'Project Payment' },
    { value: 'MISC', label: 'Miscellaneous Payment' },
];

export const PAYMENT_METHODS = [
    { value: 'EFT', label: 'Electronic Funds Transfer' },
    { value: 'CHEQUE', label: 'Cheque' },
    { value: 'CASH', label: 'Cash' },
    { value: 'RTGS', label: 'RTGS' },
    { value: 'BEFTN', label: 'BEFTN' },
    { value: 'WIRE', label: 'Wire Transfer' },
];

export const STATUS_COLORS = {
    DRAFT: 'secondary',
    SUBMITTED: 'warning',
    APPROVED: 'info',
    RELEASED: 'primary',
    POSTED: 'success',
    REVERSED: 'dark',
    REJECTED: 'danger',
    CANCELLED: 'secondary',
};

export const PAYABLE_STATUS_COLORS = {
    OUTSTANDING: 'secondary',
    BILLED: 'warning',
    PARTIALLY_PAID: 'info',
    FULLY_PAID: 'success',
    REVERSED: 'dark',
};

/**
 * Which lifecycle actions are valid for a payment, mirroring PaymentService guards.
 * The SUBMITTED → APPROVED step is intentionally NOT here — it is driven by the
 * dynamic signatory engine (SignatoryCard) on the detail view, not by a button.
 * Returns { key, label, variant, icon, needs } where `needs` flags an input modal.
 */
export const allowedActions = (payment) => {
    if (!payment) return [];
    const s = payment.status;
    const out = [];
    if (s === 'DRAFT') {
        out.push({ key: 'submit', label: 'Submit', variant: 'primary', icon: 'solar:arrow-right-up-broken' });
        out.push({ key: 'cancel', label: 'Cancel', variant: 'soft-secondary', icon: 'solar:close-circle-broken', needs: 'reason' });
    }
    if (s === 'SUBMITTED') {
        out.push({ key: 'cancel', label: 'Cancel', variant: 'soft-secondary', icon: 'solar:close-circle-broken', needs: 'reason' });
    }
    if (s === 'APPROVED') {
        out.push({ key: 'release', label: 'Release', variant: 'info', icon: 'solar:hand-money-broken' });
        out.push({ key: 'cancel', label: 'Cancel', variant: 'soft-secondary', icon: 'solar:close-circle-broken', needs: 'reason' });
    }
    if (s === 'RELEASED') {
        out.push({ key: 'post', label: 'Post', variant: 'success', icon: 'solar:check-circle-broken' });
    }
    if (s === 'POSTED') {
        out.push({ key: 'reverse', label: 'Reverse', variant: 'soft-danger', icon: 'solar:undo-left-round-broken', needs: 'reverse' });
    }
    return out;
};

export const getPaymentLifecycleModalProps = (paymentApi) => ({
    resolveTitle: (act) => `${act.label} payment ${act.payment.payment_no}`,
    resolveSubtitle: (act) => `Amount ${fmt(act.payment.amount)} · ${act.payment.status_display || act.payment.status}`,
    resolveFields: (act) =>
        buildStandardLifecycleFields({
            needs: act.needs,
            actionLabel: act.label,
            entityLabel: 'payment',
            defaultDate: act.payment?.payment_date,
            reversalHelpText: 'Posts a mirror entry and unwinds the AP settlement.',
            reasonRequired: false,
        }),
    onSubmit: async (act, values) => {
        if (act.key === 'cancel') {
            await paymentApi.payments.cancel(act.payment.id, values.reason);
        } else if (act.key === 'reverse') {
            await paymentApi.payments.reverse(act.payment.id, {
                reversal_date: values.reversal_date,
                reason: values.reason,
            });
        }
    },
});
