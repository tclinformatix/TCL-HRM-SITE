import { DETAILS_ACTIONS, PERMISSIONS, VoucherLink } from '@/core';
import { overheadTrueUpApi } from '@/components/production/productionApi';

export const OVERHEAD_STEPS = {
  recompute: {
    label: 'Recompute',
    variant: 'info',
    icon: 'solar:refresh-broken',
    message: 'Re-read the plant spend and absorption for the period?',
    run: (id) => overheadTrueUpApi.postAction(id, 'recompute'),
  },
  submit: {
    label: 'Submit for Approval',
    variant: 'success',
    icon: 'solar:check-circle-broken',
    message:
      'The figures are recomputed, then sent to the approvers. On approval the gap is posted to overhead variance at the period end.',
    run: (id) => overheadTrueUpApi.submitApproval(id),
  },
};

export const OVERHEAD_TRUE_UP_DETAIL_ACTIONS = [
  {
    key: 'recompute',
    permission: PERMISSIONS.UPDATE,
    label: OVERHEAD_STEPS.recompute.label,
    icon: OVERHEAD_STEPS.recompute.icon,
    placement: 'primary',
    variant: 'soft-info',
    visible: (doc) => Boolean(doc?.is_editable),
    confirm: {
      title: 'Recompute Overhead True-up',
      message: OVERHEAD_STEPS.recompute.message,
      confirmLabel: OVERHEAD_STEPS.recompute.label,
      variant: 'info',
      icon: OVERHEAD_STEPS.recompute.icon,
      irreversible: false,
    },
  },
  {
    key: DETAILS_ACTIONS.SUBMIT,
    permission: PERMISSIONS.SUBMIT,
    label: OVERHEAD_STEPS.submit.label,
    icon: OVERHEAD_STEPS.submit.icon,
    placement: 'primary',
    variant: 'soft-success',
    visible: (doc) => Boolean(doc?.is_editable),
    confirm: {
      title: OVERHEAD_STEPS.submit.label,
      message: OVERHEAD_STEPS.submit.message,
      confirmLabel: OVERHEAD_STEPS.submit.label,
      variant: 'success',
      icon: OVERHEAD_STEPS.submit.icon,
      irreversible: false,
    },
  },
  {
    key: DETAILS_ACTIONS.CANCEL,
    permission: PERMISSIONS.CANCEL,
    label: 'Cancel True-up',
    icon: 'solar:close-circle-broken',
    placement: 'dropdown',
    variant: 'danger',
    requiresReason: true,
    irreversible: true,
    modalTitle: 'Cancel True-up',
    modalMessage:
      'If posted, the voucher is reversed; if draft, the run is set aside. Either way, the period can be trued-up again.',
    submitLabel: 'Cancel It',
    visible: (doc) => ['DRAFT', 'REJECTED', 'POSTED'].includes(doc?.status),
  },
  DETAILS_ACTIONS.HISTORY,
];

export const buildOverheadSections = (record) => {
  if (!record) return [];
  return [
    {
      title: 'True-up',
      icon: 'solar:scale-broken',
      guideAnchor: 'production-overhead/detail.overview',
      columns: 4,
      fields: [
        { label: 'Period', key: 'period_name' },
        {
          label: 'Computed',
          key: 'computed_at',
          render: (v) => (v ? new Date(v).toLocaleString() : '—'),
        },
        {
          label: 'Voucher',
          key: 'voucher',
          render: (v, rec) => (
            <VoucherLink voucher={v} companyId={rec?.company} />
          ),
        },
        {
          label: 'Posted',
          key: 'posted_at',
          render: (v) => (v ? new Date(v).toLocaleString() : '—'),
        },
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
  ];
};

export const OVERHEAD_TRUE_UP_DETAIL_CONFIG = {
  guideId: 'production-overhead/detail',
  actions: OVERHEAD_TRUE_UP_DETAIL_ACTIONS,
  sections: buildOverheadSections,
};

export default OVERHEAD_TRUE_UP_DETAIL_CONFIG;
