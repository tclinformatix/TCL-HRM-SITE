import React, { useMemo } from 'react';
import { StatusBadge, defineColumn } from '@/core';
import { fmtAmount } from '@/components/dashboard/dashboardHelpers';

export const usePayPeriodDetailTableConfig = () => {
  const runColumns = useMemo(
    () => [
      defineColumn({
        key: 'run_name',
        label: 'Run',
        render: (value) => <span className="fw-semibold">{value}</span>,
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        render: (value) => <StatusBadge value={value} />,
      }),
      defineColumn({
        key: 'locations',
        label: 'Locations',
        render: (value) =>
          value?.length ? value.map((l) => l.short_name || l.name).join(', ') : '—',
      }),
      defineColumn({
        key: 'total_employees',
        label: 'Employees',
        align: 'end',
      }),
      defineColumn({
        key: 'total_gross_pay',
        label: 'Gross',
        align: 'end',
        render: (value) => fmtAmount(value),
      }),
      defineColumn({
        key: 'total_deductions',
        label: 'Deductions',
        align: 'end',
        render: (value) => fmtAmount(value),
      }),
      defineColumn({
        key: 'total_net_pay',
        label: 'Net',
        align: 'end',
        render: (value) => <span className="fw-bold font-monospace">{fmtAmount(value)}</span>,
      }),
    ],
    []
  );

  const deductionColumns = useMemo(
    () => [
      defineColumn({ key: 'label', label: 'Deduction' }),
      defineColumn({
        key: 'total',
        label: 'Amount',
        align: 'end',
        render: (value) => <span className="fw-semibold font-monospace">{fmtAmount(value)}</span>,
      }),
    ],
    []
  );

  const earningColumns = useMemo(
    () => [
      defineColumn({ key: 'label', label: 'Component' }),
      defineColumn({
        key: 'value',
        label: 'Amount',
        align: 'end',
        render: (value) => <span className="fw-semibold font-monospace">{fmtAmount(value)}</span>,
      }),
    ],
    []
  );

  const disbursementColumns = useMemo(
    () => [
      defineColumn({ key: 'label', label: 'Location' }),
      defineColumn({ key: 'paid', label: 'Paid', align: 'end' }),
      defineColumn({
        key: 'paid_amount',
        label: 'Paid Amount',
        align: 'end',
        render: (value) => fmtAmount(value),
      }),
      defineColumn({ key: 'unpaid', label: 'Unpaid', align: 'end' }),
      defineColumn({
        key: 'unpaid_amount',
        label: 'Unpaid Amount',
        align: 'end',
        render: (value) => (
          <span className={parseFloat(value) > 0 ? 'text-warning fw-semibold' : ''}>
            {fmtAmount(value)}
          </span>
        ),
      }),
    ],
    []
  );

  return { runColumns, deductionColumns, earningColumns, disbursementColumns };
};

export default usePayPeriodDetailTableConfig;
