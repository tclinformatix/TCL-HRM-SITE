import { formatAmount } from '@/utils/numberFormatter';
import { todayDhaka } from '@/utils/dhakaDate';

export { toArray } from '../../accounting-configuration/shared/normalize';

export const fmt = (v) => formatAmount(v);

export const toOpt = (arr, getValue, getLabel) => (arr || []).map((i) => ({ value: getValue(i), label: getLabel(i) }));

/** CustomPageNumberPagination → { pagination:{…}, results:[…] }. */
export const EMPTY_PAGINATION = { currentPage: 1, totalPage: 1, totalRecords: 0 };

export const parsePagination = (data) => {
    const p = data?.pagination || {};
    return {
        currentPage: p.current_page ?? data?.current_page ?? 1,
        totalPage: p.total_pages ?? data?.total_pages ?? 1,
        totalRecords: p.total_count ?? data?.count ?? 0,
    };
};

/** Flatten the chart-of-accounts response (which may be grouped) into a flat list. */
export const flattenAccounts = (res) => {
    if (Array.isArray(res)) return res;
    if (Array.isArray(res?.data)) return res.data;
    if (Array.isArray(res?.results)) return res.results;
    const out = [];
    if (Array.isArray(res?.mother_coa)) out.push(...res.mother_coa);
    if (res?.entity_coa && typeof res.entity_coa === 'object') {
        Object.values(res.entity_coa).forEach((v) => Array.isArray(v) && out.push(...v));
    }
    return out;
};

// ── Enums (mirrored from accounting/cheque_management/models.py) ──────────────
export const DIRECTIONS = [
    { value: 'ISSUED', label: 'Issued (outgoing)' },
    { value: 'RECEIVED', label: 'Received (incoming)' },
];

export const CHEQUE_STATUSES = [
    { value: 'DRAFT', label: 'Draft' },
    { value: 'ISSUED', label: 'Issued' },
    { value: 'PRESENTED', label: 'Presented' },
    { value: 'CLEARED', label: 'Cleared' },
    { value: 'BOUNCED', label: 'Bounced' },
    { value: 'STOPPED', label: 'Stopped' },
    { value: 'RECEIVED', label: 'Received' },
    { value: 'DEPOSITED', label: 'Deposited' },
    { value: 'CANCELLED', label: 'Cancelled' },
];

export const BOUNCE_REASONS = [
    { value: 'INSUFFICIENT_FUNDS', label: 'Insufficient funds' },
    { value: 'SIGNATURE_MISMATCH', label: 'Signature mismatch' },
    { value: 'STALE_CHEQUE', label: 'Stale cheque' },
    { value: 'STOP_PAYMENT', label: 'Stop payment' },
    { value: 'OTHER', label: 'Other' },
];

export const STATUS_COLORS = {
    DRAFT: 'secondary',
    ISSUED: 'primary',
    PRESENTED: 'info',
    CLEARED: 'success',
    BOUNCED: 'danger',
    STOPPED: 'dark',
    RECEIVED: 'primary',
    DEPOSITED: 'info',
    CANCELLED: 'secondary',
};

/**
 * Which lifecycle actions are valid for a cheque, mirroring ChequeService guards.
 * Returns an array of { key, label, variant, icon, needs } where `needs` flags a
 * modal (reason / clear_date / bounce).
 */
