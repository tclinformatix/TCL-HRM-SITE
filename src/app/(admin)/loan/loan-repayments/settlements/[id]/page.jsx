'use client';

import React from 'react';
import { useSearchParams } from 'next/navigation';
import SettlementDetails from '../../components/SettlementDetails';
import { LOAN_SETTLEMENT_CONFIG } from '../../config/module.config';
import { loanSettlementApi } from '../../utils/loanRepaymentApi';

export default function LoanSettlementPage() {
  const company = useSearchParams()?.get('company');
  const query = new URLSearchParams({ tab: 'settlements', ...(company ? { company } : {}) });
  return (
    <SettlementDetails
      config={LOAN_SETTLEMENT_CONFIG}
      api={loanSettlementApi}
      listUrl={`/loan/loan-repayments?${query}`}
      guideId="loan-repayments/settlement"
    />
  );
}
