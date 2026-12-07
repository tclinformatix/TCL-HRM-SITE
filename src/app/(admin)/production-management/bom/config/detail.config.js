import { DETAILS_ACTIONS } from '@/core';

export const BOM_STEPS = {
  submit: {
    label: 'Submit for Approval',
    variant: 'success',
    icon: 'solar:check-circle-broken',
    message:
      'Send this BOM to its approvers? It cannot be edited while they review it.',
  },
  version: {
    label: 'New Version',
    variant: 'primary',
    icon: 'solar:copy-broken',
    message:
      'Create the next version as a draft? Production keeps using the current version until the new one is approved.',
  },
  archive: {
    label: 'Archive',
    variant: 'danger',
    icon: 'solar:archive-broken',
    message: 'Archive this BOM? Production stops using it immediately.',
  },
  delete: {
    label: 'Delete',
    variant: 'danger',
    icon: 'solar:trash-bin-trash-broken',
    message: 'Delete this draft BOM?',
  },
};

export const buildBomSections = (record) => {
  if (!record) return [];
  return [
    {
      title: 'Bill of Material',
      icon: 'solar:layers-minimalistic-broken',
      guideAnchor: 'bom/detail.overview',
      colProps: { lg: 7 },
      columns: 2,
      fields: [
        {
          label: 'Makes',
          key: 'item_name',
          render: (_, rec) => `${rec.item_name || ''} (${rec.item_sku || ''})`,
        },
        {
          label: 'Batch Output',
          key: 'output_quantity',
          render: (v, rec) => `${Number(v)} ${rec.output_uom_symbol || ''}`,
        },
        {
          label: 'Routing',
          key: 'routing_name',
          render: (v, rec) =>
            rec.routing ? `${v} (${rec.routing_code})` : 'None',
        },
        {
          label: 'Default',
          key: 'is_default',
          render: (v) => (v ? 'Default BOM for the item' : 'Alternate'),
        },
        { label: 'Valid From', key: 'valid_from' },
        {
          label: 'Main Product Cost Share',
          key: 'main_cost_share',
          render: (v) => `${Number(v)}%`,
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
        ...(record.remarks
          ? [{ label: 'Remarks', key: 'remarks', xl: 12, lg: 12, sm: 12 }]
          : []),
      ],
    },
  ];
};

export const BOM_DETAIL_CONFIG = {
  guideId: 'bom/detail',
  actions: [DETAILS_ACTIONS.HISTORY],
  sections: buildBomSections,
};

export default BOM_DETAIL_CONFIG;
