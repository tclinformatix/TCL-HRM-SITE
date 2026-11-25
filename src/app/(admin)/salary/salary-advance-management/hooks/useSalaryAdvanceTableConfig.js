import React, { useMemo } from 'react';
import { ProgressBar } from 'react-bootstrap';
import StatusBadge from '@/components/ui/StatusBadge';
import TableLink from '@/components/table/TableLink';
import formatDate from '@/utils/formatDate';
import { formatCurrency } from '@/utils/numberFormatter';
import { isSinglePeriod, recoveryPlanLabel } from '@/components/payroll/advance/recoveryPlan';
import { SALARY_ADVANCE_MANAGEMENT_CONFIG } from '../config/module.config';

export const useSalaryAdvanceTableConfig = ({
  basePath = SALARY_ADVANCE_MANAGEMENT_CONFIG.basePath,
  getRowUrl,
} = {}) => {
  const columns = useMemo(
    () => [
      {
        key: 'employee_name',
        label: 'Employee',
        underlineOnHover: true,
        render: (_, row) => {
          const empName = row?.employee_details?.employee_full_name || row?.employee_name || '—';
          const empId = row?.employee_details?.employee_id || row?.employee_id || '';
          const href = typeof getRowUrl === 'function' ? getRowUrl(row) : `${basePath}/${row?.id}`;
          return (
            <TableLink
              href={href}
              subText={empId ? `ID: ${empId}` : undefined}
            >
              {empName}
            </TableLink>
          );
        },
      },
      {
        key: 'advance_amount',
        label: 'Advance Amount',
        align: 'end',
        render: (val) => (
          <span className="fw-bold text-primary font-monospace">
            {formatCurrency(val)}
          </span>
        ),
      },
      {
        key: 'advance_date',
        label: 'Advance Date',
        render: (val) => formatDate(val, '—'),
      },
      {
        key: 'recovery_period_name',
        label: 'Recovery Period',
        render: (_, row) => {
          const periodName = row?.recovery_period_name || row?.recovery_start_period_name || '—';
          return (
            <div>
              <div className="fw-medium text-dark">{periodName}</div>
              <small className="text-muted">
                {isSinglePeriod(row)
                  ? 'Repaid in full from this salary'
                  : row?.installment_amount
                    ? `${formatCurrency(row.installment_amount)} per installment`
                    : null}
              </small>
            </div>
          );
        },
      },
      {
        key: 'recovery_installments',
        label: 'Recovery',
        align: 'center',
        render: (val, row) => recoveryPlanLabel(row) || val || '1',
      },
      {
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
                Recovered: <span className="fw-medium text-dark">{formatCurrency(recovered)}</span>
              </div>
              <div className="fs-12 text-muted">
                Remaining: <span className="text-warning fw-medium">{formatCurrency(remaining)}</span>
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
      },
      {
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
      },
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
