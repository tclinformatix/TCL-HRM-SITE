import {
  DETAILS_ACTIONS,
  PERMISSIONS,
  formatAmount as fmt,
  sumMoney,
  todayDhaka,
} from '@/core';
import { hasSignatoryData } from '@/components/signatory/SignatoryCard';
import { renderAdjustmentVoucher } from '../components/detailRenderers';

export function computeAdjustmentTotals(record) {
  const lines = Array.isArray(record?.lines) ? record.lines : [];
  return {
    amount: sumMoney(lines, 2, (l) => l?.amount ?? 0),
    ait: sumMoney(lines, 2, (l) => l?.ait_released ?? 0),
    ap: sumMoney(lines, 2, (l) => l?.ap_settled ?? 0),
  };
}

export const VENDOR_ADJUSTMENT_DETAIL_ACTIONS = [
  {
    key: DETAILS_ACTIONS.EDIT,
    permission: PERMISSIONS.CREATE,
    placement: 'dropdown',
    variant: 'warning',
    icon: 'solar:pen-broken',
    label: 'Edit',
    statusFallback: (s) => String(s || '').toUpperCase() === 'DRAFT',
  },
  {
    key: DETAILS_ACTIONS.SUBMIT,
    permission: PERMISSIONS.SUBMIT,
    apiMethod: 'submit',
    placement: 'primary',
    variant: 'primary',
    icon: 'solar:square-arrow-right-up-broken',
    label: 'Submit',
    visibleWhen: (record) =>
      String(record?.status || '').toUpperCase() === 'DRAFT' &&
      !hasSignatoryData(record?.signatory_details),
    confirm: {
      title: 'Submit Vendor Adjustment',
      message:
        'Submit this adjustment for approval? The approver must be someone other than you.',
      confirmLabel: 'Submit',
      variant: 'primary',
      irreversible: false,
    },
  },
  {
    key: DETAILS_ACTIONS.APPROVE,
    permission: PERMISSIONS.APPROVE,
    apiMethod: 'approve',
    placement: 'primary',
    variant: 'info',
    icon: 'solar:check-circle-broken',
    label: 'Approve',
    visibleWhen: (record) =>
      String(record?.status || '').toUpperCase() === 'SUBMITTED' &&
      !hasSignatoryData(record?.signatory_details),
    confirm: {
      title: 'Approve Vendor Adjustment',
      message:
        'Approve this adjustment? The approver must be someone other than the submitter.',
      confirmLabel: 'Approve',
      variant: 'info',
      irreversible: false,
    },
  },
  {
    key: DETAILS_ACTIONS.REJECT,
    permission: PERMISSIONS.REJECT,
    apiMethod: 'reject',
    placement: 'primary',
    variant: 'soft-danger',
    icon: 'solar:close-square-broken',
    label: 'Reject',
    visibleWhen: (record) =>
      ['SUBMITTED', 'APPROVED'].includes(String(record?.status || '').toUpperCase()) &&
      !hasSignatoryData(record?.signatory_details),
    requiresReason: true,
    reasonRequired: true,
    reasonField: 'rejection_reason',
    reasonLabel: 'Rejection Reason',
    reasonPlaceholder: 'Explain why this adjustment is being sent back…',
    confirm: {
      title: 'Reject Vendor Adjustment',
      message: 'Send this adjustment back to draft?',
      confirmLabel: 'Reject',
      variant: 'danger',
    },
  },
  {
    key: DETAILS_ACTIONS.POST,
    permission: PERMISSIONS.POST,
    apiMethod: 'post',
    placement: 'primary',
    variant: 'success',
    icon: 'solar:check-circle-broken',
    label: 'Post',
    statusFallback: (s) => String(s || '').toUpperCase() === 'APPROVED',
    confirm: {
      title: 'Post Vendor Adjustment',
      message:
        'Post this adjustment to the general ledger? It settles the bills from the advances and cannot be edited afterwards.',
      confirmLabel: 'Post',
      variant: 'success',
      icon: 'solar:check-circle-broken',
      irreversible: true,
    },
  },
  {
    key: DETAILS_ACTIONS.CANCEL,
    permission: PERMISSIONS.CANCEL,
    apiMethod: 'cancel',
    placement: 'dropdown',
    variant: 'soft-secondary',
    icon: 'solar:close-circle-broken',
    label: 'Cancel',
    visibleWhen: (record) =>
      ['DRAFT', 'SUBMITTED', 'APPROVED'].includes(
        String(record?.status || '').toUpperCase()
      ),
    requiresReason: true,
    reasonRequired: true,
    reasonField: 'reason',
    reasonLabel: 'Cancellation Reason',
    reasonPlaceholder: 'Enter reason for cancelling…',
    confirm: {
      title: 'Cancel Vendor Adjustment',
      message: 'Cancel this vendor adjustment?',
      confirmLabel: 'Cancel',
      variant: 'danger',
    },
  },
  {
    key: DETAILS_ACTIONS.REVERSE,
    permission: PERMISSIONS.REVERSE,
    apiMethod: 'reverse',
    placement: 'primary',
    variant: 'soft-danger',
    icon: 'solar:undo-left-round-broken',
    label: 'Reverse',
    visibleWhen: (record) =>
      String(record?.status || '').toUpperCase() === 'POSTED',
    requiresReason: true,
    reasonRequired: true,
    reasonField: 'reason',
    reasonLabel: 'Reversal Reason',
    reasonPlaceholder: 'Explain why this adjustment is being reversed…',
    promptFields: [
      {
        name: 'reversal_date',
        label: 'Reversal Date',
        type: 'date',
        required: true,
        defaultValue: todayDhaka(),
        col: 12,
      },
    ],
    confirm: {
      title: 'Reverse Vendor Adjustment',
      message:
        'Posts a mirror voucher and puts the amounts back on the bills and credits.',
      confirmLabel: 'Reverse',
      variant: 'danger',
    },
  },
  DETAILS_ACTIONS.HISTORY,
];

