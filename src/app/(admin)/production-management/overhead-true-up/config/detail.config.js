import Link from 'next/link';
import { DETAILS_ACTIONS } from '@/core';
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
          render: (v, rec) =>
            v ? (
              <Link
                href={`/accounting/voucher-details/${v.id}?company=${rec.company || ''}`}
              >
                {v.doc_no}{' '}
                <span className="text-muted fs-11">
                  {String(v.status || '').toLowerCase()}
                </span>
              </Link>
            ) : (
              '—'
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
  actions: [DETAILS_ACTIONS.HISTORY],
  sections: buildOverheadSections,
};

export default OVERHEAD_TRUE_UP_DETAIL_CONFIG;
