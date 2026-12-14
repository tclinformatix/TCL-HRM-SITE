import { DETAILS_ACTIONS, PERMISSIONS } from '@/core';
import formatDate from '@/utils/formatDate';
import { formatMoney } from '@/utils/numberFormatter';

const isEditableStatus = (status) => ['draft', 'rejected'].includes(status);

export const IPC_DETAIL_ACTIONS = [
  {
    key: DETAILS_ACTIONS.SUBMIT,
    permission: PERMISSIONS.CERTIFY,
    label: 'Submit for Certification',
    icon: 'solar:check-circle-broken',
    placement: 'primary',
    variant: 'soft-success',
    visible: (doc) => isEditableStatus(doc?.status),
    confirm: {
      title: 'Submit IPC for Certification',
      message:
        'Submit this Interim Payment Certificate to the signatory workflow? On approval it posts Dr AR / Cr Revenue.',
      confirmLabel: 'Submit',
      variant: 'success',
      icon: 'solar:check-circle-broken',
      irreversible: false,
    },
  },
  {
    key: 'post_receipt',
    permission: PERMISSIONS.POST,
    label: 'Post Receipt',
    icon: 'solar:hand-money-broken',
    placement: 'primary',
    variant: 'soft-success',
    visible: (doc) =>
      ['certified', 'invoiced'].includes(doc?.status) && !doc?.client_receipt,
  },
  {
    key: DETAILS_ACTIONS.EDIT,
    permission: PERMISSIONS.UPDATE,
    label: 'Edit',
    icon: 'solar:pen-2-broken',
    placement: 'primary',
    variant: 'soft-warning',
    visible: (doc) => isEditableStatus(doc?.status),
  },
  {
    key: DETAILS_ACTIONS.DELETE,
    permission: PERMISSIONS.DELETE,
    label: 'Delete',
    icon: 'solar:trash-bin-trash-broken',
    placement: 'dropdown',
    variant: 'danger',
    visible: (doc) => isEditableStatus(doc?.status),
    confirm: {
      title: 'Delete IPC',
      message: 'Permanently delete this draft Interim Payment Certificate?',
      confirmLabel: 'Delete',
      variant: 'danger',
      icon: 'solar:trash-bin-trash-broken',
      irreversible: true,
    },
  },
  DETAILS_ACTIONS.HISTORY,
];

export const buildIpcSections = (record) => {
  if (!record) return [];
  return [
    {
      title: 'IPC Specifications',
      icon: 'solar:bill-list-broken',
      columns: 4,
      fields: [
        {
          label: 'Gross Work Value',
          key: 'gross_work_value',
          monospace: true,
          render: (v) => (v != null ? formatMoney(v) : '—'),
        },
        {
          label: 'Escalation Value',
          key: 'escalation_amount',
          monospace: true,
          render: (v) => (v != null ? `+${formatMoney(v)}` : '—'),
        },
        {
          label: 'Retention Value',
          key: 'retention_amount',
          monospace: true,
          render: (v) => (v != null ? `−${formatMoney(v)}` : '—'),
        },
        {
          label: 'Advance Recovery',
          key: 'advance_recovery_amount',
          monospace: true,
          render: (v) => (v != null ? `−${formatMoney(v)}` : '—'),
        },
        {
          label: 'VAT Value',
          key: 'vat_amount',
          monospace: true,
          render: (v) => (v != null ? `+${formatMoney(v)}` : '—'),
        },
        {
          label: 'Withholding Tax',
          key: 'tax_amount',
          monospace: true,
          render: (v) => (v != null ? `−${formatMoney(v)}` : '—'),
        },
        {
          label: 'Net Certified Amount',
          key: 'net_certified_amount',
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
          label: 'Previous Cum. Value',
          key: 'previous_cum_value',
          monospace: true,
          render: (v) => (v != null ? formatMoney(v) : '—'),
        },
        {
          label: 'IPC Date',
          key: 'created_at',
          render: (v) => (v ? formatDate(v) : '—'),
        },
        {
          label: 'Billing Period',
          key: 'period_from',
          render: (v, rec) =>
            v
              ? `${formatDate(v)} to ${rec.period_to ? formatDate(rec.period_to) : '—'}`
              : '—',
        },
        {
          label: 'Journal Reference',
          key: 'journal_doc_no',
          monospace: true,
        },
        {
          label: 'Receipt Reference',
          key: 'receipt_no',
          monospace: true,
          render: (v, rec) =>
            v ? `${v}${rec.receipt_status ? ` (${rec.receipt_status})` : ''}` : '—',
        },
      ],
    },
  ];
};

export const IPC_DETAIL_CONFIG = {
  actions: IPC_DETAIL_ACTIONS,
  sections: buildIpcSections,
};

export default IPC_DETAIL_CONFIG;
