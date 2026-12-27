'use client';

import React from 'react';
import { Alert } from 'react-bootstrap';
import { IconifyIcon, formatCurrency } from '@/core';
import { amountOf } from '../utils/settlementFormat';

const nextStep = (record, own) => {
  const left = amountOf(record.quote?.receivable);
  switch (record.status) {
    case 'DRAFT':
      return ['secondary', 'This is a draft. Submit it for approval when it is ready.'];
    case 'PENDING':
      return [
        'warning',
        'Waiting for approval. Nothing has changed on the loan, and payroll keeps deducting the installment.',
      ];
    case 'APPROVED':
      return [
        'info',
        own
          ? `Approved. Pay ${formatCurrency(left)} to the company and attach your proof below. Finance confirms it once the money arrives.`
          : `Approved and waiting for ${formatCurrency(left)}. Record the payment when the money arrives.`,
      ];
    case 'PARTIALLY_RECEIVED':
      return [
        'info',
        `${formatCurrency(record.amount_received)} received, ${formatCurrency(left)} still expected.`,
      ];
    case 'REJECTED':
      return ['danger', 'This settlement was rejected. The loan carries on as before.'];
    case 'CANCELLED':
      return ['secondary', 'This settlement was cancelled. The loan carries on as before.'];
    default:
      return null;
  }
};

/** What has to happen next, in one line. */
export default function SettlementNextStep({ record, own = false }) {
  const step = record && nextStep(record, own);
  if (!step) return null;
  const [variant, message] = step;
  return (
    <Alert variant={variant} className="d-flex align-items-start gap-2 mb-3 fs-13">
      <IconifyIcon icon="solar:info-circle-broken" className="fs-18 flex-shrink-0" />
      <span>{message}</span>
    </Alert>
  );
}
