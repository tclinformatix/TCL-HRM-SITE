'use client';

import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import VoucherLink from '@/components/accounting/VoucherLink';
import { formatCurrency } from '@/utils/numberFormatter';

export const LOAN_STATUS_META = {
  past: { label: 'Paid', variant: 'success', icon: 'solar:check-circle-bold' },
  current: { label: 'Current', variant: 'info', icon: 'solar:play-circle-bold' },
  future: { label: 'To Be Paid', variant: 'warning', icon: 'solar:clock-circle-bold' },
  skipped: { label: 'Skipped', variant: 'secondary', icon: 'solar:forbidden-circle-bold' },
};

export const buildRepaymentScheduleColumns = ({ companyId = null } = {}) => [
  {
    key: 'pay_period_name',
    label: 'Pay Period',
    render: (_, row) => (
      <div className="d-flex align-items-center">
        <span className="fw-medium">{row?.pay_period_name || '—'}</span>
        {row?.is_estimated && (
          <Badge bg="light" className="text-muted border ms-2 fw-normal fs-11">
            projected
          </Badge>
        )}
      </div>
    ),
  },
  {
    key: 'due',
    label: 'Amount Due',
    align: 'end',
    render: (val) => {
      const due = parseFloat(val) || 0;
      return (
        <span className={`font-monospace ${due > 0 ? 'fw-semibold' : 'text-muted'}`}>
          {formatCurrency(due)}
        </span>
      );
    },
  },
  {
    key: 'collected',
    label: 'Amount Repaid',
    align: 'end',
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
  },
  {
    key: 'status',
    label: 'Status',
    width: 170,
    render: (val) => {
      const meta = LOAN_STATUS_META[val] || LOAN_STATUS_META.future;
      return (
        <Badge
          bg={`${meta.variant}-subtle`}
          className={`text-${meta.variant} fw-semibold`}
        >
          <IconifyIcon icon={meta.icon} className="me-1" />
          {meta.label}
        </Badge>
      );
    },
  },
  {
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
  },
];

export const buildRepaymentScheduleFooterCells = (totals = { due: 0, collected: 0 }) => [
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
 * useRepaymentScheduleTableConfig
 *
 * Dedicated table configuration hook for Loan Repayment Schedule breakdown.
 *
 * @param {object} [options={}]
 * @param {string|number} [options.companyId]
 * @param {object} [options.totals]
 */
export const useRepaymentScheduleTableConfig = ({
  companyId = null,
  totals = { due: 0, collected: 0 },
} = {}) => {
  const columns = useMemo(
    () => buildRepaymentScheduleColumns({ companyId }),
    [companyId]
  );

  const footerCells = useMemo(
    () => buildRepaymentScheduleFooterCells(totals),
    [totals?.due, totals?.collected]
  );

  return {
    columns,
    footerCells,
  };
};

export default useRepaymentScheduleTableConfig;

