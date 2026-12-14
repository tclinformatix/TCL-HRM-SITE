import { DETAILS_ACTIONS, PERMISSIONS } from '@/core';
import IntercompanyLinkField from '@/components/sales/IntercompanyLinkField';
import {
  PAYMENT_STATUSES,
  labelOf,
  money,
} from '@/components/sales/salesHelpers';

export const INVOICE_CONFIRM = {
  submit: {
    label: 'Submit for Approval',
    variant: 'success',
    icon: 'solar:check-circle-broken',
    message:
      "Send this invoice to its approvers? It posts to the customer's account when approved.",
  },
  delete: {
    label: 'Delete',
    variant: 'danger',
    icon: 'solar:trash-bin-trash-broken',
    message:
      'Delete this draft invoice? What it billed goes back to the order or delivery.',
  },
};

export const INVOICE_REASONS = {
  reverse: {
    title: 'Reverse Invoice',
    label: 'Reverse',
    path: 'reverse',
    required: true,
    message:
      'The invoice voucher is undone and its quantities can be billed again. Unallocate receipts first.',
  },
  cancel: {
    title: 'Cancel Invoice',
    label: 'Cancel Invoice',
    path: 'cancel',
    required: false,
    message:
      'The draft is dropped; what it billed goes back to the order or delivery.',
  },
};

export const SALES_INVOICE_DETAIL_ACTIONS = [
  {
    key: DETAILS_ACTIONS.EXPORT,
    permission: PERMISSIONS.EXPORT,
    label: 'Mushak-6.3',
    icon: 'solar:printer-minimalistic-broken',
    placement: 'primary',
    variant: 'soft-secondary',
    visible: (doc) => Boolean(doc?.id),
  },
  {
    key: DETAILS_ACTIONS.EDIT,
    permission: PERMISSIONS.UPDATE,
    label: 'Edit',
    icon: 'solar:pen-2-broken',
    placement: 'primary',
    variant: 'soft-warning',
    visible: (doc) =>
      ['DRAFT', 'REJECTED'].includes(doc?.status) && doc?.source === 'DIRECT',
  },
  {
    key: DETAILS_ACTIONS.SUBMIT,
    permission: PERMISSIONS.SUBMIT,
    label: INVOICE_CONFIRM.submit.label,
    icon: INVOICE_CONFIRM.submit.icon,
    placement: 'primary',
    variant: 'soft-success',
    visible: (doc) => ['DRAFT', 'REJECTED'].includes(doc?.status),
    confirm: {
      title: INVOICE_CONFIRM.submit.label,
      message: INVOICE_CONFIRM.submit.message,
      confirmLabel: INVOICE_CONFIRM.submit.label,
      variant: 'success',
      icon: INVOICE_CONFIRM.submit.icon,
      irreversible: false,
    },
  },
  {
    key: DETAILS_ACTIONS.CANCEL,
    permission: PERMISSIONS.CANCEL,
    label: 'Cancel',
    icon: 'solar:close-circle-broken',
    placement: 'dropdown',
    variant: 'danger',
    requiresReason: true,
    reasonRequired: INVOICE_REASONS.cancel.required,
    irreversible: true,
    modalTitle: INVOICE_REASONS.cancel.title,
    modalMessage: INVOICE_REASONS.cancel.message,
    submitLabel: INVOICE_REASONS.cancel.label,
    visible: (doc) => ['DRAFT', 'REJECTED'].includes(doc?.status),
  },
  {
    key: DETAILS_ACTIONS.REVERSE,
    permission: PERMISSIONS.REVERSE,
    label: INVOICE_REASONS.reverse.label,
    icon: 'solar:undo-left-round-broken',
    placement: 'dropdown',
    variant: 'danger',
    requiresReason: true,
    reasonRequired: INVOICE_REASONS.reverse.required,
    irreversible: true,
    modalTitle: INVOICE_REASONS.reverse.title,
    modalMessage: INVOICE_REASONS.reverse.message,
    submitLabel: INVOICE_REASONS.reverse.label,
    visible: (doc) =>
      doc?.status === 'POSTED' && Number(doc?.settled_amount) === 0,
  },
  {
    key: DETAILS_ACTIONS.DELETE,
    permission: PERMISSIONS.DELETE,
    label: INVOICE_CONFIRM.delete.label,
    icon: INVOICE_CONFIRM.delete.icon,
    placement: 'dropdown',
    variant: 'danger',
    visible: (doc) => doc?.status === 'DRAFT',
    confirm: {
      title: 'Delete Sales Invoice',
      message: INVOICE_CONFIRM.delete.message,
      confirmLabel: INVOICE_CONFIRM.delete.label,
      variant: 'danger',
      icon: INVOICE_CONFIRM.delete.icon,
      irreversible: true,
    },
  },
  DETAILS_ACTIONS.HISTORY,
];

