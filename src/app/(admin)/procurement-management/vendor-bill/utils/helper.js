import { formatAmount } from '@/utils/numberFormatter';

export { toArray } from '../../../accounting/accounting-configuration/shared/normalize';

export const fmt = (v) => formatAmount(v);

export const toOpt = (arr, getValue, getLabel) => (arr || []).map((i) => ({
 value: getValue(i),
label: getLabel(i) 
}));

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
    {
 value: 'DRAFT',
label: 'Draft' 
},
    {
 value: 'PENDING_APPROVAL',
label: 'Pending Approval' 
},
    {
 value: 'POSTED',
label: 'Posted' 
},
    {
 value: 'REJECTED',
label: 'Rejected' 
},
    {
 value: 'REVERSED',
label: 'Reversed' 
},
];

export const MATCH_STATUSES = [
    {
 value: 'MATCHED',
label: 'Matched' 
},
    {
 value: 'VARIANCE',
label: 'Variance (within tolerance)' 
},
    {
 value: 'EXCEPTION',
label: 'Exception (over tolerance)' 
},
];

export const BILL_TYPES = [
    {
 value: 'GOODS',
label: 'Goods (clears GR-IR / supplier AP)' 
},
    {
 value: 'FREIGHT',
label: 'Freight / Landed cost' 
},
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
 * The PENDING_APPROVAL → POSTED step runs through the backend posting cascade.
 * Returns { key, label, variant, icon, needs } where `needs` flags an input modal.
 */
export const allowedActions = (bill) => {
    if (!bill) return [];
    const s = bill.status;
    const out = [];
    if (s === 'DRAFT') {
        out.push({
 key: 'submitApproval',
label: 'Submit for Approval',
variant: 'primary',
icon: 'solar:arrow-right-up-broken' 
});
        out.push({
 key: 'reject',
label: 'Reject',
variant: 'soft-danger',
icon: 'solar:close-circle-broken',
needs: 'reject' 
});
    }
    if (s === 'PENDING_APPROVAL') {
        out.push({
 key: 'reject',
label: 'Reject',
variant: 'soft-danger',
icon: 'solar:close-circle-broken',
needs: 'reject' 
});
    }
    if (s === 'POSTED') {
        out.push({
 key: 'reverse',
label: 'Reverse',
variant: 'soft-danger',
icon: 'solar:undo-left-round-broken',
needs: 'reverse' 
});
    }
    return out;
};
