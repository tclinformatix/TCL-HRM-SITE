import { DETAILS_ACTIONS } from '@/core';
import IntercompanyLinkField from '@/components/sales/IntercompanyLinkField';
import {
  DELIVERY_INVOICE_STATUSES,
  labelOf,
  money,
} from '@/components/sales/salesHelpers';

export const DELIVERY_REASONS = {
  reverse: {
    title: 'Reverse Delivery',
    label: 'Reverse',
    path: 'reverse',
    message:
      'The goods go back into stock at the cost they left at, the cost-of-sales voucher is undone and the order is re-opened. Not possible once invoiced.',
  },
  cancel: {
    title: 'Cancel Delivery',
    label: 'Cancel Delivery',
    path: 'cancel',
    message: 'Nothing has moved yet; the quantities go back to the order.',
  },
};

export const buildDeliveryStats = (doc) => {
  if (!doc) return [];
  const internal = doc.order_type === 'INTERNAL_PROJECT';
  const shipped = ['DISPATCHED', 'DELIVERED'].includes(doc.status);
  const attachCount = (doc.attachments || []).length;
  return [
    {
      label: 'Cost of Goods',
      value: money(doc.cogs_amount),
      icon: 'solar:box-broken',
      variant: 'primary',
    },
    {
      label: internal ? 'Transfer Value (memo)' : 'Billing',
      value: internal
        ? money(doc.memo_transfer_value)
        : doc.invoice_status
          ? labelOf(DELIVERY_INVOICE_STATUSES, doc.invoice_status)
          : '—',
      sub:
        internal && shipped
          ? `memo margin ${money(doc.memo_margin)}`
          : undefined,
      icon: 'solar:bill-list-broken',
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
    {
      label: 'Proof of Delivery',
      value: `${attachCount} file(s)`,
      icon: 'solar:paperclip-broken',
      variant: attachCount ? 'success' : 'warning',
    },
  ];
};

export const buildDeliverySections = (doc) => {
  if (!doc) return [];
  return [
    {
      title: 'Delivery',
      icon: 'solar:delivery-broken',
      guideAnchor: 'deliveries/detail.overview',
      columns: 3,
      fields: [
        {
          label: 'Customer',
          key: 'customer_name',
          render: (_, rec) =>
            `${rec.customer_name || ''} (${rec.customer_code || ''})`,
        },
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
        { label: 'Date', key: 'delivery_date' },
        { label: 'From Warehouse', key: 'warehouse_name' },
        { label: 'Site', key: 'ship_to_label' },
        { label: 'Vehicle', key: 'vehicle_no' },
        {
          label: 'Driver',
          key: 'driver_name',
          render: (_, rec) =>
            [rec.driver_name, rec.driver_phone].filter(Boolean).join(' · ') ||
            '—',
        },
        { label: 'Ticket No.', key: 'ticket_no' },
        {
          label: 'Dispatched',
          key: 'dispatched_at',
          render: (v, rec) =>
            v
              ? `${new Date(v).toLocaleString()} · ${rec.dispatched_by_name || ''}`
              : '—',
        },
        {
          label: 'Arrived',
          key: 'arrived_at',
          render: (v) => (v ? new Date(v).toLocaleString() : '—'),
        },
        { label: 'Received By', key: 'received_by' },
        ...['pod_notes', 'notes', 'reverse_reason', 'cancel_reason']
          .filter((k) => Boolean(doc[k]))
          .map((k) => ({
            label:
              k === 'pod_notes'
                ? 'POD Notes'
                : k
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

export const DELIVERIES_DETAIL_CONFIG = {
  guideId: 'deliveries/detail',
  statsGuideAnchor: 'deliveries/detail.stats',
  actions: [DETAILS_ACTIONS.HISTORY],
  stats: buildDeliveryStats,
  sections: buildDeliverySections,
};

export default DELIVERIES_DETAIL_CONFIG;
