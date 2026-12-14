import { DETAILS_ACTIONS, PERMISSIONS } from '@/core';
import EntityLink from '@/components/planning/EntityLink';
import formatDate from '@/utils/formatDate';
import { formatMoney } from '@/utils/numberFormatter';
import { VO_TYPE_LABELS } from './form.config';

export const VO_DETAIL_ACTIONS = [
  {
    key: DETAILS_ACTIONS.SUBMIT,
    permission: PERMISSIONS.UPDATE,
    label: 'Submit for Approval',
    icon: 'solar:check-circle-broken',
    placement: 'primary',
    variant: 'soft-success',
    visible: (doc) => doc?.status === 'draft',
    confirm: {
      title: 'Submit Variation Order',
      message: 'Submit this draft variation order to the signatory workflow?',
      confirmLabel: 'Submit',
      variant: 'success',
      icon: 'solar:check-circle-broken',
      irreversible: false,
    },
  },
  {
    key: DETAILS_ACTIONS.EDIT,
    permission: PERMISSIONS.UPDATE,
    label: 'Edit',
    icon: 'solar:pen-2-broken',
    placement: 'primary',
    variant: 'soft-warning',
    visible: (doc) => doc?.status === 'draft',
  },
  {
    key: DETAILS_ACTIONS.DELETE,
    permission: PERMISSIONS.DELETE,
    label: 'Delete',
    icon: 'solar:trash-bin-trash-broken',
    placement: 'dropdown',
    variant: 'danger',
    visible: (doc) => doc?.status === 'draft',
    confirm: {
      title: 'Delete Variation Order',
      message: 'Permanently delete this draft variation order?',
      confirmLabel: 'Delete',
      variant: 'danger',
      icon: 'solar:trash-bin-trash-broken',
      irreversible: true,
    },
  },
  DETAILS_ACTIONS.HISTORY,
];

export const buildVoSections = (record) => {
  if (!record) return [];
  return [
    {
      title: 'Variation Order Specifications',
      icon: 'solar:diagram-up-broken',
      columns: 3,
      fields: [
        { label: 'VO Number', key: 'vo_no', monospace: true },
        { label: 'Title', key: 'title' },
        { label: 'Contract No', key: 'contract_no', monospace: true },
        { label: 'Project Code', key: 'project', monospace: true },
        {
          label: 'VO Type',
          key: 'vo_type',
          render: (v, rec) => VO_TYPE_LABELS[v] || rec.vo_type_display || v || '—',
        },
        {
          label: 'Value Impact',
          key: 'contract_value_impact',
          render: (v) =>
            v != null ? (
              <span
                className={`font-monospace fw-semibold ${
                  Number(v) < 0 ? 'text-danger' : 'text-success'
                }`}
              >
                {formatMoney(v)}
              </span>
            ) : (
              '—'
            ),
        },
        {
          label: 'Time Impact',
          key: 'time_impact_days',
          render: (v) => (v != null ? `${v} days` : '—'),
        },
        {
          label: 'Revised Contract Value',
          key: 'revised_contract_value',
          monospace: true,
          render: (v) => (v != null ? formatMoney(v) : '—'),
        },
        {
          label: 'Scope CR',
          key: 'scope_change_request',
          render: (v, rec) =>
            v ? (
              <EntityLink
                type="cr"
                id={v}
                projectCode={rec.project}
                label="Scope Change Request"
              />
            ) : (
              '—'
            ),
        },
        { label: 'Requested By', key: 'requested_by' },
        {
          label: 'Decided At',
          key: 'decided_at',
          render: (v) => (v ? formatDate(v) : '—'),
        },
        {
          label: 'Description',
          key: 'description',
          xl: 12,
          lg: 12,
          sm: 12,
        },
        {
          label: 'Justification',
          key: 'justification',
          xl: 12,
          lg: 12,
          sm: 12,
        },
      ],
    },
  ];
};

export const VO_DETAIL_CONFIG = {
  actions: VO_DETAIL_ACTIONS,
  sections: buildVoSections,
};

export default VO_DETAIL_CONFIG;
