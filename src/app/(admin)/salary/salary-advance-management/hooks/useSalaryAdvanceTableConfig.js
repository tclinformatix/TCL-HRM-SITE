import React, { useMemo } from 'react';
import { ProgressBar } from 'react-bootstrap';
import StatusBadge from '@/components/ui/StatusBadge';
import TableLink from '@/components/table/TableLink';
import formatDate from '@/utils/formatDate';
import { formatCurrency } from '@/utils/numberFormatter';
import { SALARY_ADVANCE_MANAGEMENT_CONFIG } from '../config/module.config';

export const useSalaryAdvanceTableConfig = ({
  onView,
  onDelete,
  onHistory,
  can = {},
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
              {row?.installment_amount && (
                <small className="text-muted">
                  {formatCurrency(row.installment_amount)} / installment
                </small>
              )}
            </div>
          );
        },
      },
      {
        key: 'recovery_installments',
        label: 'Installments',
        align: 'center',
        render: (val) => val || '1',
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
          <StatusBadge value={row?.status_display || val} />
        ),
      },
    ],
    []
  );

  const actions = useMemo(
    () => [
      {
        key: 'view',
        onClick: onView,
        disabled: can?.view === false,
      },
      {
        key: 'delete',
        onClick: onDelete,
        visibleWhen: (row) => can?.delete !== false && Boolean(row?.can_delete),
      },
      {
        key: 'history',
        onClick: onHistory,
      },
    ],
    [onView, onDelete, onHistory, can]
  );

  return {
    columns,
    actions,
  };
};

export default useSalaryAdvanceTableConfig;
