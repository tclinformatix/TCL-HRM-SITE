import { DETAILS_ACTIONS } from '@/core';
import IntercompanyLinkField from '@/components/sales/IntercompanyLinkField';
import { money } from '@/components/sales/salesHelpers';

export const CREDIT_LABELS = {
  NOT_CHECKED: 'Not checked yet',
  NOT_REQUIRED: 'Not required',
  PASSED: 'Within limit',
  WARNED: 'Over limit (warned)',
  BLOCKED: 'Blocked',
  RELEASED: 'Released by override',
};

export const ORDER_CONFIRM = {
  submit: {
    label: 'Submit for Approval',
    variant: 'success',
    icon: 'solar:check-circle-broken',
    message:
      "Check the customer's credit and send this order to its approvers?",
  },
  unhold: {
    label: 'Lift Hold',
    variant: 'success',
    icon: 'solar:play-circle-broken',
    message: 'Lift the hold on this order?',
  },
  delete: {
    label: 'Delete',
    variant: 'danger',
    icon: 'solar:trash-bin-trash-broken',
    message: 'Delete this draft order?',
  },
};

export const ORDER_REASONS = {
  hold: {
    title: 'Put Order On Hold',
    label: 'Hold',
    variant: 'warning',
    path: 'hold',
    message: 'Reservations stay in place while the order is held.',
  },
  close: {
    title: 'Close Order',
    label: 'Close Order',
    variant: 'danger',
    path: 'close',
    message:
      'Whatever is not delivered yet will not be, and reserved stock is released.',
  },
  cancel: {
    title: 'Cancel Order',
    label: 'Cancel Order',
    variant: 'danger',
    path: 'cancel',
    message: 'Only an order with nothing delivered or invoiced can be cancelled.',
  },
  release: {
    title: 'Release Credit Hold',
    label: 'Release & Submit',
    variant: 'success',
    path: 'release-credit',
    message:
      'Lets the order past the credit limit and sends it to its approvers.',
  },
};

export const buildSalesOrderStats = (doc) => {
  if (!doc) return [];
  return [
    {
      label: 'Order Total',
      value: money(doc.grand_total),
      icon: 'solar:cart-large-2-broken',
      variant: 'primary',
    },
    {
      label: 'Credit Check',
      value: CREDIT_LABELS[doc.credit_status] || doc.credit_status || '—',
      icon: 'solar:shield-check-broken',
      variant:
        { BLOCKED: 'danger', WARNED: 'warning', RELEASED: 'warning' }[
          doc.credit_status
        ] || 'success',
    },
    {
      label: 'Advance Received',
      value: money(doc.advance?.linked),
      icon: 'solar:wallet-money-broken',
      variant: 'info',
      sub: Number(doc.advance?.requested)
        ? `of ${money(doc.advance.requested)} asked`
        : 'None asked',
    },
    {
      label: 'Invoiced',
      value: money(doc.invoiced_amount),
      icon: 'solar:bill-list-broken',
      variant: 'secondary',
    },
  ];
};

export const buildSalesOrderSections = (doc) => {
  if (!doc) return [];
  return [
    {
      title: 'Order',
      icon: 'solar:cart-large-2-broken',
      guideAnchor: 'sales-orders/detail.overview',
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
        { label: 'Requested Delivery', key: 'requested_date' },
        { label: 'Warehouse', key: 'warehouse_name' },
        { label: 'Payment Term', key: 'payment_term_name' },
        {
          label: 'Price List',
          key: 'price_list_name',
          render: (v) => v || 'Automatic',
        },
        { label: 'Salesperson', key: 'salesperson_name' },
        { label: 'Ship To', key: 'ship_to_label' },
        { label: 'Project', key: 'project_name' },
        { label: 'Quotation', key: 'quotation_no', fontMonospace: true },
        ...(doc.intercompany
          ? [
              {
                label: 'Inter-company',
                key: 'intercompany',
                render: () => <IntercompanyLinkField summary={doc.intercompany} />,
              },
            ]
          : []),
        ...(doc.blanket_order_no
          ? [
              {
                label: 'Blanket Order',
                key: 'blanket_order_no',
                fontMonospace: true,
              },
            ]
          : []),
        ...(doc.valid_until
          ? [{ label: 'Call-offs Until', key: 'valid_until' }]
          : []),
        ...(doc.credit_release_reason
          ? [
              {
                label: 'Credit Released',
                key: 'credit_release_reason',
                xl: 12,
                lg: 12,
                sm: 12,
                render: () =>
                  `${doc.credit_released_by_name || ''}: ${doc.credit_release_reason}`,
              },
            ]
          : []),
        ...['hold_reason', 'close_reason', 'cancel_reason', 'rejection_reason']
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

export const SALES_ORDERS_DETAIL_CONFIG = {
  guideId: 'sales-orders/detail',
  statsGuideAnchor: 'sales-orders/detail.stats',
  actions: [DETAILS_ACTIONS.HISTORY],
  stats: buildSalesOrderStats,
  sections: buildSalesOrderSections,
};

export default SALES_ORDERS_DETAIL_CONFIG;
