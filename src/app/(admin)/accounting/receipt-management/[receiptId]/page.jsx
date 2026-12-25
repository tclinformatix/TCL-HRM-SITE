'use client';

import React, { useMemo } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { AppButton, CrudDetailsPage, todayDhaka, useModal } from '@/core';
import { RECEIPT_MANAGEMENT_CONFIG } from '../config/module.config';
import { RECEIPT_DETAIL_CONFIG } from '../config/detail.config';
import { receiptCrudApi } from '../utils/receiptApi';
import ReceiptDetail, { ReceiptStatusHistoryModal } from '../components/ReceiptDetail';

export default function ReceiptDetailPage() {
  const { receiptId } = useParams();
  const searchParams = useSearchParams();
  const company = searchParams.get('company') || '';
  const statusHistoryModal = useModal();

  const detailConfig = useMemo(
    () => ({
      ...RECEIPT_DETAIL_CONFIG,
      fallbackUrl: `/accounting/receipt-management${company ? `?company=${company}` : ''}`,
    }),
    [company]
  );

  const actions = useMemo(
    () => [
      {
        key: 'submit',
        visibleWhen: (record) => record?.status === 'DRAFT',
        confirm: {
          title: 'Submit Receipt',
          message:
            'Submit this receipt for approval? This submits the collection for maker-checker review.',
          confirmLabel: 'Submit',
          variant: 'primary',
          irreversible: false,
        },
      },
      {
        key: 'approve',
        variant: 'info',
        icon: 'solar:check-read-broken',
        visibleWhen: (record) =>
          record?.status === 'SUBMITTED' &&
          !(record?.signatory_details && record.signatory_details['1']) &&
          !record?.is_submitter,
        confirm: {
          title: 'Approve Receipt',
          message:
            'Approve this receipt? As a maker-checker approver, you confirm the collected funds have been verified.',
          confirmLabel: 'Approve',
          variant: 'info',
          irreversible: false,
        },
      },
      {
        key: 'reject',
        visibleWhen: (record) =>
          (record?.status === 'SUBMITTED' &&
            !(record?.signatory_details && record.signatory_details['1'])) ||
          record?.status === 'APPROVED',
        requiresReason: true,
        reasonRequired: true,
        reasonField: 'rejection_reason',
        reasonLabel: 'Rejection Reason',
        reasonPlaceholder: 'Explain why this receipt is being rejected…',
        confirm: {
          title: 'Reject Receipt',
          message: 'Reject this receipt and return it to the preparer?',
          confirmLabel: 'Reject Receipt',
          variant: 'danger',
        },
      },
      {
        key: 'post',
        visibleWhen: (record) => record?.status === 'APPROVED',
        confirm: {
          title: 'Post Receipt',
          message:
            'Post this receipt to the general ledger and settle the linked accounts? This action posts financial journals and cannot be directly undone without reversal.',
          confirmLabel: 'Post',
          variant: 'success',
          irreversible: true,
        },
      },
      {
        key: 'cancel',
        visibleWhen: (record) => ['DRAFT', 'SUBMITTED', 'APPROVED'].includes(record?.status),
        requiresReason: true,
        reasonRequired: false,
        reasonField: 'reason',
        reasonLabel: 'Cancellation Reason',
        reasonPlaceholder: 'Optional reason for cancelling this receipt…',
        confirm: {
          title: 'Cancel Receipt',
          message: 'Cancel this receipt? Any unposted allocations will be cleared.',
          confirmLabel: 'Cancel Receipt',
          variant: 'danger',
        },
      },
      {
        key: 'reverse',
        visibleWhen: (record) => record?.status === 'POSTED',
        requiresReason: true,
        reasonRequired: false,
        reasonField: 'reason',
        reasonLabel: 'Reversal Reason',
        reasonPlaceholder: 'Explain why this receipt is being reversed…',
        promptFields: [
          {
            name: 'reversal_date',
            label: 'Reversal Date',
            type: 'date',
            required: true,
            defaultValue: todayDhaka(),
            col: 12,
          },
        ],
        confirm: {
          title: 'Reverse Receipt',
          message: 'Posts a mirror entry and unwinds the AR collection.',
          confirmLabel: 'Reverse Receipt',
          variant: 'danger',
        },
      },
      { key: 'history' },
    ],
    []
  );

  return (
    <CrudDetailsPage
      config={RECEIPT_MANAGEMENT_CONFIG}
      detailConfig={detailConfig}
      api={receiptCrudApi}
      recordId={receiptId}
      actions={actions}
      headerExtra={() => (
        <AppButton
          variant="soft-secondary"
          size="sm"
          icon="solar:history-broken"
          onClick={statusHistoryModal.show}
        >
          Status History
        </AppButton>
      )}
      afterSections={({ record }) => <ReceiptDetail receipt={record} />}
      extraModals={({ record }) => (
        <ReceiptStatusHistoryModal
          show={statusHistoryModal.open}
          onHide={statusHistoryModal.hide}
          receipt={record}
        />
      )}
    />
  );
}
