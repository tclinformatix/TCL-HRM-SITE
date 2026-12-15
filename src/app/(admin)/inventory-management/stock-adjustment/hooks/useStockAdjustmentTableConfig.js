'use client';

import { useCallback, useMemo } from 'react';
import {
  AppBadge,
  defineColumn,
  formatNumber,
  makeBooleanColumn,
  makeStatusColumn,
} from '@/core';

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
      defineColumn({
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
      }),
      defineColumn({
        key: 'warehouse_name',
        label: 'Warehouse',
        width: 200,
        render: (value) => (
          <div className="text-wrap text-dark" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
            {value || '—'}
          </div>
        ),
      }),
      defineColumn({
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
      }),
      defineColumn({
        key: 'adjustment_date',
        label: 'Adjustment Date',
        align: 'center',
        width: 120,
        render: (value) => (
          <div className="text-center text-dark font-monospace" style={{ minWidth: '110px' }}>
            {value ? new Date(value).toLocaleDateString('en-GB') : '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'adjustment_value_base',
        label: 'Net Value',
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
        width: 120,
        align: 'center',
      }),
    ],
    [formatAmount]
  );

  return { columns };
};

export default useStockAdjustmentTableConfig;
