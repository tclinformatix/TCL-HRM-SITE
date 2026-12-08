import { DETAILS_ACTIONS, PERMISSIONS, todayDhaka } from '@/core';
import { fmt } from '../utils/helper';
import {
  renderMatchStatusBadge,
  renderVendorBillPoLink,
  renderVendorBillVoucher,
} from '../components/detailRenderers';

export const VENDOR_BILL_DETAIL_ACTIONS = [
  {
    key: DETAILS_ACTIONS.SUBMIT,
    permission: PERMISSIONS.SUBMIT,
    apiMethod: 'submitApproval',
    placement: 'primary',
    variant: 'primary',
    icon: 'solar:arrow-right-up-broken',
    label: 'Submit for Approval',
    statusFallback: (s) => String(s || '').toUpperCase() === 'DRAFT',
    confirm: {
      title: 'Submit Vendor Bill',
      message:
        'Submit this bill for approval? This starts the signatory approval chain and locks the bill from edits.',
      confirmLabel: 'Submit for Approval',
      variant: 'primary',
      icon: 'solar:arrow-right-up-broken',
      irreversible: false,
    },
  },
  {
    key: DETAILS_ACTIONS.EDIT,
    permission: PERMISSIONS.UPDATE,
    placement: 'dropdown',
    variant: 'warning',
    icon: 'solar:pen-new-square-broken',
    label: 'Edit Draft Bill',
    statusFallback: (s) => String(s || '').toUpperCase() === 'DRAFT',
  },
  {
    key: DETAILS_ACTIONS.REVERSE,
    permission: null,
    placement: 'primary',
    variant: 'soft-danger',
    icon: 'solar:undo-left-round-broken',
    label: 'Reverse',
    visibleWhen: (record, { can }) =>
      String(record?.status || '').toUpperCase() === 'POSTED' &&
      Boolean(can?.reverse || can?.update),
    requiresReason: true,
    reasonRequired: false,
    reasonField: 'reason',
    reasonLabel: 'Reversal Reason',
    reasonPlaceholder: 'Optional reason for reversing this vendor bill…',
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
      title: 'Reverse Vendor Bill',
      message: 'Posts a mirror journal entry and reverses this posted vendor bill.',
      confirmLabel: 'Reverse Bill',
      variant: 'danger',
    },
  },
  DETAILS_ACTIONS.HISTORY,
];

export const buildVendorBillStats = (record) => {
  if (!record) return [];
  return [
    {
      label: 'Total Payable',
      value: fmt(record.total_payable),
      sub:
        record.bill_type_display ||
        record.bill_type ||
        'Total supplier invoice payable',
      icon: 'solar:wallet-money-broken',
      variant: 'primary',
    },
    {
      label: 'Still Owed',
      value: fmt(record.open_amount),
      sub: record.payment_hold ? 'On payment hold' : 'Open AP balance',
      icon: 'solar:hand-money-broken',
      variant: record.payment_hold ? 'danger' : 'warning',
    },
    {
      label: 'Match Status',
      value: record.match_status_display || record.match_status || '—',
      sub:
        Number(record.price_variance_amount || 0) !== 0
          ? `Price variance ${fmt(record.price_variance_amount)}`
          : 'Zero price variance',
      icon: 'solar:checklist-minimalistic-broken',
      variant:
        record.match_status === 'EXCEPTION'
          ? 'danger'
          : record.match_status === 'VARIANCE'
            ? 'warning'
            : 'success',
    },
    {
      label: 'Payment Status',
      value: record.payment_status_display || record.payment_status || '—',
      sub: `Paid ${fmt(record.settled_amount)} · Adjusted ${fmt(
        record.advance_adjusted_amount
      )}`,
      icon: 'solar:bill-check-broken',
      variant: 'info',
    },
  ];
};

