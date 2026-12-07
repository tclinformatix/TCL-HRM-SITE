import { DETAILS_ACTIONS } from '@/core';
import {
  ORDER_SOURCES,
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
  actions: [DETAILS_ACTIONS.HISTORY],
  sections: buildProductionOrderSections,
};

export default PRODUCTION_ORDERS_DETAIL_CONFIG;
