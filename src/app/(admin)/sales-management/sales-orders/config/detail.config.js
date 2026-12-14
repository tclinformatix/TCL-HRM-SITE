import { DETAILS_ACTIONS, PERMISSIONS } from '@/core';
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

const hasNoFulfilment = (doc) =>
  (doc?.lines || []).every(
    (l) =>
      Number(l.delivered_quantity) === 0 && Number(l.invoiced_quantity) === 0
  );

export const SALES_ORDER_DETAIL_ACTIONS = [
  {
    key: DETAILS_ACTIONS.EXPORT,
    permission: PERMISSIONS.EXPORT,
    label: 'Confirmation',
    icon: 'solar:printer-minimalistic-broken',
    placement: 'primary',
    variant: 'soft-secondary',
    visible: (doc) => Boolean(doc?.id),
  },
  {
    key: 'proforma',
    permission: PERMISSIONS.EXPORT,
    label: 'Proforma',
    icon: 'solar:printer-minimalistic-broken',
    placement: 'primary',
    variant: 'soft-secondary',
    visible: (doc) =>
      Boolean(doc?.id) && doc?.order_type !== 'INTERNAL_PROJECT',
  },
  {
    key: DETAILS_ACTIONS.EDIT,
    permission: PERMISSIONS.UPDATE,
    label: 'Edit',
    icon: 'solar:pen-2-broken',
    placement: 'primary',
    variant: 'soft-warning',
    visible: (doc) =>
      ['DRAFT', 'REJECTED', 'CREDIT_HOLD'].includes(doc?.status),
  },
  {
    key: DETAILS_ACTIONS.SUBMIT,
    permission: PERMISSIONS.SUBMIT,
    label: ORDER_CONFIRM.submit.label,
    icon: ORDER_CONFIRM.submit.icon,
    placement: 'primary',
    variant: 'soft-success',
    visible: (doc) => ['DRAFT', 'REJECTED'].includes(doc?.status),
    confirm: {
      title: ORDER_CONFIRM.submit.label,
      message: ORDER_CONFIRM.submit.message,
      confirmLabel: ORDER_CONFIRM.submit.label,
      variant: 'success',
      icon: ORDER_CONFIRM.submit.icon,
      irreversible: false,
    },
  },
  {
    key: 'release',
    permission: PERMISSIONS.OVERRIDE_CREDIT,
    label: 'Release Credit',
    icon: 'solar:shield-check-broken',
    placement: 'primary',
    variant: 'soft-success',
    requiresReason: true,
    modalTitle: ORDER_REASONS.release.title,
    modalMessage: ORDER_REASONS.release.message,
    submitLabel: ORDER_REASONS.release.label,
    visible: (doc) => doc?.status === 'CREDIT_HOLD',
  },
  {
    key: 'unhold',
    permission: PERMISSIONS.HOLD,
    label: ORDER_CONFIRM.unhold.label,
    icon: ORDER_CONFIRM.unhold.icon,
    placement: 'primary',
    variant: 'soft-success',
    visible: (doc) => doc?.status === 'ON_HOLD',
    confirm: {
      title: ORDER_CONFIRM.unhold.label,
      message: ORDER_CONFIRM.unhold.message,
      confirmLabel: ORDER_CONFIRM.unhold.label,
      variant: 'success',
      icon: ORDER_CONFIRM.unhold.icon,
      irreversible: false,
    },
  },
  {
    key: 'hold',
    permission: PERMISSIONS.HOLD,
    label: ORDER_REASONS.hold.label,
    icon: 'solar:pause-circle-broken',
    placement: 'dropdown',
    variant: 'warning',
    requiresReason: true,
    modalTitle: ORDER_REASONS.hold.title,
    modalMessage: ORDER_REASONS.hold.message,
    submitLabel: ORDER_REASONS.hold.label,
    visible: (doc) =>
      ['APPROVED', 'PARTIALLY_DELIVERED'].includes(doc?.status),
  },
  {
    key: 'close',
    permission: PERMISSIONS.CLOSE,
    label: 'Close',
    icon: 'solar:lock-keyhole-broken',
    placement: 'dropdown',
    variant: 'danger',
    requiresReason: true,
    irreversible: true,
    modalTitle: ORDER_REASONS.close.title,
    modalMessage: ORDER_REASONS.close.message,
    submitLabel: ORDER_REASONS.close.label,
    visible: (doc) =>
      ['APPROVED', 'PARTIALLY_DELIVERED', 'ON_HOLD'].includes(doc?.status),
  },
  {
    key: DETAILS_ACTIONS.CANCEL,
    permission: PERMISSIONS.CANCEL,
    label: 'Cancel',
    icon: 'solar:close-circle-broken',
    placement: 'dropdown',
    variant: 'danger',
    requiresReason: true,
    irreversible: true,
    modalTitle: ORDER_REASONS.cancel.title,
    modalMessage: ORDER_REASONS.cancel.message,
    submitLabel: ORDER_REASONS.cancel.label,
    visible: (doc) =>
      hasNoFulfilment(doc) &&
      !['CANCELLED', 'CLOSED', 'DELIVERED', 'PENDING_APPROVAL'].includes(
        doc?.status
      ),
  },
  {
    key: DETAILS_ACTIONS.DELETE,
    permission: PERMISSIONS.DELETE,
    label: ORDER_CONFIRM.delete.label,
    icon: ORDER_CONFIRM.delete.icon,
    placement: 'dropdown',
    variant: 'danger',
    visible: (doc) => doc?.status === 'DRAFT',
    confirm: {
      title: 'Delete Sales Order',
      message: ORDER_CONFIRM.delete.message,
      confirmLabel: ORDER_CONFIRM.delete.label,
      variant: 'danger',
      icon: ORDER_CONFIRM.delete.icon,
      irreversible: true,
    },
  },
  DETAILS_ACTIONS.HISTORY,
];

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
  actions: SALES_ORDER_DETAIL_ACTIONS,
  stats: buildSalesOrderStats,
  sections: buildSalesOrderSections,
};

export default SALES_ORDERS_DETAIL_CONFIG;
