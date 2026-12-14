import { DETAILS_ACTIONS, PERMISSIONS } from '@/core';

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

export const BOM_DETAIL_ACTIONS = [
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
    label: BOM_STEPS.submit.label,
    icon: BOM_STEPS.submit.icon,
    placement: 'primary',
    variant: 'soft-success',
    visible: (doc) => Boolean(doc?.is_editable),
    confirm: {
      title: BOM_STEPS.submit.label,
      message: BOM_STEPS.submit.message,
      confirmLabel: BOM_STEPS.submit.label,
      variant: 'success',
      icon: BOM_STEPS.submit.icon,
      irreversible: false,
    },
  },
  {
    key: 'version',
    permission: PERMISSIONS.CREATE,
    label: BOM_STEPS.version.label,
    icon: BOM_STEPS.version.icon,
    placement: 'primary',
    variant: 'soft-primary',
    visible: (doc) =>
      doc?.status === 'APPROVED' && doc?.versions?.[0]?.id === doc?.id,
    confirm: {
      title: 'Create New BOM Version',
      message: BOM_STEPS.version.message,
      confirmLabel: BOM_STEPS.version.label,
      variant: 'primary',
      icon: BOM_STEPS.version.icon,
      irreversible: false,
    },
  },
  {
    key: DETAILS_ACTIONS.ARCHIVE,
    permission: PERMISSIONS.UPDATE,
    label: BOM_STEPS.archive.label,
    icon: BOM_STEPS.archive.icon,
    placement: 'dropdown',
    variant: 'danger',
    visible: (doc) => doc?.status === 'APPROVED',
    confirm: {
      title: 'Archive BOM',
      message: BOM_STEPS.archive.message,
      confirmLabel: BOM_STEPS.archive.label,
      variant: 'danger',
      icon: BOM_STEPS.archive.icon,
      irreversible: true,
    },
  },
  {
    key: DETAILS_ACTIONS.DELETE,
    permission: PERMISSIONS.DELETE,
    label: BOM_STEPS.delete.label,
    icon: BOM_STEPS.delete.icon,
    placement: 'dropdown',
    variant: 'danger',
    visible: (doc) => doc?.status === 'DRAFT',
    confirm: {
      title: 'Delete BOM',
      message: BOM_STEPS.delete.message,
      confirmLabel: BOM_STEPS.delete.label,
      variant: 'danger',
      icon: BOM_STEPS.delete.icon,
      irreversible: true,
    },
  },
  DETAILS_ACTIONS.HISTORY,
];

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
  actions: BOM_DETAIL_ACTIONS,
  sections: buildBomSections,
};

export default BOM_DETAIL_CONFIG;
