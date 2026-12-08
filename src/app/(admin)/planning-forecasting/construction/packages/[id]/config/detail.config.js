import { DETAILS_ACTIONS, PERMISSIONS } from '@/core';
import formatDate from '@/utils/formatDate';
import { formatMoney } from '@/utils/numberFormatter';

export const PACKAGE_DETAIL_ACTIONS = [
  {
    key: 'award',
    permission: PERMISSIONS.UPDATE,
    label: 'Award Package',
    icon: 'solar:medal-star-broken',
    placement: 'primary',
    variant: 'soft-success',
    visible: (doc) => Boolean(doc?.can_award),
    confirm: {
      title: 'Award Subcontract Package',
      message:
        'Are you sure you want to award this subcontract package? This records committed costs in the WIP report and cannot be undone.',
      confirmLabel: 'Award Package',
      variant: 'success',
      icon: 'solar:medal-star-broken',
      irreversible: true,
    },
  },
  {
    key: DETAILS_ACTIONS.EDIT,
    permission: PERMISSIONS.UPDATE,
    label: 'Edit',
    icon: 'solar:pen-2-broken',
    placement: 'primary',
    variant: 'soft-warning',
    visible: (doc) => Boolean(doc?.can_edit),
  },
  {
    key: DETAILS_ACTIONS.DELETE,
    permission: PERMISSIONS.DELETE,
    label: 'Delete',
    icon: 'solar:trash-bin-trash-broken',
    placement: 'dropdown',
    variant: 'danger',
    visible: (doc) => Boolean(doc?.can_delete),
    confirm: {
      title: 'Delete Subcontract Package',
      message: 'Permanently delete this subcontract package?',
      confirmLabel: 'Delete',
      variant: 'danger',
      icon: 'solar:trash-bin-trash-broken',
      irreversible: true,
    },
  },
  DETAILS_ACTIONS.HISTORY,
];

export const buildPackageSections = (record) => {
  if (!record) return [];
  const curr = record.currency_code ? ` ${record.currency_code}` : '';
  return [
    {
      title: 'Package Specifications',
      icon: 'solar:box-minimalistic-broken',
      columns: 3,
      fields: [
        { label: 'Package Number', key: 'package_no', monospace: true },
        { label: 'Title', key: 'title' },
        { label: 'Project Code', key: 'project_code', monospace: true },
        {
          label: 'Execution Mode',
          key: 'execution_mode',
          render: (v, rec) => rec.execution_mode_display || v || '—',
        },
        ...(record.execution_mode === 'subcontract'
          ? [
              {
                label: 'Subcontractor',
                key: 'subcontractor',
                render: (v) =>
                  v?.code
                    ? `${v.supplier_name} (${v.code})`
                    : v?.supplier_name || '—',
              },
            ]
          : []),
        {
          label: 'Value',
          key: 'package_value',
          render: (v) =>
            v != null ? (
              <span className="font-monospace fw-semibold text-primary">
                {formatMoney(v)}
                {curr}
              </span>
            ) : (
              '—'
            ),
        },
        {
          label: 'Retention %',
          key: 'retention_pct',
          monospace: true,
          render: (v) => (v != null ? `${v}%` : '—'),
        },
        {
          label: 'Advance %',
          key: 'advance_pct',
          monospace: true,
          render: (v) => (v != null ? `${v}%` : '—'),
        },
        {
          label: 'Adv. Recovery %',
          key: 'advance_recovery_pct',
          monospace: true,
          render: (v) => (v != null ? `${v}%` : '—'),
        },
        {
          label: 'Back to Back',
          key: 'is_back_to_back',
          render: (v) => (v ? 'Yes' : 'No'),
        },
        {
          label: 'Awarded At',
          key: 'awarded_at',
          render: (v) => (v ? formatDate(v) : '—'),
        },
      ],
    },
  ];
};

export const PACKAGE_DETAIL_CONFIG = {
  actions: PACKAGE_DETAIL_ACTIONS,
  sections: buildPackageSections,
};

export default PACKAGE_DETAIL_CONFIG;
