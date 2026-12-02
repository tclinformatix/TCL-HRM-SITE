import { useMemo } from 'react';
import { ProgressBar } from 'react-bootstrap';
import {
  defineColumn,
  formatCurrency,
  makeCurrencyColumn,
  makeDateColumn,
  makeEmployeeColumn,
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
      defineColumn({
        key: 'repayment_status',
        label: 'Repayment Progress',
        width: 200,
        render: (val, row) => {
          const paid = parseFloat(row.total_paid);
          const amount = parseFloat(row.loan_amount);
          const progress = !isNaN(paid) && !isNaN(amount) && amount > 0 ? (paid / amount) * 100 : 0;
          return (
            <div style={{ minWidth: 150 }}>
              <div className="fs-12">Paid: {formatCurrency(row.total_paid)}</div>
              <div className="text-warning fs-12">
                Remaining: {formatCurrency(row.remaining_balance)}
              </div>
              <div className="mt-1">
                <ProgressBar
                  now={progress}
                  style={{ height: '6px' }}
                  variant={progress === 100 ? 'success' : 'primary'}
                />
              </div>
            </div>
          );
        },
      }),
      makeStatusColumn(),
    ],
    [basePath]
  );

  return { columns };
};

export default useLoanTableConfig;
