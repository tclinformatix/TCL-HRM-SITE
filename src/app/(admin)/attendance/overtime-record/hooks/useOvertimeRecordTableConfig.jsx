import React, { useMemo } from 'react';
import {
  defineColumn,
  makeCurrencyColumn,
  makeDateColumn,
  makeEmployeeColumn,
  makeQuantityColumn,
  makeStatusColumn,
} from '@/core';

/**
 * Table Column Configuration for Overtime Record.
 * Adheres to the Actions Inheritance Protocol (returns `{ columns }` only).
 */
export function useOvertimeRecordTableConfig({
  basePath = '/attendance/overtime-record',
  companyId = '',
} = {}) {
  const columns = useMemo(
    () => [
      makeEmployeeColumn({
        key: 'employee_name',
        label: 'Employee Name & ID',
        basePath,
        companyId,
        underlineOnHover: true,
        showMeta: false,
        width: 220,
        whiteSpace: 'normal',
      }),
      defineColumn({
        key: 'overtime_type_name',
        label: 'Overtime Type',
        width: 180,
        whiteSpace: 'normal',
        render: (_, record) => (
          <span className="text-body fw-medium fs-13 d-block">
            {record.overtime_type_name || '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'pay_period_name',
        label: 'Pay Period',
        width: 150,
        render: (value) => <span className="fs-13 text-body">{value || '—'}</span>,
      }),
      makeDateColumn({
        key: 'overtime_date',
        label: 'Overtime Date',
        width: 130,
      }),
      makeQuantityColumn({
        key: 'hours_worked',
        label: 'Hours Worked',
        align: 'start',
        decimals: 0,
        maxDecimals: 2,
        unit: 'hrs',
        weight: 'semibold',
        width: 120,
      }),
      makeCurrencyColumn({
        key: 'total_amount',
        label: 'Total Amount',
        align: 'start',
        tone: 'success',
        width: 130,
      }),
      makeStatusColumn({
        align: 'start',
        width: 130,
      }),
    ],
    [basePath, companyId]
  );

  return { columns };
}

export default useOvertimeRecordTableConfig;
