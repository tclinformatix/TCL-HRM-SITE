import React, { useMemo } from 'react';
import {
  defineColumn,
  makeBadgeColumn,
  makeStatusColumn,
} from '@/core';
import { CALCULATION_TYPE_META } from '../config/form.config';

const CALCULATION_TYPE_LABELS = Object.fromEntries(
  Object.entries(CALCULATION_TYPE_META).map(([key, meta]) => [key, meta.label])
);

/**
 * Table Column Configuration for Overtime Type.
 * Adheres to the Actions Inheritance Protocol (returns `{ columns }` only).
 */
export function useOvertimeTypeTableConfig() {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'overtime_name',
        label: 'Overtime Name',
        underlineOnHover: true,
        width: 220,
        whiteSpace: 'normal',
        render: (_, record) => (
          <span className="text-body fw-medium fs-14">{record.overtime_name || '—'}</span>
        ),
      }),
      defineColumn({
        key: 'company_name',
        label: 'Company',
        width: 200,
        whiteSpace: 'normal',
        render: (value) => <span className="fs-13 text-body">{value || '—'}</span>,
      }),
      makeBadgeColumn({
        key: 'calculation_type',
        label: 'Calculation Type',
        align: 'start',
        width: 150,
        labelMap: CALCULATION_TYPE_LABELS,
        variant: (value) => (CALCULATION_TYPE_META[value] || { variant: 'secondary' }).variant,
      }),
      defineColumn({
        key: 'rate_multiplier',
        label: 'Rate Multiplier',
        width: 120,
        render: (value) => (
          <span className="fs-13 fw-semibold text-body font-monospace">
            {value != null && value !== '' ? `${value}x` : '—'}
          </span>
        ),
      }),
      makeStatusColumn({
        key: 'is_active',
        align: 'start',
        width: 120,
      }),
      defineColumn({
        key: 'description',
        label: 'Description',
        width: 250,
        render: (value) => (
          <span
            className="fs-13 text-muted text-wrap d-block"
            style={{ whiteSpace: 'normal', minWidth: '150px' }}
          >
            {value || '—'}
          </span>
        ),
      }),
    ],
    []
  );

  return { columns };
}

export default useOvertimeTypeTableConfig;
