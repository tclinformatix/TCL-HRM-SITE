import React, { useMemo } from 'react';
import { StatusBadge, TableLink, formatCurrency, formatDate } from '@/core';

/**
 * Table Column Configuration for Overtime Record.
 * Adheres to the Actions Inheritance Protocol (returns `{ columns }` only).
 */
export function useOvertimeRecordTableConfig({
  basePath = '/attendance/overtime-record',
  companyId = '',
} = {}) {
  const columns = useMemo(() => {
    const querySuffix = companyId ? `?company_id=${encodeURIComponent(companyId)}` : '';
    return [
      {
        key: 'employee_name',
        label: 'Employee Name & ID',
        underlineOnHover: true,
        width: 220,
        whiteSpace: 'normal',
        render: (_, record) => (
          <div>
            <TableLink
              href={`${basePath}/${record.id}${querySuffix}`}
              className="text-body fw-medium fs-14 d-block"
            >
              {record.employee_name || '—'}
            </TableLink>
            {record.employee_id_display && (
              <small className="text-muted font-monospace fs-11">
                {record.employee_id_display}
              </small>
            )}
          </div>
        ),
      },
      {
        key: 'overtime_type_name',
        label: 'Overtime Type',
        width: 180,
        whiteSpace: 'normal',
        render: (_, record) => (
          <span className="text-body fw-medium fs-13 d-block">
            {record.overtime_type_name || '—'}
          </span>
        ),
      },
      {
        key: 'pay_period_name',
        label: 'Pay Period',
        width: 150,
        render: (value) => <span className="fs-13 text-body">{value || '—'}</span>,
      },
      {
        key: 'overtime_date',
        label: 'Overtime Date',
        width: 130,
        render: (value) => (
          <span className="fs-13 text-muted font-monospace">{formatDate(value, '—')}</span>
        ),
      },
      {
        key: 'hours_worked',
        label: 'Hours Worked',
        width: 120,
        render: (value) => (
          <span className="fs-13 text-body font-monospace fw-semibold">
            {value != null && value !== '' ? `${value} hrs` : '—'}
          </span>
        ),
      },
      {
        key: 'total_amount',
        label: 'Total Amount',
        width: 130,
        render: (value) => (
          <span className="fs-13 text-success font-monospace fw-semibold">
            {formatCurrency(value)}
          </span>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        width: 130,
        render: (value) => <StatusBadge value={value} />,
      },
    ];
  }, [basePath, companyId]);

  return { columns };
}

export default useOvertimeRecordTableConfig;