export const buildVendorAdjustmentStats = (record) => {
  if (!record) return [];
  const totals = computeAdjustmentTotals(record);
  return [
    {
      label: 'Credit Used',
      value: fmt(totals.amount || record.total_amount || 0),
      sub: `${(record.lines || []).length} allocation line${
        (record.lines || []).length === 1 ? '' : 's'
      }`,
      icon: 'solar:scale-broken',
      variant: 'primary',
    },
    {
      label: 'AP Settled on Bills',
      value: fmt(totals.ap),
      sub: 'Reduces open bill payables',
      icon: 'solar:bill-check-broken',
      variant: 'success',
    },
    {
      label: 'Bill AIT Released',
      value: fmt(totals.ait),
      sub: 'Prevents double AIT withholding',
      icon: 'solar:shield-check-broken',
      variant: 'info',
    },
    {
      label: 'Adjustment Date',
      value: record.adjustment_date || '—',
      sub: record.is_system_suggested ? 'Suggested by system' : 'Manual adjustment',
      icon: 'solar:calendar-broken',
      variant: 'warning',
    },
  ];
};

export const buildVendorAdjustmentSections = (record) => {
  if (!record) return [];
  const totals = computeAdjustmentTotals(record);
  return [
    {
      title: 'Adjustment',
      icon: 'solar:scale-broken',
      guideAnchor: 'vendor-adjustment/detail.overview',
      columns: 4,
      fields: [
        { label: 'Supplier', key: 'supplier_name' },
        {
          label: 'Date',
          key: 'adjustment_date',
          fontMonospace: true,
        },
        {
          label: 'Credit used',
          key: 'total_amount',
          fontMonospace: true,
          render: () => fmt(totals.amount),
        },
        {
          label: 'Voucher',
          key: 'journal_entry_no',
          render: (_val, rec) => renderAdjustmentVoucher(rec),
        },
        {
          label: 'AP settled on bills',
          key: 'ap_settled',
          fontMonospace: true,
          render: () => fmt(totals.ap),
        },
        {
          label: 'Bill AIT released',
          key: 'ait_released',
          fontMonospace: true,
          render: () => fmt(totals.ait),
        },
        {
          label: 'Narration',
          key: 'narration',
          xl: 6,
          lg: 6,
          sm: 12,
          placeholder: '—',
        },
      ],
    },
  ];
};

export const VENDOR_ADJUSTMENT_DETAIL_CONFIG = {
  idParam: 'adjustmentId',
  guideId: 'vendor-adjustment/detail',
  statsGuideAnchor: 'vendor-adjustment/detail.stats',
  actions: VENDOR_ADJUSTMENT_DETAIL_ACTIONS,
  stats: buildVendorAdjustmentStats,
  sections: buildVendorAdjustmentSections,
};

export default VENDOR_ADJUSTMENT_DETAIL_CONFIG;
