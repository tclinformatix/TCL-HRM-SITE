import Link from 'next/link';
import { DETAILS_ACTIONS, PERMISSIONS } from '@/core';
import IntercompanyLinkField from '@/components/sales/IntercompanyLinkField';
import { NOTE_STATUSES, labelOf, money } from '@/components/sales/salesHelpers';

export const RETURN_REASONS = {
  reverse: {
    title: 'Reverse Return',
    label: 'Reverse',
    required: true,
    message:
      'The goods leave stock again at the same cost and the cost-of-sales voucher is undone. A draft credit note is cancelled; a posted one must be reversed first.',
  },
  cancel: {
    title: 'Cancel Return',
    label: 'Cancel Return',
    required: false,
    message: 'The draft is dropped; nothing has moved yet.',
  },
};

export const SALES_RETURN_DETAIL_ACTIONS = [
  {
    key: 'receive',
    permission: PERMISSIONS.APPROVE,
    label: 'Receive Goods',
    icon: 'solar:box-broken',
    placement: 'primary',
    variant: 'soft-success',
    visible: (doc) => doc?.status === 'DRAFT' && !doc?.invoice_no,
    confirm: {
      title: 'Confirm Receive Goods',
      message:
        'Put the goods back into stock at the cost they left at and send the cost-of-sales reversal to Finance?',
      confirmLabel: 'Receive Goods',
      variant: 'success',
      icon: 'solar:box-broken',
      irreversible: true,
    },
  },
  {
    key: 'receive_billed',
    permission: PERMISSIONS.APPROVE,
    label: 'Receive Goods',
    icon: 'solar:box-broken',
    placement: 'primary',
    variant: 'soft-success',
    visible: (doc) => doc?.status === 'DRAFT' && Boolean(doc?.invoice_no),
    confirm: {
      title: 'Confirm Receive Goods',
      message:
        'Put the goods back into stock at the cost they left at and send the cost-of-sales reversal to Finance? A draft credit note is raised for the billed goods.',
      confirmLabel: 'Receive Goods',
      variant: 'success',
      icon: 'solar:box-broken',
      irreversible: true,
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
    reasonRequired: RETURN_REASONS.cancel.required,
    irreversible: true,
    modalTitle: RETURN_REASONS.cancel.title,
    modalMessage: RETURN_REASONS.cancel.message,
    submitLabel: RETURN_REASONS.cancel.label,
    visible: (doc) => doc?.status === 'DRAFT',
  },
  {
    key: DETAILS_ACTIONS.REVERSE,
    permission: PERMISSIONS.REVERSE,
    label: RETURN_REASONS.reverse.label,
    icon: 'solar:undo-left-round-broken',
    placement: 'dropdown',
    variant: 'danger',
    requiresReason: true,
    reasonRequired: RETURN_REASONS.reverse.required,
    irreversible: true,
    modalTitle: RETURN_REASONS.reverse.title,
    modalMessage: RETURN_REASONS.reverse.message,
    submitLabel: RETURN_REASONS.reverse.label,
    visible: (doc) => doc?.status === 'RECEIVED',
  },
  {
    key: DETAILS_ACTIONS.DELETE,
    permission: PERMISSIONS.DELETE,
    label: 'Delete',
    icon: 'solar:trash-bin-trash-broken',
    placement: 'dropdown',
    variant: 'danger',
    visible: (doc) => doc?.status === 'DRAFT',
    confirm: {
      title: 'Delete Sales Return',
      message: 'Delete this draft return?',
      confirmLabel: 'Delete',
      variant: 'danger',
      icon: 'solar:trash-bin-trash-broken',
      irreversible: true,
    },
  },
  DETAILS_ACTIONS.HISTORY,
];

export const buildSalesReturnStats = (doc) => {
  if (!doc) return [];
  const note = doc.credit_note;
  return [
    {
      label: 'Lines',
      value: String((doc.lines || []).length),
      icon: 'solar:list-check-broken',
      variant: 'primary',
    },
    {
      label: 'Cost Back Into Stock',
      value: money(doc.total_cost),
      icon: 'solar:box-broken',
      variant: 'success',
    },
    {
      label: 'Credit Note',
      value: note
        ? note.note_no
        : doc.invoice_no
          ? '—'
          : 'Not billed',
      sub: note
        ? `${labelOf(NOTE_STATUSES, note.status)} · ${money(note.grand_total)}`
        : undefined,
      icon: 'solar:card-recive-broken',
      variant: 'info',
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

export const buildSalesReturnSections = (doc) => {
  if (!doc) return [];
  const qs = doc.company ? `?company=${doc.company}` : '';
  return [
    {
      title: 'Return',
      icon: 'solar:undo-left-round-broken',
      guideAnchor: 'sales-returns/detail.overview',
      columns: 3,
      fields: [
        {
          label: 'Customer',
          key: 'customer_name',
          render: (_, rec) =>
            `${rec.customer_name || ''} (${rec.customer_code || ''})`,
        },
        {
          label: 'Delivery',
          key: 'delivery_no',
          render: () => (
            <Link
              href={`/sales-management/deliveries/${doc.delivery}${qs}`}
              className="font-monospace"
            >
              {doc.delivery_no}
            </Link>
          ),
        },
        {
          label: 'Invoice',
          key: 'invoice_no',
          render: () =>
            doc.invoice_no ? (
              <Link
                href={`/sales-management/sales-invoices/${doc.invoice}${qs}`}
                className="font-monospace"
              >
                {doc.invoice_no}
              </Link>
            ) : (
              'Not billed — the goods simply stop being billable'
            ),
        },
        { label: 'Return Date', key: 'return_date' },
        { label: 'Warehouse', key: 'warehouse_name' },
        {
          label: 'Received By',
          key: 'received_by_name',
          render: (v, rec) =>
            v ? `${v} · ${new Date(rec.received_at).toLocaleString()}` : '—',
        },
        ...(doc.intercompany
          ? [
              {
                label: 'Inter-company',
                key: 'intercompany',
                render: () => <IntercompanyLinkField summary={doc.intercompany} />,
              },
            ]
          : []),
        ...['reason', 'notes', 'reverse_reason', 'cancel_reason']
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

export const SALES_RETURNS_DETAIL_CONFIG = {
  guideId: 'sales-returns/detail',
  statsGuideAnchor: 'sales-returns/detail.stats',
  actions: SALES_RETURN_DETAIL_ACTIONS,
  stats: buildSalesReturnStats,
  sections: buildSalesReturnSections,
};

export default SALES_RETURNS_DETAIL_CONFIG;
