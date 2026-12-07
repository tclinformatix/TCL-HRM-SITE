import { formatAmount } from '@/utils/numberFormatter';
import { buildStandardLifecycleFields } from '@/components/modals/LifecycleActionModal';

export { toArray } from '../../../accounting/accounting-configuration/shared/normalize';

export const fmt = (v) => formatAmount(v);

export const toOpt = (arr, getValue, getLabel) =>
  (arr || []).map((item) => ({ value: getValue(item), label: getLabel(item) }));

// Enums mirrored from procurement/vendor_bill/models.py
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

export const allowedActions = (bill) => {
  if (!bill) return [];
  const s = bill.status;
  const out = [];
  if (s === 'DRAFT') {
    out.push({
      key: 'submitApproval',
      label: 'Submit for Approval',
      variant: 'primary',
      icon: 'solar:arrow-right-up-broken',
    });
  }
  if (s === 'POSTED') {
    out.push({
      key: 'reverse',
      label: 'Reverse',
      variant: 'soft-danger',
      icon: 'solar:undo-left-round-broken',
      needs: 'reverse',
    });
  }
  return out;
};

export const isEditable = (bill) => bill?.status === 'DRAFT';

export const getVendorBillLifecycleModalProps = (api) => ({
  resolveTitle: (act) => `${act.label} · ${act.bill.bill_no}`,
  resolveSubtitle: (act) =>
    `Payable ${fmt(act.bill.total_payable)} · ${act.bill.status_display || act.bill.status}`,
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
      await api.bills.reject(act.bill.id, {
        rejection_reason: values.reason,
        reason: values.reason,
      });
    } else if (act.key === 'reverse') {
      await api.bills.reverse(act.bill.id, {
        reversal_date: values.reversal_date,
        reason: values.reason,
      });
    } else if (act.key === 'submitApproval') {
      await api.bills.submitApproval(act.bill.id);
    }
  },
});
