'use client';

import { useMemo } from 'react';
import { Badge, ProgressBar } from 'react-bootstrap';
import {
  IconifyIcon,
  StatusBadge,
  defineColumn,
  formatCurrency,
  makeCurrencyColumn,
  makeDateColumn,
  makeEntityLinkColumn,
} from '@/core';
import { isSinglePeriod } from '@/components/payroll/advance/recoveryPlan';

export const resolveAdvanceUrlHelper = (advance, { companyId, getRowUrl } = {}) => {
  if (typeof getRowUrl === 'function') {
    return getRowUrl(advance?.id, advance);
  }
  const query = companyId ? `?company_id=${companyId}` : '';
  return `/salary/salary-advance-management/${advance?.id}${query}`;
};

export const buildEmployeeAdvanceHistoryColumns = ({
  companyId,
  getRowUrl,
  resolveAdvanceUrl = (advance) => resolveAdvanceUrlHelper(advance, { companyId, getRowUrl }),
} = {}) => [
  makeEntityLinkColumn({
    key: 'advance',
    label: 'Advance',
    underlineOnHover: true,
    getHref: resolveAdvanceUrl,
    getLabel: (advance) => `Salary Advance #${advance.id}`,
    getSubText: (advance) =>
      isSinglePeriod(advance)
        ? 'Single period'
        : advance?.recovery_installments && advance?.installment_amount
          ? `${advance.recovery_installments} × ${formatCurrency(advance.installment_amount)}`
          : undefined,
  }),
  makeDateColumn({
    key: 'advance_date',
    label: 'Advance Date',
  }),
  makeCurrencyColumn({
    key: 'advance_amount',
    label: 'Amount',
    weight: 'semibold',
  }),
  makeCurrencyColumn({
    key: 'recovered_amount',
    label: 'Recovered',
    tone: 'success',
    weight: 'normal',
  }),
  defineColumn({
    key: 'remaining_balance',
    label: 'Outstanding',
    align: 'end',
    render: (_, advance) => {
      const outstanding = parseFloat(advance?.remaining_balance) || 0;
      return (
        <span
          className={`font-monospace ${
            outstanding > 0 ? 'text-danger fw-semibold' : 'text-muted'
          }`}
        >
          {formatCurrency(outstanding)}
        </span>
      );
    },
  }),
  defineColumn({
    key: 'progress',
    label: 'Progress',
    width: 150,
    render: (_, advance) => {
      const progress = Number(advance?.recovered_percentage) || 0;
      return (
        <div>
          <ProgressBar
            now={progress}
            style={{ height: '6px' }}
            variant={advance?.is_settled ? 'success' : 'info'}
          />
          <small className="text-muted">{progress.toFixed(0)}% recovered</small>
        </div>
      );
    },
  }),
  defineColumn({
    key: 'status',
    label: 'Status',
    width: 130,
    render: (_, advance) => {
      if (advance?.is_settled) {
        return (
          <Badge bg="success-subtle" className="text-success fw-semibold">
            <IconifyIcon icon="solar:check-circle-bold" className="me-1" />
            Cleared
          </Badge>
        );
      }
      return (
        <StatusBadge
          value={advance?.status}
          status_display={advance?.status_display}
        />
      );
    },
  }),
];

/**
 * useEmployeeAdvanceHistoryTableConfig
 *
 * Dedicated table configuration hook for Employee Advance History table.
 * Standardizes columns, formatting, badges, and native TableLink row linking.
 *
 * @param {object} [options={}]
 * @param {string|number} [options.companyId]
 * @param {Function} [options.getRowUrl]
 */
export const useEmployeeAdvanceHistoryTableConfig = ({
  companyId,
  getRowUrl,
} = {}) => {
  const resolveAdvanceUrl = (advance) =>
    resolveAdvanceUrlHelper(advance, { companyId, getRowUrl });

  const columns = useMemo(
    () => buildEmployeeAdvanceHistoryColumns({ companyId, getRowUrl, resolveAdvanceUrl }),
    [companyId, getRowUrl]
  );

  return {
    columns,
    resolveAdvanceUrl,
  };
};

export default useEmployeeAdvanceHistoryTableConfig;
