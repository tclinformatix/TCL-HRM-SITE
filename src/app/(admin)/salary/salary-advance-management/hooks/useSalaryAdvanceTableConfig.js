import React, { useMemo } from 'react';
import { ProgressBar } from 'react-bootstrap';
import {
  StatusBadge,
  defineColumn,
  formatCurrency,
  makeCurrencyColumn,
  makeDateColumn,
  makeEmployeeColumn,
  makeTextMetaColumn,
} from '@/core';
import { isSinglePeriod, recoveryPlanLabel } from '@/components/payroll/advance/recoveryPlan';
import { SALARY_ADVANCE_MANAGEMENT_CONFIG } from '../config/module.config';

export const useSalaryAdvanceTableConfig = ({
  basePath = SALARY_ADVANCE_MANAGEMENT_CONFIG.basePath,
  getRowUrl,
} = {}) => {
  const columns = useMemo(
    () => [
      makeEmployeeColumn({
        key: 'employee_name',
        basePath,
        getHref: typeof getRowUrl === 'function' ? getRowUrl : undefined,
        underlineOnHover: true,
        showMeta: false,
      }),
      makeCurrencyColumn({
        key: 'advance_amount',
        label: 'Advance Amount',
        tone: 'primary',
        weight: 'bold',
      }),
      makeDateColumn({
        key: 'advance_date',
        label: 'Advance Date',
      }),
      makeTextMetaColumn({
        key: 'recovery_period_name',
        label: 'Recovery Period',
        getPrimary: (row) =>
          row?.recovery_period_name || row?.recovery_start_period_name || '—',
        getSecondary: (row) =>
          isSinglePeriod(row)
            ? 'Repaid in full from this salary'
            : row?.installment_amount
              ? `${formatCurrency(row.installment_amount)} per installment`
              : undefined,
      }),
      defineColumn({
        key: 'recovery_installments',
        label: 'Recovery',
        align: 'center',
        render: (val, row) => recoveryPlanLabel(row) || val || '1',
      }),
      defineColumn({
        key: 'recovery_status',
        label: 'Recovery Status',
        width: 200,
        render: (_, row) => {
          const total = parseFloat(row?.advance_amount) || 0;
          const recovered = parseFloat(row?.total_recovered) || 0;
          const remaining = parseFloat(row?.remaining_balance) || 0;
          const progress = total > 0 ? (recovered / total) * 100 : 0;
          return (
            <div style={{ minWidth: 150 }}>
              <div className="fs-12 text-muted">
                Recovered:{' '}
                <span className="fw-medium text-body-emphasis">{formatCurrency(recovered)}</span>
              </div>
              <div className="fs-12 text-muted">
                Remaining:{' '}
                <span className="text-warning fw-medium">{formatCurrency(remaining)}</span>
              </div>
              <div className="mt-1">
                <ProgressBar
                  now={progress}
                  variant={progress >= 100 ? 'success' : 'primary'}
                  style={{ height: '6px' }}
                />
              </div>
            </div>
          );
        },
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        render: (val, row) => (
          <div className="d-flex flex-column align-items-start gap-1">
            <StatusBadge value={row?.status_display || val} />
            {row?.conversion?.available && (
              <span
                className="badge bg-info-subtle text-info border border-info-subtle fw-normal fs-11"
                title="Its period's payroll is approved: open it to pay it as part of the salary."
              >
                Convert to salary
              </span>
            )}
          </div>
        ),
      }),
    ],
    [basePath, getRowUrl]
  );

  const actions = SALARY_ADVANCE_MANAGEMENT_CONFIG.listActions;

  return {
    columns,
    actions,
  };
};

export default useSalaryAdvanceTableConfig;
