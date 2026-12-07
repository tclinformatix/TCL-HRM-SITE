import Link from 'next/link';
import { DETAILS_ACTIONS } from '@/core';
import IntercompanyLinkField from '@/components/sales/IntercompanyLinkField';
import {
  CREDIT_NOTE_REASONS,
  labelOf,
  money,
} from '@/components/sales/salesHelpers';

export const buildCreditNoteStats = (doc) => {
  if (!doc) return [];
  return [
    {
      label: 'Total',
      value: money(doc.grand_total),
      icon: 'solar:card-recive-broken',
      variant: 'primary',
    },
    {
      label: 'Applied',
      value: money(doc.applied_amount),
      icon: 'solar:wallet-money-broken',
      variant: 'success',
    },
    {
      label: 'Unapplied',
      value: money(doc.unapplied_amount),
      icon: 'solar:hourglass-broken',
      variant: 'warning',
      sub: 'usable in Collections',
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

export const buildCreditNoteSections = (doc) => {
  if (!doc) return [];
  const qs = doc.company ? `?company=${doc.company}` : '';
  return [
    {
      title: 'Credit Note',
      icon: 'solar:card-recive-broken',
      guideAnchor: 'credit-notes/detail.overview',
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
          render: (v) => labelOf(CREDIT_NOTE_REASONS, v),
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
        ...(doc.return_no
          ? [
              {
                label: 'Sales Return',
                key: 'return_no',
                render: () => (
                  <Link
                    href={`/sales-management/sales-returns/${doc.sales_return}${qs}`}
                    className="font-monospace"
                  >
                    {doc.return_no}
                  </Link>
                ),
              },
            ]
          : []),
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

export const CREDIT_NOTES_DETAIL_CONFIG = {
  guideId: 'credit-notes/detail',
  statsGuideAnchor: 'credit-notes/detail.stats',
  actions: [DETAILS_ACTIONS.HISTORY],
  stats: buildCreditNoteStats,
  sections: buildCreditNoteSections,
};

export default CREDIT_NOTES_DETAIL_CONFIG;
