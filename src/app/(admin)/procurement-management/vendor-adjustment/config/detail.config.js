import { DETAILS_ACTIONS, PERMISSIONS } from '@/core';
import { formatAmount as fmt } from '@/utils/numberFormatter';
import { renderAdjustmentVoucher } from '../components/detailRenderers';

export function computeAdjustmentTotals(record) {
  return (record?.lines || []).reduce(
    (acc, l) => ({
      amount: acc.amount + (parseFloat(l.amount) || 0),
      ait: acc.ait + (parseFloat(l.ait_released) || 0),
      ap: acc.ap + (parseFloat(l.ap_settled) || 0),
    }),
    { amount: 0, ait: 0, ap: 0 }
  );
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
