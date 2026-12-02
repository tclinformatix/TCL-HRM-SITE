import { useMemo } from 'react';
import {
  formatCurrency,
  makeCurrencyColumn,
  makeDateColumn,
  makeEmployeeColumn,
  makeProgressColumn,
  makeStatusColumn,
  makeTextMetaColumn,
} from '@/core';
import { LOAN_MANAGEMENT_CONFIG } from '../config/module.config';

/**
 * useLoanTableConfig
 *
 * Dedicated table configuration hook for Loan Management.
 * Follows Rule 9: returns only { columns }.
 */
export const useLoanTableConfig = ({ basePath = LOAN_MANAGEMENT_CONFIG.basePath } = {}) => {
  const columns = useMemo(
    () => [
      makeEmployeeColumn({
        key: 'employee_name',
        basePath,
        underlineOnHover: true,
        showMeta: false,
      }),
      makeTextMetaColumn({
        key: 'loan_type_name',
        label: 'Loan Type',
        getSecondary: (row) =>
          `Interest: ${row.interest_rate !== undefined ? `${row.interest_rate}%` : '0%'}`,
      }),
      makeCurrencyColumn({
        key: 'loan_amount',
        label: 'Loan Amount',
        tone: 'primary',
        weight: 'bold',
      }),
      makeDateColumn({
        key: 'loan_date',
        label: 'Loan Date',
      }),
      makeTextMetaColumn({
        key: 'repayment_info',
        label: 'Repayment Info',
        getPrimary: (row) => `${row.total_installments} Installments`,
        getSecondary: (row) => `${formatCurrency(row.installment_amount)} / month`,
      }),
      makeProgressColumn({
        key: 'repayment_status',
        label: 'Repayment Progress',
        completedLabel: 'Paid',
        remainingLabel: 'Remaining',
        getCompleted: (row) => row.total_paid,
        getTotal: (row) => row.loan_amount,
        getRemaining: (row) => row.remaining_balance,
      }),
      makeStatusColumn(),
    ],
    [basePath]
  );

  return { columns };
};

export default useLoanTableConfig;
