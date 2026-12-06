'use client';

import { useCallback, useMemo } from 'react';
import { AppBadge } from '@/core';
import { formatNumber } from '@/utils/numberFormatter';

const LOSS_REASONS = new Set([
  'THEFT',
  'DAMAGE',
  'EXPIRY',
  'SPOILAGE',
  'SHRINKAGE',
  'OBSOLESCENCE',
]);
const GAIN_REASONS = new Set(['FOUND_STOCK']);

/**
 * Color-codes adjustment reason badges across adjustment lists and reason-account setup.
 */
export const reasonVariant = (code) => {
  if (LOSS_REASONS.has(code)) return 'danger';
  if (GAIN_REASONS.has(code)) return 'success';
  return 'secondary';
};

export const useStockAdjustmentTableConfig = () => {
  const formatAmount = useCallback(
    (value) => formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 }),
    []
  );

  const columns = useMemo(
    () => [
      {
        key: 'adjustment_no',
        label: 'Adjustment No',
        underlineOnHover: true,
        width: 160,
        copyable: true,
        render: (value) => (
          <div
            className="text-wrap text-secondary font-monospace"
            style={{ whiteSpace: 'normal', minWidth: '160px' }}
          >
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'warehouse_name',
        label: 'Warehouse',
        width: 200,
        render: (value) => (
          <div className="text-wrap text-dark" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'reason_code',
        label: 'Reason',
        width: 170,
        render: (value, record) => (
          <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '150px' }}>
            <AppBadge variant={reasonVariant(value)} size="sm">
              {record?.reason_code_display || value || '—'}
            </AppBadge>
          </div>
        ),
      },
      {
        key: 'adjustment_date',
        label: 'Adjustment Date',
        align: 'center',
        width: 120,
        render: (value) => (
          <div className="text-center text-dark font-monospace" style={{ minWidth: '110px' }}>
            {value ? new Date(value).toLocaleDateString('en-GB') : '—'}
          </div>
        ),
      },
      {
        key: 'adjustment_value_base',
        label: 'Net Value',
        align: 'end',
        width: 140,
        render: (value) => (
          <div className="text-end font-monospace fw-semibold text-dark pe-2">
            {formatAmount(value)}
          </div>
        ),
      },
      {
        key: 'is_reversed',
        label: 'Reversed',
        align: 'center',
        width: 100,
        render: (value) => (
          <div className="text-center" style={{ minWidth: '80px' }}>
            <AppBadge variant={value ? 'soft-danger' : 'soft-secondary'} size="sm">
              {value ? 'Yes' : 'No'}
            </AppBadge>
          </div>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        width: 120,
        align: 'center',
      },
    ],
    [formatAmount]
  );

  return { columns };
};

export default useStockAdjustmentTableConfig;
