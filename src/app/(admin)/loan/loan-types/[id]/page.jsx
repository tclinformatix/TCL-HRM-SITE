'use client';

import React from 'react';
import { CrudDetailsPage } from '@/core';
import { LOAN_TYPES_CONFIG } from '../config/module.config';
import { LOAN_TYPES_DETAIL_CONFIG } from '../config/detail.config';
import { loanTypeApi } from '../utils/loanTypeApi';
import EditLoanTypeModal from '../modals/EditLoanTypeModal';

/**
 * Loan Type Details Page (Archetype A)
 * Powered by @/core CrudDetailsPage and declarative LOAN_TYPES_DETAIL_CONFIG.
 */
export default function LoanTypeDetailsPage() {
  return (
    <CrudDetailsPage
      config={LOAN_TYPES_CONFIG}
      detailConfig={LOAN_TYPES_DETAIL_CONFIG}
      api={loanTypeApi}
      EditModal={EditLoanTypeModal}
    />
  );
}
