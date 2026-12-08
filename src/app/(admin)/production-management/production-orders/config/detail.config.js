import { DETAILS_ACTIONS, FEATURE_KEYS, PERMISSIONS } from '@/core';
import {
  ORDER_SOURCES,
  isActiveOrder,
  labelOf,
  money,
} from '@/components/production/productionHelpers';

const qty = (v) => Number(v || 0).toFixed(3);

export const PRODUCTION_ORDER_STEPS = {
  delete: {
    label: 'Delete',
    variant: 'danger',
    icon: 'solar:trash-bin-trash-broken',
    message: 'Delete this draft production order?',
  },
  submit: {
    label: 'Submit for Approval',
    variant: 'success',
    icon: 'solar:check-circle-broken',
    message:
      'Send this order to its approvers? It cannot be edited while they review it.',
  },
  release: {
    label: 'Release',
    variant: 'primary',
    icon: 'solar:play-circle-broken',
    message:
      "Release to the plant? Today's BOM roll-up becomes the order's standard cost, and the components are held in the plant store.",
  },
  complete: {
    label: 'Complete',
    variant: 'success',
    icon: 'solar:flag-broken',
    message:
      'No more production on this order? Unused component holds are dropped; nothing more can be issued, logged or received.',
  },
  close: {
    label: 'Close & Post Variance',
    variant: 'success',
    icon: 'solar:lock-keyhole-broken',
    message:
      'Close the order? What is left in WIP is posted to the production variance account.',
  },
};

export const buildProductionOrderActions = ({ hasPostings = false } = {}) => [
  {
    key: DETAILS_ACTIONS.EXPORT,
    permission: PERMISSIONS.EXPORT,
    label: 'Job Card',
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
    visible: (doc) => Boolean(doc?.is_editable),
  },
  {
    key: DETAILS_ACTIONS.SUBMIT,
    permission: PERMISSIONS.SUBMIT,
    label: PRODUCTION_ORDER_STEPS.submit.label,
    icon: PRODUCTION_ORDER_STEPS.submit.icon,
    placement: 'primary',
    variant: 'soft-success',
    visible: (doc) => Boolean(doc?.is_editable),
    confirm: {
      title: PRODUCTION_ORDER_STEPS.submit.label,
      message: PRODUCTION_ORDER_STEPS.submit.message,
      confirmLabel: PRODUCTION_ORDER_STEPS.submit.label,
      variant: 'success',
      icon: PRODUCTION_ORDER_STEPS.submit.icon,
      irreversible: false,
    },
  },
  {
    key: DETAILS_ACTIONS.RELEASE,
    permission: PERMISSIONS.RELEASE,
    label: PRODUCTION_ORDER_STEPS.release.label,
    icon: PRODUCTION_ORDER_STEPS.release.icon,
    placement: 'primary',
    variant: 'soft-primary',
    visible: (doc) => doc?.status === 'APPROVED',
    confirm: {
      title: 'Release Production Order',
      message: PRODUCTION_ORDER_STEPS.release.message,
      confirmLabel: PRODUCTION_ORDER_STEPS.release.label,
      variant: 'primary',
      icon: PRODUCTION_ORDER_STEPS.release.icon,
      irreversible: true,
    },
  },
  {
    key: 'complete',
    permission: PERMISSIONS.COMPLETE,
    label: PRODUCTION_ORDER_STEPS.complete.label,
    icon: PRODUCTION_ORDER_STEPS.complete.icon,
    placement: 'primary',
    variant: 'soft-success',
    visible: (doc) =>
      isActiveOrder(doc?.status) && Number(doc?.received_quantity) > 0,
    confirm: {
      title: 'Complete Production Order',
      message: PRODUCTION_ORDER_STEPS.complete.message,
      confirmLabel: PRODUCTION_ORDER_STEPS.complete.label,
      variant: 'success',
      icon: PRODUCTION_ORDER_STEPS.complete.icon,
      irreversible: true,
    },
  },
  {
    key: 'close',
    feature: FEATURE_KEYS.PRODUCTION_COSTING,
    permission: PERMISSIONS.CLOSE,
    label: PRODUCTION_ORDER_STEPS.close.label,
    icon: PRODUCTION_ORDER_STEPS.close.icon,
    placement: 'primary',
    variant: 'soft-success',
    visible: (doc) => doc?.status === 'COMPLETED',
    confirm: {
      title: PRODUCTION_ORDER_STEPS.close.label,
      message: PRODUCTION_ORDER_STEPS.close.message,
      confirmLabel: PRODUCTION_ORDER_STEPS.close.label,
      variant: 'success',
      icon: PRODUCTION_ORDER_STEPS.close.icon,
      irreversible: true,
    },
  },
  {
    key: DETAILS_ACTIONS.REOPEN,
    feature: FEATURE_KEYS.PRODUCTION_COSTING,
    permission: PERMISSIONS.REOPEN,
    label: 'Reopen',
    icon: 'solar:lock-keyhole-unlocked-broken',
    placement: 'dropdown',
    variant: 'warning',
    requiresReason: true,
    modalTitle: 'Reopen Production Order',
    modalMessage:
      'The variance voucher is reversed and the order goes back to Completed.',
    submitLabel: 'Reopen',
    visible: (doc) => doc?.status === 'CLOSED',
  },
  {
    key: DETAILS_ACTIONS.CANCEL,
    permission: PERMISSIONS.CANCEL,
    label: 'Cancel Order',
    icon: 'solar:close-circle-broken',
    placement: 'dropdown',
    variant: 'danger',
    requiresReason: true,
    irreversible: true,
    modalTitle: 'Cancel Production Order',
    modalMessage:
      'Only possible while nothing is posted on the order. Component holds are released.',
    submitLabel: 'Cancel It',
    visible: (doc) =>
      !hasPostings &&
      ['DRAFT', 'REJECTED', 'APPROVED', 'RELEASED', 'IN_PROGRESS'].includes(
        doc?.status
      ),
  },
  {
    key: DETAILS_ACTIONS.DELETE,
    permission: PERMISSIONS.DELETE,
    label: PRODUCTION_ORDER_STEPS.delete.label,
    icon: PRODUCTION_ORDER_STEPS.delete.icon,
    placement: 'dropdown',
    variant: 'danger',
    visible: (doc) => doc?.status === 'DRAFT',
    confirm: {
      title: 'Delete Production Order',
      message: PRODUCTION_ORDER_STEPS.delete.message,
      confirmLabel: PRODUCTION_ORDER_STEPS.delete.label,
      variant: 'danger',
      icon: PRODUCTION_ORDER_STEPS.delete.icon,
      irreversible: true,
    },
  },
  DETAILS_ACTIONS.HISTORY,
];

