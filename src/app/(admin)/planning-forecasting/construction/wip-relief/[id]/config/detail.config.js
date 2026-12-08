import Link from 'next/link';
import { DETAILS_ACTIONS, PERMISSIONS } from '@/core';
import formatDate from '@/utils/formatDate';
import { formatMoney } from '@/utils/numberFormatter';

export const WIP_RELIEF_DETAIL_ACTIONS = [
  {
    key: DETAILS_ACTIONS.SUBMIT,
    permission: PERMISSIONS.CREATE,
    label: 'Submit for Approval',
    icon: 'solar:check-circle-broken',
    placement: 'primary',
    variant: 'soft-success',
    visible: (doc) => doc?.status === 'draft',
    confirm: {
      title: 'Submit WIP Relief Document',
      message:
        'Submit this WIP Relief Document to the signatory workflow? On approval it posts Dr COGS / Cr WIP.',
      confirmLabel: 'Submit',
      variant: 'success',
      icon: 'solar:check-circle-broken',
      irreversible: false,
    },
  },
  {
    key: DETAILS_ACTIONS.REVERSE,
    permission: PERMISSIONS.REVERSE,
    label: 'Reverse',
    icon: 'solar:undo-left-broken',
    placement: 'dropdown',
    variant: 'warning',
    visible: (doc) =>
      doc?.status === 'posted' || Boolean(doc?.can_reverse),
    confirm: {
      title: 'Reverse WIP Relief Document',
      message:
        'Reverse this posted WIP Relief Document and its journal entry?',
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
      title: 'Delete WIP Relief Document',
      message: 'Permanently delete this draft WIP Relief Document?',
      confirmLabel: 'Delete',
      variant: 'danger',
      icon: 'solar:trash-bin-trash-broken',
      irreversible: true,
    },
  },
  DETAILS_ACTIONS.HISTORY,
];

export const buildWipReliefSections = (record) => {
  if (!record) return [];
  return [
    {
      title: 'Relief Specifications',
      icon: 'solar:wallet-money-broken',
      columns: 3,
      fields: [
        { label: 'Relief No', key: 'relief_no', monospace: true },
        {
          label: 'Project',
          key: 'project_code',
          render: (v, rec) =>
            rec.project_name ? `${rec.project_name} (${v || ''})` : v || '—',
        },
        {
          label: 'Contract',
          key: 'contract_no',
          render: (v, rec) => {
            const label = v
              ? `${v}${rec.contract_title ? ` — ${rec.contract_title}` : ''}`
              : '—';
            return rec.contract && v ? (
              <Link
                href={`/planning-forecasting/construction/contracts/${rec.contract}`}
                className="fw-medium"
              >
                {label}
              </Link>
            ) : (
              label
            );
          },
        },
        {
          label: 'Trigger',
          key: 'trigger',
          render: (v, rec) => rec.trigger_display || v || '—',
        },
        {
          label: 'Relief Date',
          key: 'relief_date',
          render: (v) => (v ? formatDate(v) : '—'),
        },
        {
          label: 'Total Amount',
          key: 'total_amount_base',
          monospace: true,
          render: (v) => formatMoney(v || 0),
        },
        ...(record.journal_doc_no
          ? [
              {
                label: 'Linked Journal Entry',
                key: 'journal_doc_no',
                monospace: true,
              },
            ]
          : []),
        {
          label: 'Narration',
          key: 'narration',
          xl: 12,
          lg: 12,
          sm: 12,
        },
      ],
    },
  ];
};

export const WIP_RELIEF_DETAIL_CONFIG = {
  actions: WIP_RELIEF_DETAIL_ACTIONS,
  sections: buildWipReliefSections,
};

export default WIP_RELIEF_DETAIL_CONFIG;
