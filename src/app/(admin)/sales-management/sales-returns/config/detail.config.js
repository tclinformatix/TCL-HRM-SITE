import Link from 'next/link';
import { DETAILS_ACTIONS } from '@/core';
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
  actions: [DETAILS_ACTIONS.HISTORY],
  stats: buildSalesReturnStats,
  sections: buildSalesReturnSections,
};

export default SALES_RETURNS_DETAIL_CONFIG;
