import { DETAILS_ACTIONS, PERMISSIONS } from '@/core';
import formatDate from '@/utils/formatDate';
import { formatMoney } from '@/utils/numberFormatter';

const isEditableStatus = (status) => ['draft', 'rejected'].includes(status);

export const RA_DETAIL_ACTIONS = [
  {
    key: DETAILS_ACTIONS.SUBMIT,
    permission: PERMISSIONS.CERTIFY,
    label: 'Submit for Certification',
    icon: 'solar:check-circle-broken',
    placement: 'primary',
    variant: 'soft-success',
    visible: (doc) => isEditableStatus(doc?.status),
    confirm: {
      title: 'Submit RA Bill for Certification',
      message:
        'Submit this Subcontractor RA Bill to the signatory workflow? On approval it posts Dr WIP / Cr AP.',
      confirmLabel: 'Submit',
      variant: 'success',
      icon: 'solar:check-circle-broken',
      irreversible: false,
    },
  },
  {
    key: 'pay_ra',
    permission: PERMISSIONS.POST,
    label: 'Pay',
    icon: 'solar:hand-money-broken',
    placement: 'primary',
    variant: 'soft-success',
    visible: (doc) => doc?.status === 'posted_to_ap' && !doc?.payment,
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
      title: 'Delete RA Bill',
      message: 'Permanently delete this draft Subcontractor RA Bill?',
      confirmLabel: 'Delete',
      variant: 'danger',
      icon: 'solar:trash-bin-trash-broken',
      irreversible: true,
    },
  },
  DETAILS_ACTIONS.HISTORY,
];

export const buildRaSections = (record) => {
  if (!record) return [];
  return [
    {
      title: 'RA Specifications',
      icon: 'solar:document-text-broken',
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
          label: 'Material Recovery',
          key: 'material_recovery_amount',
          monospace: true,
          render: (v) => (v != null ? `−${formatMoney(v)}` : '—'),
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
          label: 'AIT Value',
          key: 'ait_amount',
          monospace: true,
          render: (v) => (v != null ? `−${formatMoney(v)}` : '—'),
        },
        {
          label: 'Net Payable Amount',
          key: 'net_payable_amount',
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
          label: 'RA Date',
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
          render: (v, rec) => v || rec.ap_payable_ref || '—',
        },
        {
          label: 'Payment Reference',
          key: 'payment_no',
          monospace: true,
          render: (v, rec) => v || rec.payment_ref || '—',
        },
      ],
    },
  ];
};

export const RA_DETAIL_CONFIG = {
  actions: RA_DETAIL_ACTIONS,
  sections: buildRaSections,
};

export default RA_DETAIL_CONFIG;
