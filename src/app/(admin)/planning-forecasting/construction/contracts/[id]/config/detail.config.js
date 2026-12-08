import { DETAILS_ACTIONS, PERMISSIONS } from '@/core';
import formatDate from '@/utils/formatDate';
import { formatMoney } from '@/utils/numberFormatter';

const CONTRACT_TYPE_LABELS = {
  lump_sum: 'Lump Sum',
  item_rate: 'Item Rate',
  cost_plus: 'Cost Plus',
  epc: 'EPC',
  percentage_rate: 'Percentage Rate',
};

export const CONTRACT_DETAIL_ACTIONS = [
  {
    key: DETAILS_ACTIONS.SUBMIT,
    permission: PERMISSIONS.APPROVE,
    label: 'Submit for Approval',
    icon: 'solar:check-circle-broken',
    placement: 'primary',
    variant: 'soft-success',
    visible: (doc) => doc?.status === 'draft',
    confirm: {
      title: 'Submit Contract for Approval',
      message: 'Submit this draft contract to the signatory workflow for approval?',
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
      title: 'Delete Contract',
      message: 'Permanently delete this draft construction contract?',
      confirmLabel: 'Delete',
      variant: 'danger',
      icon: 'solar:trash-bin-trash-broken',
      irreversible: true,
    },
  },
  DETAILS_ACTIONS.HISTORY,
];

export const buildContractSections = (record) => {
  if (!record) return [];
  const curr = record.currency_code ? ` ${record.currency_code}` : '';
  const escalationDisplay =
    typeof record.escalation_formula === 'object' && record.escalation_formula
      ? record.escalation_formula.formula ||
        JSON.stringify(record.escalation_formula)
      : record.escalation_formula || '—';

  return [
    {
      title: 'Contract Specifications',
      icon: 'solar:document-broken',
      columns: 3,
      fields: [
        { label: 'Contract No', key: 'contract_no', monospace: true },
        { label: 'Title', key: 'title' },
        {
          label: 'Project',
          key: 'project_code',
          render: (v, rec) =>
            rec.project_name
              ? `${rec.project_name} (${rec.project_code || v})`
              : v || '—',
        },
        { label: 'Client Name', key: 'client_name' },
        { label: 'Client Ref', key: 'client_ref', monospace: true },
        {
          label: 'Contract Type',
          key: 'contract_type',
          render: (v, rec) =>
            rec.contract_type_display || CONTRACT_TYPE_LABELS[v] || v || '—',
        },
        {
          label: 'Contract Value',
          key: 'contract_value',
          monospace: true,
          render: (v) =>
            v != null ? `${formatMoney(v)}${curr}` : '—',
        },
        {
          label: 'Original Value',
          key: 'original_value',
          monospace: true,
          render: (v) =>
            Number(v) ? `${formatMoney(v)}${curr}` : 'Set on approval',
        },
        {
          label: 'Window',
          key: 'start_date',
          render: (v, rec) =>
            v
              ? `${formatDate(v)} → ${rec.completion_date ? formatDate(rec.completion_date) : '—'}`
              : '—',
        },
        {
          label: 'Defect Liability',
          key: 'defect_liability_days',
          render: (v) => (v ? `${v} days` : '—'),
        },
        { label: 'Approved By', key: 'approved_by' },
        {
          label: 'Approved At',
          key: 'approved_at',
          render: (v) => (v ? formatDate(v) : '—'),
        },
      ],
    },
    {
      title: 'Financial & Escalation Details',
      icon: 'solar:wallet-money-broken',
      columns: 4,
      fields: [
        {
          label: 'Retention %',
          key: 'retention_pct',
          monospace: true,
          render: (v) => (v != null ? `${formatMoney(v)}%` : '—'),
        },
        {
          label: 'Retention Cap %',
          key: 'retention_cap_pct',
          monospace: true,
          render: (v) => (v != null ? `${formatMoney(v)}%` : '—'),
        },
        {
          label: 'Advance %',
          key: 'mobilization_advance_pct',
          monospace: true,
          render: (v) => (v != null ? `${formatMoney(v)}%` : '—'),
        },
        {
          label: 'Advance Recovery %',
          key: 'advance_recovery_pct',
          monospace: true,
          render: (v) => (v != null ? `${formatMoney(v)}%` : '—'),
        },
        {
          label: 'Price Escalation',
          key: 'has_escalation',
          render: (v) => (v ? 'Yes' : 'No'),
        },
        ...(record.has_escalation
          ? [
              {
                label: 'Escalation Formula',
                key: 'escalation_formula',
                xl: 6,
                lg: 6,
                render: () => escalationDisplay,
              },
            ]
          : []),
        {
          label: 'Created At',
          key: 'created_at',
          render: (v) => (v ? formatDate(v) : '—'),
        },
        {
          label: 'Updated At',
          key: 'updated_at',
          render: (v) => (v ? formatDate(v) : '—'),
        },
      ],
    },
  ];
};

export const CONTRACT_DETAIL_CONFIG = {
  actions: CONTRACT_DETAIL_ACTIONS,
  sections: buildContractSections,
};

export default CONTRACT_DETAIL_CONFIG;
