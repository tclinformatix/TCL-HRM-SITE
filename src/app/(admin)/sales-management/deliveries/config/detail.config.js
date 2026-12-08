import { DETAILS_ACTIONS, PERMISSIONS } from '@/core';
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

export const DELIVERY_DETAIL_ACTIONS = [
  {
    key: DETAILS_ACTIONS.EXPORT,
    permission: PERMISSIONS.EXPORT,
    label: 'Challan',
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
    visible: (doc) => doc?.status === 'DRAFT',
  },
  {
    key: 'dispatch',
    permission: PERMISSIONS.DISPATCH,
    label: 'Dispatch',
    icon: 'solar:delivery-broken',
    placement: 'primary',
    variant: 'soft-success',
    visible: (doc) =>
      doc?.status === 'DRAFT' && doc?.order_type !== 'INTERNAL_PROJECT',
    confirm: {
      title: 'Confirm Dispatch',
      message:
        'Take these goods out of stock and send the cost-of-sales voucher to Finance?',
      confirmLabel: 'Dispatch',
      variant: 'success',
      icon: 'solar:delivery-broken',
      irreversible: true,
    },
  },
  {
    key: 'dispatch_internal',
    permission: PERMISSIONS.DISPATCH,
    label: 'Dispatch',
    icon: 'solar:delivery-broken',
    placement: 'primary',
    variant: 'soft-success',
    visible: (doc) =>
      doc?.status === 'DRAFT' && doc?.order_type === 'INTERNAL_PROJECT',
    confirm: {
      title: 'Confirm Dispatch',
      message:
        'Issue these goods to the project at cost (material issue)?',
      confirmLabel: 'Dispatch',
      variant: 'success',
      icon: 'solar:delivery-broken',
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
    reasonRequired: false,
    irreversible: true,
    modalTitle: DELIVERY_REASONS.cancel.title,
    modalMessage: DELIVERY_REASONS.cancel.message,
    submitLabel: DELIVERY_REASONS.cancel.label,
    visible: (doc) => doc?.status === 'DRAFT',
  },
  {
    key: DETAILS_ACTIONS.REVERSE,
    permission: PERMISSIONS.REVERSE,
    label: DELIVERY_REASONS.reverse.label,
    icon: 'solar:undo-left-round-broken',
    placement: 'dropdown',
    variant: 'danger',
    requiresReason: true,
    reasonRequired: true,
    irreversible: true,
    modalTitle: DELIVERY_REASONS.reverse.title,
    modalMessage: DELIVERY_REASONS.reverse.message,
    submitLabel: DELIVERY_REASONS.reverse.label,
    visible: (doc) =>
      ['DISPATCHED', 'DELIVERED'].includes(doc?.status) &&
      doc?.invoice_status !== 'PARTIALLY_INVOICED' &&
      doc?.invoice_status !== 'INVOICED',
  },
  DETAILS_ACTIONS.HISTORY,
];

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
  actions: DELIVERY_DETAIL_ACTIONS,
  stats: buildDeliveryStats,
  sections: buildDeliverySections,
};

export default DELIVERIES_DETAIL_CONFIG;
