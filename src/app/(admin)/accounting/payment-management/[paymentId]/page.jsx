'use client';

import React, { useMemo } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { CrudDetailsPage, todayDhaka } from '@/core';
import { PAYMENT_MANAGEMENT_CONFIG } from '../config/module.config';
import { PAYMENT_DETAIL_CONFIG } from '../config/detail.config';
import { paymentCrudApi } from '../utils/paymentApi';
import PaymentDetail from '../components/PaymentDetail';

export default function PaymentDetailPage() {
  const { paymentId } = useParams();
  const searchParams = useSearchParams();
  const company = searchParams.get('company') || '';

  const detailConfig = useMemo(
    () => ({
      ...PAYMENT_DETAIL_CONFIG,
      fallbackUrl: `/accounting/payment-management${company ? `?company=${company}` : ''}`,
    }),
    [company]
  );

  const actions = useMemo(
    () => [
      {
        key: 'submit',
        visibleWhen: (record) => record?.status === 'DRAFT',
        confirm: {
          title: 'Submit Payment',
          message: 'Submit this payment for approval? This starts the signatory approval chain.',
          confirmLabel: 'Submit',
          variant: 'primary',
          irreversible: false,
        },
      },
      {
        key: 'release',
        visibleWhen: (record) => record?.status === 'APPROVED',
        confirm: {
          title: 'Release Payment',
          message: 'Release this payment? For cheque payments this issues the linked cheque.',
          confirmLabel: 'Release',
          variant: 'info',
          irreversible: false,
        },
      },
      {
        key: 'post',
        visibleWhen: (record) => record?.status === 'RELEASED',
        confirm: {
          title: 'Post Payment',
          message:
            'Post this payment to the general ledger and settle the linked payables? This cannot be undone.',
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
        reasonPlaceholder: 'Optional reason for cancelling this payment…',
        confirm: {
          title: 'Cancel Payment',
          message: 'Cancel this payment? Any reserved payable allocations will be released.',
          confirmLabel: 'Cancel Payment',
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
        reasonPlaceholder: 'Explain why this payment is being reversed…',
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
          title: 'Reverse Payment',
          message: 'Posts a mirror entry and unwinds the AP settlement.',
          confirmLabel: 'Reverse Payment',
          variant: 'danger',
        },
      },
      { key: 'history' },
    ],
    []
  );

  return (
    <CrudDetailsPage
      config={PAYMENT_MANAGEMENT_CONFIG}
      detailConfig={detailConfig}
      api={paymentCrudApi}
      recordId={paymentId}
      actions={actions}
      afterSections={({ record, can, reload }) => (
        <PaymentDetail payment={record} can={can} onReload={reload} />
      )}
    />
  );
}
