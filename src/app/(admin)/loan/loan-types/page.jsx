'use client';

import React from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { LOAN_TYPES_CONFIG } from './config/module.config';
import { loanTypeApi } from './utils/loanTypeApi';
import { useLoanTypeTableConfig } from './hooks/useLoanTypeTableConfig';
import CreateLoanTypeModal from './modals/CreateLoanTypeModal';

/**
 * Loan Types List Page (Archetype A)
 * Powered by @/core CrudListPage, useCrudList, and RHF/Zod CreateLoanTypeModal.
 */
export default function LoanTypesPage() {
  const crud = useCrudList(LOAN_TYPES_CONFIG, loanTypeApi, {
    defaultPageSize: LOAN_TYPES_CONFIG.defaultPageSize,
  });

  const { columns } = useLoanTypeTableConfig({
    basePath: LOAN_TYPES_CONFIG.basePath,
  });

  return (
    <CrudListPage
      crud={crud}
      columns={columns}
      tableTitle="Loan Types"
      titleIcon="solar:settings-minimalistic-broken"
      CreateModal={CreateLoanTypeModal}
      canExport={false}
    />
  );
}
