import Link from 'next/link';
import { DETAILS_ACTIONS, PERMISSIONS, VoucherLink, formatAmount } from '@/core';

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

export const isReceiptAwaitingQc = (doc) =>
  doc?.status === 'POSTED' &&
  (doc?.lines || []).some((l) => l.qc_state === 'PENDING');

export const buildReceiptActions = ({ hasOrder = false } = {}) => [
  {
    key: DETAILS_ACTIONS.EDIT,
    permission: PERMISSIONS.UPDATE,
    label: 'Edit',
    icon: 'solar:pen-2-broken',
    placement: 'primary',
    variant: 'soft-warning',
    visible: (doc) => Boolean(doc?.is_editable && hasOrder),
  },
  {
    key: DETAILS_ACTIONS.SUBMIT,
    permission: PERMISSIONS.SUBMIT,
    label: RECEIPT_STEPS.submit.label,
    icon: RECEIPT_STEPS.submit.icon,
    placement: 'primary',
    variant: 'soft-success',
    visible: (doc) => Boolean(doc?.is_editable),
    confirm: {
      title: RECEIPT_STEPS.submit.label,
      message: RECEIPT_STEPS.submit.message,
      confirmLabel: RECEIPT_STEPS.submit.label,
      variant: 'success',
      icon: RECEIPT_STEPS.submit.icon,
      irreversible: false,
    },
  },
  {
    key: 'qc_release',
    permission: PERMISSIONS.QC,
    label: RECEIPT_STEPS.release.label,
    icon: RECEIPT_STEPS.release.icon,
    placement: 'primary',
    variant: 'soft-success',
    visible: (doc) => isReceiptAwaitingQc(doc),
    confirm: {
      title: RECEIPT_STEPS.release.label,
      message: RECEIPT_STEPS.release.message,
      confirmLabel: RECEIPT_STEPS.release.label,
      variant: 'success',
      icon: RECEIPT_STEPS.release.icon,
      irreversible: true,
    },
  },
  {
    key: 'qc_reject',
    permission: PERMISSIONS.QC,
    label: 'QC Reject',
    icon: 'solar:shield-cross-broken',
    placement: 'dropdown',
    variant: 'danger',
    requiresReason: true,
    irreversible: true,
    modalTitle: 'QC Reject',
    modalMessage:
      'Everything awaiting QC leaves quarantine and is written off to the scrap loss account.',
    submitLabel: 'Reject',
    visible: (doc) => isReceiptAwaitingQc(doc),
  },
  {
    key: DETAILS_ACTIONS.CANCEL,
    permission: PERMISSIONS.CANCEL,
    label: 'Cancel Receipt',
    icon: 'solar:close-circle-broken',
    placement: 'dropdown',
    variant: 'danger',
    requiresReason: true,
    irreversible: true,
    modalTitle: 'Cancel Receipt',
    modalMessage:
      'A posted receipt is reversed: the output leaves stock, its voucher and its backflush issues are reversed. Not possible once the output has been used.',
    submitLabel: 'Cancel It',
    visible: (doc) => ['DRAFT', 'REJECTED', 'POSTED'].includes(doc?.status),
  },
  {
    key: DETAILS_ACTIONS.DELETE,
    permission: PERMISSIONS.DELETE,
    label: RECEIPT_STEPS.delete.label,
    icon: RECEIPT_STEPS.delete.icon,
    placement: 'dropdown',
    variant: 'danger',
    visible: (doc) => doc?.status === 'DRAFT',
    confirm: {
      title: 'Delete Production Receipt',
      message: RECEIPT_STEPS.delete.message,
      confirmLabel: RECEIPT_STEPS.delete.label,
      variant: 'danger',
      icon: RECEIPT_STEPS.delete.icon,
      irreversible: true,
    },
  },
  DETAILS_ACTIONS.HISTORY,
];

export const buildReceiptSections = (record) => {
  if (!record) return [];
  return [
    {
      title: 'Receipt',
      icon: 'solar:inbox-in-broken',
      guideAnchor: 'production-execution/detail.overview',
      columns: 3,
      fields: [
        {
          label: 'Production Order',
          key: 'order_no',
          render: (v, rec) =>
            rec?.order ? (
              <Link
                href={
                  rec.company
                    ? `/production-management/production-orders/${rec.order}?company=${rec.company}`
                    : `/production-management/production-orders/${rec.order}`
                }
                className="font-monospace fw-semibold"
              >
                {v || rec.order}
              </Link>
            ) : (
              v || '—'
            ),
        },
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
          render: (v) => <span className="font-monospace">{formatAmount(v)}</span>,
        },
        {
          label: 'Voucher',
          key: 'voucher',
          render: (v, rec) => (
            <VoucherLink voucher={v} companyId={rec?.company} />
          ),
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
  actions: buildReceiptActions(),
  sections: buildReceiptSections,
};

export default PRODUCTION_RECEIPT_DETAIL_CONFIG;
