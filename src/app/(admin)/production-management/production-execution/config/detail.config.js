import { DETAILS_ACTIONS } from '@/core';
import { money } from '@/components/production/productionHelpers';

export const RECEIPT_STEPS = {
  delete: {
    label: 'Delete',
    variant: 'danger',
    icon: 'solar:trash-bin-trash-broken',
    message: 'Delete this draft receipt?',
  },
  submit: {
    label: 'Submit for Approval',
    variant: 'success',
    icon: 'solar:check-circle-broken',
    message:
      'Send this receipt to its approvers? On approval the output goes into stock at standard cost and backflushed components are issued.',
  },
  release: {
    label: 'QC Release',
    variant: 'success',
    icon: 'solar:shield-check-broken',
    message: 'Release everything awaiting QC into available stock?',
  },
};

export const buildReceiptSections = (record) => {
  if (!record) return [];
  return [
    {
      title: 'Receipt',
      icon: 'solar:inbox-in-broken',
      guideAnchor: 'production-execution/detail.overview',
      colProps: { lg: 7 },
      columns: 2,
      fields: [
        { label: 'Production Order', key: 'order_no' },
        { label: 'Date', key: 'receipt_date' },
        { label: 'Store', key: 'warehouse_name' },
        {
          label: 'Quality Check',
          key: 'qc_required',
          render: (v) =>
            v ? 'Required — output waits in quarantine' : 'Not required',
        },
        {
          label: 'Value at Standard',
          key: 'total_value',
          render: (v) => money(v),
        },
        {
          label: 'Voucher',
          key: 'voucher',
          render: (v) => v?.doc_no || '—',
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

export const PRODUCTION_RECEIPT_DETAIL_CONFIG = {
  guideId: 'production-execution/detail',
  actions: [DETAILS_ACTIONS.HISTORY],
  sections: buildReceiptSections,
};

export default PRODUCTION_RECEIPT_DETAIL_CONFIG;
