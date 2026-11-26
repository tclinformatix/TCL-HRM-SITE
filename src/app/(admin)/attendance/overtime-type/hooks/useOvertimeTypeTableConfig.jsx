import React, { useMemo } from 'react';
import { AppBadge, StatusBadge } from '@/core';
import { CALCULATION_TYPE_META } from '../config/form.config';

/**
 * Table Column Configuration for Overtime Type.
 * Adheres to the Actions Inheritance Protocol (returns `{ columns }` only).
 */
export function useOvertimeTypeTableConfig() {
  const columns = useMemo(
    () => [
      {
        key: 'overtime_name',
        label: 'Overtime Name',
        underlineOnHover: true,
        width: 220,
        whiteSpace: 'normal',
        render: (_, record) => (
          <span className="text-body fw-medium fs-14">{record.overtime_name || '—'}</span>
        ),
      },
      {
        key: 'company_name',
        label: 'Company',
        width: 200,
        whiteSpace: 'normal',
        render: (value) => <span className="fs-13 text-body">{value || '—'}</span>,
      },
      {
        key: 'calculation_type',
        label: 'Calculation Type',
        width: 150,
        render: (value) => {
          const meta = CALCULATION_TYPE_META[value] || {
            label: value || '—',
            variant: 'secondary',
          };
          return (
            <AppBadge variant={meta.variant} size="sm">
              {meta.label}
            </AppBadge>
          );
        },
      },
      {
        key: 'rate_multiplier',
        label: 'Rate Multiplier',
        width: 120,
        render: (value) => (
          <span className="fs-13 fw-semibold text-body font-monospace">
            {value != null && value !== '' ? `${value}x` : '—'}
          </span>
        ),
      },
      {
        key: 'is_active',
        label: 'Status',
        width: 120,
        render: (value) => <StatusBadge value={value} />,
      },
      {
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
      },
    ],
    []
  );

  return { columns };
}

export default useOvertimeTypeTableConfig;
