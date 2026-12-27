'use client';

import React from 'react';
import { CrudWorkspaceHub } from '@/core';
import { LOAN_REPAYMENTS_CONFIG } from './config/module.config';
import { COMPANY_SCOPED_PARAMS, LOAN_REPAYMENT_TABS, TAB_SCOPED_PARAMS } from './config/tabs.config';
import { loanRepaymentApi } from './utils/loanRepaymentApi';

const COMPANY_SCOPE = {
  utilsApi: loanRepaymentApi.getUtils,
  autoSelectFirst: true,
  clearParamsOnChange: COMPANY_SCOPED_PARAMS,
};

/** Loan Repayments: what was collected, what is being settled early, and what is still owed. */
export default function LoanRepaymentsPage() {
  return (
    <CrudWorkspaceHub
      config={LOAN_REPAYMENTS_CONFIG}
      tabs={LOAN_REPAYMENT_TABS}
      tabKey="tab"
      defaultTab="repayments"
      preserveParams={[
        'company',
        'company_id',
        'location_id',
        'department_id',
        'employee_id',
        'loan_type_id',
      ]}
      clearOnTabChange={TAB_SCOPED_PARAMS}
      companyScope={COMPANY_SCOPE}
      cardWrapper={false}
      bodyClassName="pt-3"
    />
  );
}