export const buildSalesInvoiceStats = (doc) => {
  if (!doc) return [];
  const posted = doc.status === 'POSTED';
  return [
    {
      label: 'Invoice Total',
      value: money(doc.grand_total),
      sub:
        doc.currency_code && Number(doc.exchange_rate) !== 1
          ? `${doc.currency_code} @ ${Number(doc.exchange_rate)}`
          : undefined,
      icon: 'solar:bill-list-broken',
      variant: 'primary',
    },
    {
      label: 'Settled',
      value: money(doc.settled_amount),
      sub: posted ? labelOf(PAYMENT_STATUSES, doc.payment_status) : undefined,
      icon: 'solar:wallet-money-broken',
      variant: 'success',
    },
    {
      label: 'Open',
      value: money(doc.open_amount),
      sub: doc.due_date ? `due ${doc.due_date}` : undefined,
      icon: 'solar:hourglass-broken',
      variant: doc.is_overdue ? 'danger' : 'warning',
    },
    {
      label: 'Voucher',
      value: doc.voucher_no || '—',
      sub: doc.voucher_status
        ? String(doc.voucher_status).toLowerCase()
        : undefined,
      icon: 'solar:document-text-broken',
      variant: 'secondary',
    },
  ];
};

export const buildSalesInvoiceSections = (doc) => {
  if (!doc) return [];
  return [
    {
      title: 'Invoice',
      icon: 'solar:bill-list-broken',
      guideAnchor: 'sales-invoices/detail.overview',
      columns: 2,
      fields: [
        {
          label: 'Customer',
          key: 'customer_name',
          render: (_, rec) =>
            `${rec.customer_name || ''} (${rec.customer_code || ''})`,
        },
        { label: 'Reference', key: 'customer_reference' },
        { label: 'Date', key: 'document_date' },
        { label: 'Due', key: 'due_date' },
        { label: 'Payment Term', key: 'payment_term_name' },
        { label: 'Sales Order', key: 'order_no', fontMonospace: true },
        ...(doc.intercompany
          ? [
              {
                label: 'Inter-company',
                key: 'intercompany',
                render: () => <IntercompanyLinkField summary={doc.intercompany} />,
              },
            ]
          : []),
        { label: 'Ship To', key: 'ship_to_label' },
        { label: 'Salesperson', key: 'salesperson_name' },
        {
          label: 'Mushak-6.3 Serial',
          key: 'vat_challan_no',
          render: (v, rec) => v || rec.invoice_no || '—',
        },
        ...(doc.milestone_percent
          ? [
              {
                label: 'Milestone',
                key: 'milestone_percent',
                render: (v) => `${Number(v)}% of the order`,
              },
            ]
          : []),
        ...(doc.warehouse_name
          ? [{ label: 'Goods From', key: 'warehouse_name' }]
          : []),
        ...['notes', 'reverse_reason', 'cancel_reason']
          .filter((k) => Boolean(doc[k]))
          .map((k) => ({
            label: k
              .replace('_', ' ')
              .replace(/\b\w/g, (c) => c.toUpperCase()),
            key: k,
            xl: 12,
            lg: 12,
            sm: 12,
          })),
      ],
    },
  ];
};

export const SALES_INVOICES_DETAIL_CONFIG = {
  guideId: 'sales-invoices/detail',
  statsGuideAnchor: 'sales-invoices/detail.stats',
  actions: SALES_INVOICE_DETAIL_ACTIONS,
  stats: buildSalesInvoiceStats,
  sections: buildSalesInvoiceSections,
};

export default SALES_INVOICES_DETAIL_CONFIG;
