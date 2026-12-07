import Link from 'next/link';
import { DETAILS_ACTIONS } from '@/core';
import IntercompanyLinkField from '@/components/sales/IntercompanyLinkField';
import {
  DEBIT_NOTE_REASONS,
  labelOf,
  money,
} from '@/components/sales/salesHelpers';

export const buildDebitNoteStats = (doc) => {
  if (!doc) return [];
  return [
    {
      label: 'Total',
      value: money(doc.grand_total),
      icon: 'solar:card-send-broken',
      variant: 'primary',
    },
    {
      label: 'Settled',
      value: money(doc.settled_amount),
      icon: 'solar:wallet-money-broken',
      variant: 'success',
    },
    {
      label: 'Open',
      value: money(doc.open_amount),
      icon: 'solar:hourglass-broken',
      variant: 'warning',
      sub: doc.due_date ? `due ${doc.due_date}` : undefined,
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

export const buildDebitNoteSections = (doc) => {
  if (!doc) return [];
  const qs = doc.company ? `?company=${doc.company}` : '';
  return [
    {
      title: 'Debit Note',
      icon: 'solar:card-send-broken',
      guideAnchor: 'debit-notes/detail.overview',
      columns: 2,
      fields: [
        {
          label: 'Customer',
          key: 'customer_name',
          render: (_, rec) =>
            `${rec.customer_name || ''} (${rec.customer_code || ''})`,
        },
        {
          label: 'Reason',
          key: 'reason',
          render: (v) => labelOf(DEBIT_NOTE_REASONS, v),
        },
        { label: 'Date', key: 'document_date' },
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
              'Free-standing'
            ),
        },
        { label: 'Reference', key: 'customer_reference' },
        ...(doc.intercompany
          ? [
              {
                label: 'Inter-company',
                key: 'intercompany',
                render: () => <IntercompanyLinkField summary={doc.intercompany} />,
              },
            ]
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

export const DEBIT_NOTES_DETAIL_CONFIG = {
  guideId: 'debit-notes/detail',
  statsGuideAnchor: 'debit-notes/detail.stats',
  actions: [DETAILS_ACTIONS.HISTORY],
  stats: buildDebitNoteStats,
  sections: buildDebitNoteSections,
};

export default DEBIT_NOTES_DETAIL_CONFIG;
