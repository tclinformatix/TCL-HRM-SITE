import { useMemo } from 'react';
import { ProgressBar } from 'react-bootstrap';
import { StatusBadge, TableLink, formatCurrency, formatDateText } from '@/core';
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
      {
        key: 'employee_name',
        label: 'Employee',
        underlineOnHover: true,
        render: (val, row) => {
          const empName = row.employee_details?.employee_full_name || row.employee_name;
          const empId = row.employee_details?.employee_id || row.employee;
          return (
            <TableLink
              href={`${basePath}/${row.id}`}
              subText={empId ? `ID: ${empId}` : undefined}
            >
              {empName}
            </TableLink>
          );
        },
      },
      {
        key: 'loan_type_name',
        label: 'Loan Type',
        render: (val, row) => (
          <div>
            <div className="fw-medium text-body-emphasis">{row.loan_type_name}</div>
            <small className="text-muted">
              Interest: {row.interest_rate !== undefined ? `${row.interest_rate}%` : '0%'}
            </small>
          </div>
        ),
      },
      {
        key: 'loan_amount',
        label: 'Loan Amount',
        align: 'end',
        render: (val) => (
          <span className="fw-bold text-primary font-monospace">
            {formatCurrency(val)}
          </span>
        ),
      },
      {
        key: 'loan_date',
        label: 'Loan Date',
        render: (val) => formatDateText(val),
      },
      {
        key: 'repayment_info',
        label: 'Repayment Info',
        render: (val, row) => (
          <div>
            <div className="fw-medium text-body-emphasis">
              {row.total_installments} Installments
            </div>
            <small className="text-muted">
              {formatCurrency(row.installment_amount)} / month
            </small>
          </div>
        ),
      },
      {
        key: 'repayment_status',
        label: 'Repayment Progress',
        width: 200,
        render: (val, row) => {
          const paid = parseFloat(row.total_paid);
          const amount = parseFloat(row.loan_amount);
          const progress = (!isNaN(paid) && !isNaN(amount) && amount > 0) ? (paid / amount) * 100 : 0;
          return (
            <div style={{ minWidth: 150 }}>
              <div className="fs-12">Paid: {formatCurrency(row.total_paid)}</div>
              <div className="text-warning fs-12">Remaining: {formatCurrency(row.remaining_balance)}</div>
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
      },
      {
        key: 'status',
        label: 'Status',
        render: (val) => <StatusBadge value={val} />,
      },
    ],
    [basePath]
  );

  return { columns };
};

export default useLoanTableConfig;
