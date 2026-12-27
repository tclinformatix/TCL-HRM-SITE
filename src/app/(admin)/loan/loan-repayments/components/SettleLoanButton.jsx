'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { AppButton, guideAnchor, useModal } from '@/core';
import SettlementFormModal from '../modals/SettlementFormModal';
import { canSettleLoan, mySettlementHref, settlementHref } from '../utils/settlementFormat';

/**
 * Starts a settlement for one loan and opens it once saved. Renders nothing for a loan that
 * has not been paid out or is already repaid.
 *
 * @param {{id, label, status, remaining_balance}} props.loan
 * @param {object} props.api - `loanSettlementApi` or `myLoanSettlementApi`
 */
export default function SettleLoanButton({ loan, api, companyId = '', guideId }) {
  const router = useRouter();
  const modal = useModal();
  if (!canSettleLoan(loan)) return null;

  const hrefFor = api.own ? mySettlementHref : settlementHref;
  return (
    <>
      <AppButton
        variant="primary"
        size="sm"
        icon="solar:card-recive-broken"
        onClick={modal.show}
        {...(guideId ? guideAnchor(guideId) : {})}
      >
        Settle Loan
      </AppButton>
      <SettlementFormModal
        show={modal.open}
        onHide={modal.hide}
        api={api}
        companyId={companyId}
        loan={loan}
        onSaved={(saved) => router.push(hrefFor(saved.id, saved.company_id || companyId))}
      />
    </>
  );
}
