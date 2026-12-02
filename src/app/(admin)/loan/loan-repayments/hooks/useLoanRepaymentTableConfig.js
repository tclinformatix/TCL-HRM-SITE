import { useMemo } from 'react';
import {
  defineColumn,
  makeBadgeColumn,
  makeCurrencyColumn,
  makeDateColumn,
  makeEmployeeColumn,
} from '@/core';

/**
 * Pure column builder for Loan Repayments listing table.
 */
export function buildLoanRepaymentColumns({ payPeriodMap = new Map() } = {}) {
  return [
    makeEmployeeColumn({
      key: 'employee_full_name',
      label: 'Employee & Loan',
      showAvatar: true,
      showId: false,
      getEmployee: (row, value) => ({
        employee_full_name: value || row?.employee_id,
        employee_id: row?.employee_id,
      }),
      subText: (row) =>
        [row?.employee_id, row?.loan_type_name].filter(Boolean).join(' · '),
    }),
    defineColumn({
      key: 'pay_period',
      label: 'Pay Period',
      render: (value, row) => (
        <span className="fw-medium text-body-emphasis fs-13">
          {row?.pay_period_name || (value != null ? payPeriodMap.get(String(value)) || '—' : '—')}
        </span>
      ),
    }),
    makeDateColumn({
      key: 'repayment_date',
      label: 'Repayment Date',
      tone: 'emphasis',
    }),
    makeCurrencyColumn({
      key: 'amount_paid',
      label: 'Amount Paid',
      tone: 'success',
    }),
    makeCurrencyColumn({
      key: 'principal_amount',
      label: 'Total Loan',
      weight: 'medium',
    }),
    makeBadgeColumn({
      key: 'status',
      label: 'Status',
      variant: 'success',
      icon: 'solar:check-circle-broken',
      getValue: () => 'Fully Paid',
    }),
  ];
}

export function useLoanRepaymentTableConfig({ payPeriodMap, can = {}, onView } = {}) {
  const columns = useMemo(
    () => buildLoanRepaymentColumns({ payPeriodMap }),
    [payPeriodMap]
  );

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View Details',
        icon: 'solar:eye-broken',
        variant: 'soft-primary',
        visible: Boolean(can?.view),
        onClick: (row) => onView?.(row),
      },
    ],
    [can?.view, onView]
  );

  return { columns, actions };
}

export default useLoanRepaymentTableConfig;