export const buildProductionOrderSections = (record) => {
  if (!record) return [];
  return [
    {
      title: 'Production Order',
      icon: 'solar:factory-broken',
      guideAnchor: 'production-orders/detail.overview',
      colProps: { lg: 7 },
      columns: 2,
      fields: [
        {
          label: 'Makes',
          key: 'item_name',
          render: (_, rec) => `${rec.item_name || ''} (${rec.item_sku || ''})`,
        },
        {
          label: 'Quantity',
          key: 'quantity',
          render: (v, rec) =>
            `${qty(v)} ${rec.uom_symbol || ''} · received ${qty(rec.received_quantity)}`,
        },
        {
          label: 'BOM',
          key: 'bom_code',
          render: (v, rec) => `${v || ''} v${rec.bom_version || ''}`,
        },
        {
          label: 'Routing',
          key: 'routing_code',
          render: (v, rec) => (rec.routing ? v : 'None'),
        },
        { label: 'Plant Store', key: 'warehouse_name' },
        { label: 'Cost Center', key: 'cost_center_name' },
        {
          label: 'Source',
          key: 'source',
          render: (v, rec) =>
            rec.sales_order_no || labelOf(ORDER_SOURCES, v),
        },
        {
          label: 'Planned',
          key: 'planned_start',
          render: (v, rec) =>
            `${v || ''}${rec.planned_end ? ` → ${rec.planned_end}` : ''}`,
        },
        { label: 'Created By', key: 'created_by_name' },
        { label: 'Approved By', key: 'approved_by_name' },
        ...(record.rejection_reason
          ? [
              {
                label: 'Rejection Reason',
                key: 'rejection_reason',
                xl: 12,
                lg: 12,
                sm: 12,
              },
            ]
          : []),
        ...(record.cancel_reason
          ? [
              {
                label: 'Cancel Reason',
                key: 'cancel_reason',
                xl: 12,
                lg: 12,
                sm: 12,
              },
            ]
          : []),
        ...(record.remarks
          ? [{ label: 'Remarks', key: 'remarks', xl: 12, lg: 12, sm: 12 }]
          : []),
      ],
    },
    {
      title: 'Standard Cost',
      icon: 'solar:wallet-money-broken',
      colProps: { lg: 5 },
      columns: 2,
      fields: record.released_at
        ? [
            { label: 'Frozen On', key: 'standard_date' },
            {
              label: 'Unit Cost',
              key: 'std_unit_cost',
              render: (v, rec) => `${money(v)} / ${rec.uom_symbol || ''}`,
            },
            {
              label: 'Material',
              key: 'std_material',
              render: (v) => money(v),
            },
            {
              label: 'Conversion',
              key: 'std_conversion',
              render: (v) => money(v),
            },
            {
              label: 'By-product Recovery',
              key: 'std_recovery',
              render: (v) => money(v),
            },
            {
              label: 'Batch Cost',
              key: 'std_batch_cost',
              render: (v, rec) =>
                `${money(v)} (main ${Number(rec.main_cost_share || 0)}%)`,
            },
          ]
        : [
            {
              label: 'Status',
              key: 'released_at',
              xl: 12,
              lg: 12,
              sm: 12,
              render: () => (
                <span className="text-muted fs-13">
                  Set when the order is released: the BOM roll-up for this
                  quantity on the release date.
                </span>
              ),
            },
          ],
    },
  ];
};

export const PRODUCTION_ORDERS_DETAIL_CONFIG = {
  guideId: 'production-orders/detail',
  actions: buildProductionOrderActions(),
  sections: buildProductionOrderSections,
};

export default PRODUCTION_ORDERS_DETAIL_CONFIG;
