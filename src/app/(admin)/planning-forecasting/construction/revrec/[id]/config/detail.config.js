import Link from 'next/link';
import { DETAILS_ACTIONS, PERMISSIONS } from '@/core';
import formatDate from '@/utils/formatDate';
import { formatAmount, formatMoney } from '@/utils/numberFormatter';

export const REVREC_DETAIL_ACTIONS = [
  {
    key: DETAILS_ACTIONS.POST,
    permission: PERMISSIONS.POST,
    label: 'Post',
    icon: 'solar:upload-broken',
    placement: 'primary',
    variant: 'soft-success',
    visible: (doc) => doc?.status === 'draft' && doc?.can_post === true,
    confirm: {
      title: 'Post Revenue Recognition Run',
      message:
        'Are you sure you want to post this revenue recognition run to GL?',
      confirmLabel: 'Post',
      variant: 'success',
      icon: 'solar:upload-broken',
      irreversible: true,
    },
  },
  {
    key: DETAILS_ACTIONS.REVERSE,
    permission: PERMISSIONS.REVERSE,
    label: 'Reverse',
    icon: 'solar:undo-left-broken',
    placement: 'dropdown',
    variant: 'warning',
    visible: (doc) => doc?.status === 'posted' && doc?.can_reverse === true,
    confirm: {
      title: 'Reverse Revenue Recognition Run',
      message:
        'Are you sure you want to reverse this revenue recognition run and its journal entry?',
      confirmLabel: 'Reverse',
      variant: 'warning',
      icon: 'solar:undo-left-broken',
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
      title: 'Delete Revenue Recognition Run',
      message: 'Permanently delete this draft revenue recognition run?',
      confirmLabel: 'Delete',
      variant: 'danger',
      icon: 'solar:trash-bin-trash-broken',
      irreversible: true,
    },
  },
  DETAILS_ACTIONS.HISTORY,
];

export const buildRevRecSections = (record) => {
  if (!record) return [];
  return [
    {
      title: 'Run Specifications',
      icon: 'solar:chart-square-broken',
      columns: 4,
      fields: [
        {
          label: 'Contract Value (Snapshot)',
          key: 'contract_value_snapshot',
          monospace: true,
          render: (v) => (v != null ? formatMoney(v) : '—'),
        },
        {
          label: 'Estimated Cost (EAC Snapshot)',
          key: 'estimated_cost_snapshot',
          monospace: true,
          render: (v) => (v != null ? formatMoney(v) : '—'),
        },
        {
          label: 'Cost Incurred to Date',
          key: 'cost_incurred_to_date',
          monospace: true,
          render: (v) => (v != null ? formatMoney(v) : '—'),
        },
        {
          label: 'Percent Complete',
          key: 'percent_complete',
          monospace: true,
          render: (v) => (v != null ? `${Number(v).toFixed(3)}%` : '—'),
        },
        {
          label: 'Recognised Revenue to Date',
          key: 'recognised_revenue_to_date',
          monospace: true,
          render: (v) => (v != null ? formatAmount(v) : '—'),
        },
        {
          label: 'Recognised Cost to Date',
          key: 'recognised_cost_to_date',
          monospace: true,
          render: (v) => (v != null ? formatAmount(v) : '—'),
        },
        {
          label: 'Billed to Date',
          key: 'billed_to_date',
          monospace: true,
          render: (v) => (v != null ? formatAmount(v) : '—'),
        },
        {
          label: 'As Of Date',
          key: 'as_of_date',
          render: (v) => (v ? formatDate(v) : '—'),
        },
        {
          label: 'Period Revenue',
          key: 'period_revenue',
          render: (v) =>
            v != null ? (
              <span className="font-monospace fw-semibold text-primary">
                {formatMoney(v)}
              </span>
            ) : (
              '—'
            ),
        },
        {
          label: 'Period Cost',
          key: 'period_cost',
          render: (v) =>
            v != null ? (
              <span className="font-monospace fw-semibold text-secondary">
                {formatMoney(v)}
              </span>
            ) : (
              '—'
            ),
        },
        {
          label: 'Unbilled Amount',
          key: 'unbilled_amount',
          render: (v) =>
            v != null ? (
              <span className="font-monospace fw-semibold text-success">
                {formatMoney(v)}
              </span>
            ) : (
              '—'
            ),
        },
        {
          label: 'Deferred Amount',
          key: 'deferred_amount',
          render: (v) =>
            v != null ? (
              <span className="font-monospace fw-semibold text-danger">
                {formatMoney(v)}
              </span>
            ) : (
              '—'
            ),
        },
        {
          label: 'Method',
          key: 'method',
          render: (v, rec) => rec.method_display || v || '—',
        },
        { label: 'Period Label', key: 'period_label' },
        { label: 'Journal Reference', key: 'journal_doc_no', monospace: true },
        {
          label: 'WIP Relief Document',
          key: 'wip_relief_no',
          render: (v, rec) =>
            rec.wip_relief ? (
              <Link
                href={`/planning-forecasting/construction/wip-relief/${rec.wip_relief}`}
                className="font-monospace fw-semibold"
              >
                {v || rec.wip_relief}
              </Link>
            ) : (
              <span className="font-monospace">{v || '—'}</span>
            ),
        },
      ],
    },
  ];
};

export const REVREC_DETAIL_CONFIG = {
  actions: REVREC_DETAIL_ACTIONS,
  sections: buildRevRecSections,
};

export default REVREC_DETAIL_CONFIG;
