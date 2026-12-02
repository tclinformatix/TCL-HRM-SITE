import { formatAmount } from '@/utils/numberFormatter';
import { buildStandardLifecycleFields } from '@/components/modals/LifecycleActionModal';

export { toArray } from '../../../accounting/accounting-configuration/shared/normalize';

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

// ── Enums (mirrored from procurement/vendor_bill/models.py) ───────────────────
export const BILL_STATUSES = [
    { value: 'DRAFT', label: 'Draft' },
    { value: 'PENDING_APPROVAL', label: 'Pending Approval' },
    { value: 'POSTED', label: 'Posted' },
    { value: 'REJECTED', label: 'Rejected' },
    { value: 'REVERSED', label: 'Reversed' },
];

export const MATCH_STATUSES = [
    { value: 'MATCHED', label: 'Matched' },
    { value: 'VARIANCE', label: 'Variance (within tolerance)' },
    { value: 'EXCEPTION', label: 'Exception (over tolerance)' },
];

export const BILL_TYPES = [
    { value: 'GOODS', label: 'Goods (clears GR-IR / supplier AP)' },
    { value: 'FREIGHT', label: 'Freight / Landed cost' },
];

export const STATUS_COLORS = {
    DRAFT: 'secondary',
    PENDING_APPROVAL: 'warning',
    POSTED: 'success',
    REJECTED: 'danger',
    REVERSED: 'dark',
};

export const MATCH_COLORS = {
    MATCHED: 'success',
    VARIANCE: 'warning',
    EXCEPTION: 'danger',
};

/**
 * Valid lifecycle actions for a vendor bill, mirroring VendorBillService guards.
 * Approve / reject run through the signatory workflow (Signatory Approvals), not here.
 * Returns { key, label, variant, icon, needs } where `needs` flags an input modal.
 */
export const allowedActions = (bill) => {
    if (!bill) return [];
    const s = bill.status;
    const out = [];
    if (s === 'DRAFT') {
        out.push({ key: 'submitApproval', label: 'Submit for Approval', variant: 'primary', icon: 'solar:arrow-right-up-broken' });
    }
    if (s === 'POSTED') {
        out.push({ key: 'reverse', label: 'Reverse', variant: 'soft-danger', icon: 'solar:undo-left-round-broken', needs: 'reverse' });
    }
    return out;
};

/**
 * A bill is editable only while it is a DRAFT — mirrors VendorBillService.update_bill,
 * which refuses any other status. Submitting for approval locks it.
 */
export const isEditable = (bill) => bill?.status === 'DRAFT';

export const getVendorBillLifecycleModalProps = (vendorBillApi) => ({
    resolveTitle: (act) => `${act.label} · ${act.bill.bill_no}`,
    resolveSubtitle: (act) => `Payable ${fmt(act.bill.total_payable)} · ${act.bill.status_display || act.bill.status}`,
    resolveFields: (act) =>
        buildStandardLifecycleFields({
            needs: act.needs,
            actionLabel: act.label,
            entityLabel: 'bill',
            defaultDate: act.bill?.supplier_invoice_date,
            reversalHelpText: 'Posts a mirror entry and unwinds the AP booking.',
            reasonRequired: act.needs === 'reject',
        }),
    onSubmit: async (act, values) => {
        if (act.key === 'reject') {
            await vendorBillApi.bills.reject(act.bill.id, {
                rejection_reason: values.reason,
                reason: values.reason,
            });
        } else if (act.key === 'reverse') {
            await vendorBillApi.bills.reverse(act.bill.id, {
                reversal_date: values.reversal_date,
                reason: values.reason,
            });
        } else if (act.key === 'submitApproval') {
            // Guard against the former silent no-op if this key is ever routed here.
            await vendorBillApi.bills.submitApproval(act.bill.id);
        }
    },
});