export const allowedActions = (cheque) => {
    if (!cheque) return [];
    const s = cheque.status;
    const issued = cheque.direction === 'ISSUED';
    const out = [];

    if (issued) {
        if (s === 'DRAFT') {
            out.push({ key: 'issue', label: 'Issue', variant: 'primary', icon: 'solar:arrow-right-up-broken' });
            out.push({ key: 'cancel', label: 'Cancel', variant: 'soft-secondary', icon: 'solar:close-circle-broken', needs: 'reason' });
        }
        if (s === 'ISSUED') {
            out.push({ key: 'present', label: 'Present', variant: 'info', icon: 'solar:hand-money-broken' });
            out.push({ key: 'stop', label: 'Stop', variant: 'soft-dark', icon: 'solar:forbidden-circle-broken', needs: 'reason' });
        }
        if (s === 'PRESENTED') {
            out.push({ key: 'stop', label: 'Stop', variant: 'soft-dark', icon: 'solar:forbidden-circle-broken', needs: 'reason' });
        }
        if (cheque.is_post_dated && (s === 'DRAFT' || s === 'ISSUED')) {
            out.push({ key: 'postDuePdc', label: 'Post PDC', variant: 'soft-primary', icon: 'solar:calendar-mark-broken' });
        }
    } else {
        if (s === 'RECEIVED') {
            out.push({ key: 'deposit', label: 'Deposit', variant: 'info', icon: 'solar:download-minimalistic-broken' });
            out.push({ key: 'receivePost', label: 'Post Receipt', variant: 'soft-primary', icon: 'solar:bill-check-broken' });
            out.push({ key: 'cancel', label: 'Cancel', variant: 'soft-secondary', icon: 'solar:close-circle-broken', needs: 'reason' });
        }
    }

    // Clear / bounce apply to both directions in the in-flight states.
    if (['ISSUED', 'PRESENTED', 'RECEIVED', 'DEPOSITED'].includes(s)) {
        out.push({ key: 'clear', label: 'Clear', variant: 'success', icon: 'solar:check-circle-broken', needs: 'clear' });
        out.push({ key: 'bounce', label: 'Bounce', variant: 'soft-danger', icon: 'solar:bell-bing-broken', needs: 'bounce' });
    }
    return out;
};

export const getChequeLifecycleModalProps = (chequeApi) => ({
    resolveTitle: (act) => `${act.label} cheque #${act.cheque.cheque_number}`,
    resolveSubtitle: (act) => `Amount ${fmt(act.cheque.amount)} · ${act.cheque.status_display || act.cheque.status}`,
    cancelLabel: 'Cancel',
    cancelVariant: 'outline-secondary',
    errorDisplay: 'toast',
    resolveFields: (act) => {
        if (act.needs === 'clear') {
            return [
                {
                    name: 'clear_date',
                    label: 'Clearing Date',
                    type: 'date',
                    defaultValue: todayDhaka(),
                    helpText: 'Posts the stage-2 clearing entry to the bank GL.',
                },
            ];
        }
        if (act.needs === 'bounce') {
            return [
                {
                    name: 'bounce_reason',
                    label: 'Reason',
                    type: 'dropdown',
                    options: BOUNCE_REASONS,
                    defaultValue: 'INSUFFICIENT_FUNDS',
                    placeholder: 'Select Reason...',
                },
                {
                    name: 'fee_amount',
                    label: 'Bank charge / fee (optional)',
                    type: 'number',
                    step: '0.01',
                    min: '0',
                    placeholder: '0.00',
                },
                {
                    name: 'note',
                    label: 'Note',
                    type: 'textarea',
                    rows: 2,
                },
            ];
        }
        if (act.needs === 'reason') {
            return [
                {
                    name: 'reason',
                    label: 'Reason',
                    type: 'textarea',
                    rows: 2,
                    placeholder: `Why are you ${act.label.toLowerCase()}ing this cheque?`,
                },
            ];
        }
        return [];
    },
    onSubmit: async (act, values) => {
        if (act.needs === 'clear') {
            await chequeApi.cheques.clear(act.cheque.id, values.clear_date);
        } else if (act.needs === 'bounce') {
            await chequeApi.cheques.bounce(act.cheque.id, {
                reason: values.bounce_reason,
                note: values.note,
                fee_amount: values.fee_amount ? Number(values.fee_amount) : 0,
            });
        } else if (act.key === 'stop') {
            await chequeApi.cheques.stop(act.cheque.id, values.reason);
        } else if (act.key === 'cancel') {
            await chequeApi.cheques.cancel(act.cheque.id, values.reason);
        }
    },
});
