'use client';

import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import VoucherLink from '@/components/accounting/VoucherLink';
import {
  defineColumn,
  formatCurrency,
  makeBadgeColumn,
  makeCurrencyColumn,
} from '@/core';

export const STATUS_META = {
  past: { label: 'Recovered', variant: 'success', icon: 'solar:check-circle-bold' },
  current: { label: 'Current', variant: 'info', icon: 'solar:play-circle-bold' },
  future: { label: 'To Be Recovered', variant: 'warning', icon: 'solar:clock-circle-bold' },
};

export const buildRecoveryScheduleColumns = ({ companyId = null } = {}) => [
  defineColumn({
    key: 'pay_period_name',
    label: 'Pay Period',
    render: (_, row) => (
      <div className="d-flex align-items-center">
        <span className="fw-medium">{row?.pay_period_name || '—'}</span>
        {row?.is_estimated && (
          <Badge bg="secondary-subtle" className="text-muted border ms-2 fw-normal fs-11">
            projected
          </Badge>
        )}
      </div>
    ),
  }),
  makeCurrencyColumn({
    key: 'due',
    label: 'Amount Due',
    getValue: (_, val) => parseFloat(val) || 0,
    render: (val) => {
      const due = parseFloat(val) || 0;
      return (
        <span className={`font-monospace ${due > 0 ? 'fw-semibold' : 'text-muted'}`}>
          {formatCurrency(due)}
        </span>
      );
    },
  }),
  makeCurrencyColumn({
    key: 'collected',
    label: 'Amount Recovered',
    getValue: (_, val) => parseFloat(val) || 0,
    render: (val) => {
      const collected = parseFloat(val) || 0;
      return (
        <span
          className={`font-monospace ${
            collected > 0 ? 'fw-semibold text-success' : 'text-muted'
          }`}
        >
          {formatCurrency(collected)}
        </span>
      );
    },
  }),
  makeBadgeColumn({
    key: 'status',
    label: 'Status',
    align: 'start',
    width: 170,
    getValue: (_, val) => (val && STATUS_META[val] ? val : 'future'),
    labelMap: Object.fromEntries(
      Object.entries(STATUS_META).map(([k, meta]) => [k, meta.label])
    ),
    variant: (val) => (STATUS_META[val] || STATUS_META.future).variant,
    icon: (val) => (STATUS_META[val] || STATUS_META.future).icon,
  }),
  defineColumn({
    key: 'voucher',
    label: 'Recognised In',
    width: 190,
    render: (_, row) => {
      const collected = parseFloat(row?.collected) || 0;
      if (collected > 0) {
        return (
          <VoucherLink
            voucher={row?.voucher}
            companyId={companyId}
            showStatus={false}
            emptyLabel="not posted yet"
          />
        );
      }
      return <span className="text-muted">—</span>;
    },
  }),
];

export const buildRecoveryScheduleFooterCells = (totals = { due: 0, collected: 0 }) => [
  {
    content: 'Total',
    colSpan: 2,
    className: 'fw-bold',
  },
  {
    content: formatCurrency(totals?.due || 0),
    align: 'end',
    className: 'font-monospace fw-bold',
  },
  {
    content: formatCurrency(totals?.collected || 0),
    align: 'end',
    className: 'font-monospace text-success fw-bold',
  },
  {
    content: '',
    colSpan: 2,
  },
];

/**
 * useRecoveryScheduleTableConfig
 *
 * Dedicated table configuration hook for Salary Advance Recovery Schedule breakdown.
 *
 * @param {object} [options={}]
 * @param {string|number} [options.companyId]
 * @param {object} [options.totals]
 */
export const useRecoveryScheduleTableConfig = ({
  companyId = null,
  totals = { due: 0, collected: 0 },
} = {}) => {
  const columns = useMemo(
    () => buildRecoveryScheduleColumns({ companyId }),
    [companyId]
  );

  const footerCells = useMemo(
    () => buildRecoveryScheduleFooterCells(totals),
    [totals?.due, totals?.collected]
  );

  return {
    columns,
    footerCells,
  };
};

export default useRecoveryScheduleTableConfig;