export const buildVendorBillSections = (record) => {
  if (!record) return [];
  return [
    {
      title: 'Bill Details',
      icon: 'solar:bill-list-broken',
      guideAnchor: 'vendor-bill/detail.overview',
      columns: 4,
      fields: [
        {
          label: 'Type',
          key: 'bill_type_display',
          render: (val, rec) => val || rec.bill_type || '—',
        },
        { label: 'Supplier', key: 'supplier_name' },
        {
          label: 'Purchase Order',
          key: 'po_no',
          render: (_val, rec) => renderVendorBillPoLink(rec),
        },
        {
          label: '3-Way Match',
          key: 'match_status',
          render: (_val, rec) => renderMatchStatusBadge(rec),
        },
        {
          label: 'Supplier Invoice No',
          key: 'supplier_invoice_no',
          fontMonospace: true,
        },
        {
          label: 'Invoice Date',
          key: 'supplier_invoice_date',
          fontMonospace: true,
        },
        {
          label: 'Payment Status',
          key: 'payment_status_display',
          render: (val, rec) => val || rec.payment_status || '—',
        },
        {
          label: 'Accounting Voucher',
          key: 'journal_doc_no',
          render: (_val, rec) => renderVendorBillVoucher(rec),
        },
        {
          label: 'Exchange Rate',
          key: 'exchange_rate',
          fontMonospace: true,
        },
        {
          label: 'Remarks',
          key: 'remarks',
          xl: 9,
          lg: 9,
          sm: 12,
          placeholder: 'No remarks provided.',
        },
      ],
    },
    {
      title: 'Amounts',
      icon: 'solar:calculator-broken',
      guideAnchor: 'vendor-bill/detail.amounts',
      columns: 4,
      fields: [
        {
          label: 'Gross',
          key: 'gross_amount',
          fontMonospace: true,
          render: (v) => fmt(v),
        },
        {
          label: 'Discount',
          key: 'discount_amount',
          fontMonospace: true,
          render: (v) => fmt(v),
        },
        {
          label: 'VAT',
          key: 'vat_amount',
          fontMonospace: true,
          render: (v) => fmt(v),
        },
        {
          label: 'AIT',
          key: 'ait_amount',
          fontMonospace: true,
          render: (v) => fmt(v),
        },
        {
          label: 'PO Charges Added',
          key: 'adjustment_added_amount',
          fontMonospace: true,
          render: (v) => fmt(v),
        },
        {
          label: 'PO Deductions',
          key: 'adjustment_deducted_amount',
          fontMonospace: true,
          render: (v) => fmt(v),
        },
        {
          label: 'Unplanned Charges (PPV)',
          key: 'other_charges',
          fontMonospace: true,
          render: (v) => fmt(v),
        },
        {
          label: 'Price Variance',
          key: 'price_variance_amount',
          fontMonospace: true,
          render: (v) => fmt(v),
        },
        {
          label: 'Total Payable',
          key: 'total_payable',
          fontMonospace: true,
          render: (v) => fmt(v),
        },
        {
          label: 'Paid',
          key: 'settled_amount',
          fontMonospace: true,
          render: (v) => fmt(v),
        },
        {
          label: 'Supplier Credits (Debit Notes)',
          key: 'credited_amount',
          fontMonospace: true,
          render: (v) => fmt(v),
        },
        {
          label: 'Advances Adjusted',
          key: 'advance_adjusted_amount',
          fontMonospace: true,
          render: (v) => fmt(v),
        },
        {
          label: 'Still Owed',
          key: 'open_amount',
          fontMonospace: true,
          render: (v) => fmt(v),
        },
      ],
    },
  ];
};

export const VENDOR_BILL_DETAIL_CONFIG = {
  idParam: 'billId',
  guideId: 'vendor-bill/detail',
  statsGuideAnchor: 'vendor-bill/detail.stats',
  actions: VENDOR_BILL_DETAIL_ACTIONS,
  stats: buildVendorBillStats,
  sections: buildVendorBillSections,
};

export default VENDOR_BILL_DETAIL_CONFIG;
