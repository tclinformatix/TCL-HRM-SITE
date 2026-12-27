'use client';

import React from 'react';
import SettlementDetails from '../../../loan-repayments/components/SettlementDetails';
import { MY_LOAN_SETTLEMENT_CONFIG } from '../../../loan-repayments/config/module.config';
import { myLoanSettlementApi } from '../../../loan-repayments/utils/loanRepaymentApi';

export default function MyLoanSettlementPage() {
  return (
    <SettlementDetails
      config={MY_LOAN_SETTLEMENT_CONFIG}
      api={myLoanSettlementApi}
      listUrl="/loan/my-loans?tab=settlements"
      guideId="my-loans/settlement"
    />
  );
}
