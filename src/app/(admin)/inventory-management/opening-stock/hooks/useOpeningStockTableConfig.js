'use client';

import { useMemo } from 'react';
import {
  defineColumn,
  formatNumber,
  makeBooleanColumn,
  makeStatusColumn,
} from '@/core';

const formatAmount = (value) =>
  value !== null && value !== undefined && value !== ''
    ? formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
    : '—';

export function useOpeningStockTableConfig() {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'opening_no',
        label: 'Opening No',
        underlineOnHover: true,
        width: 180,
        copyable: true,
        render: (value) => (
          <div
            className="text-wrap text-secondary font-monospace"
            style={{ whiteSpace: 'normal', minWidth: '160px' }}
          >
            {value || '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'warehouse_name',
        label: 'Warehouse',
        width: 250,
        render: (value) => (
          <div className="text-wrap text-dark" style={{ whiteSpace: 'normal', minWidth: '220px' }}>
            {value || '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'opening_date',
        label: 'Opening Date',
        align: 'center',
        width: 140,
        render: (value) => (
          <div className="text-center text-dark font-monospace" style={{ minWidth: '110px' }}>
            {value ? new Date(value).toLocaleDateString('en-GB') : '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'opening_value_base',
        label: 'Value',
        align: 'end',
        width: 140,
        render: (value) => (
          <div className="text-end font-monospace fw-semibold text-dark pe-2">
            {formatAmount(value)}
          </div>
        ),
      }),
      makeBooleanColumn({
        key: 'is_reversed',
        label: 'Reversed',
        align: 'center',
        width: 100,
        trueVariant: 'soft-danger',
        falseVariant: 'soft-secondary',
        pill: false,
      }),
      makeStatusColumn({
        key: 'status',
        label: 'Status',
        width: 140,
        align: 'center',
      }),
    ],
    []
  );

  return { columns };
}

export default useOpeningStockTableConfig;
