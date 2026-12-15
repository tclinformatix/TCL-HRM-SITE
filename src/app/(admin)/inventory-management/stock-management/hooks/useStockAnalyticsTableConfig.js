'use client';

import { useCallback, useMemo } from 'react';
import {
  defineColumn,
  formatNumber,
  makeBadgeColumn,
  makeStatusColumn,
  makeTextColumn,
} from '@/core';

export const useStockAnalyticsTableConfig = () => {
  const formatAmount = useCallback(
    (value) => formatNumber(Number(value || 0), { minimumFractionDigits: 3, maximumFractionDigits: 3 }),
    []
  );

  const warehouseValuationColumns = useMemo(
    () => [
      makeTextColumn({
        key: 'warehouse_name',
        label: 'Warehouse Name',
        weight: 'semibold',
      }),
      defineColumn({
        key: 'value',
        label: 'Total Valuation',
        align: 'end',
        render: (value) => (
          <span className="font-monospace fw-bold text-primary">{formatAmount(value)}</span>
        ),
      }),
    ],
    [formatAmount]
  );

  const itemValuationColumns = useMemo(
    () => [
      defineColumn({
        key: 'item_name',
        label: 'Item Details',
        render: (value, record) => (
          <div className="text-wrap" style={{ minWidth: '220px', whiteSpace: 'normal' }}>
            <div className="fw-bold lh-sm">{value || '—'}</div>
            <small className="text-muted font-monospace fs-11 mt-0.5 d-block">
              SKU: {record?.item_sku || '—'}
            </small>
          </div>
        ),
      }),
      makeTextColumn({
        key: 'warehouse_name',
        label: 'Warehouse Location',
        tone: 'muted',
      }),
      makeStatusColumn({
        key: 'stock_status_val',
        label: 'Status',
        align: 'center',
        displayKey: null,
      }),
      defineColumn({
        key: 'quantity',
        label: 'Quantity',
        align: 'end',
        render: (value) => <span className="font-monospace">{formatAmount(value)}</span>,
      }),
      defineColumn({
        key: 'value',
        label: 'Valuation',
        align: 'end',
        render: (value) => (
          <span className="font-monospace fw-bold text-primary">{formatAmount(value)}</span>
        ),
      }),
    ],
    [formatAmount]
  );

  const itemAgingColumns = useMemo(
    () => [
      defineColumn({
        key: 'item_name',
        label: 'Item Details',
        render: (value, record) => (
          <div className="text-wrap" style={{ minWidth: '220px', whiteSpace: 'normal' }}>
            <div className="fw-bold lh-sm">{value || '—'}</div>
            <small className="text-muted font-monospace fs-11 mt-0.5 d-block">
              SKU: {record?.item_sku || '—'}
            </small>
          </div>
        ),
      }),
      makeTextColumn({
        key: 'warehouse_name',
        label: 'Warehouse Location',
        tone: 'muted',
      }),
      makeBadgeColumn({
        key: 'age_days',
        label: 'Age (Days)',
        align: 'end',
        badgeClassName: 'font-monospace text-uppercase',
        variant: (_v, row) => {
          const days = Number(row?.age_days || 0);
          if (days > 90) return 'danger';
          if (days > 60) return 'warning';
          if (days > 30) return 'primary';
          return 'success';
        },
        getValue: (row) => `${Number(row?.age_days || 0)} Days`,
      }),
      defineColumn({
        key: 'quantity',
        label: 'Quantity',
        align: 'end',
        render: (value) => <span className="font-monospace">{formatAmount(value)}</span>,
      }),
      defineColumn({
        key: 'value',
        label: 'Valuation',
        align: 'end',
        render: (value) => (
          <span className="font-monospace fw-bold text-primary">{formatAmount(value)}</span>
        ),
      }),
    ],
    [formatAmount]
  );

  const abcClassificationColumns = useMemo(
    () => [
      makeBadgeColumn({
        key: 'abc_class',
        label: 'ABC Class',
        align: 'center',
        badgeClassName: 'fw-bold',
        variant: (_v, row) => {
          const v = row?.abc_class;
          if (v === 'A') return 'danger';
          if (v === 'B') return 'warning';
          if (v === 'C') return 'success';
          return 'secondary';
        },
        getValue: (row) => `Class ${row?.abc_class || '—'}`,
      }),
      defineColumn({
        key: 'item_name',
        label: 'Item Details',
        render: (value, record) => (
          <div className="text-wrap" style={{ minWidth: '220px', whiteSpace: 'normal' }}>
            <div className="fw-bold lh-sm">{value || '—'}</div>
            <small className="text-muted font-monospace fs-11 mt-0.5 d-block">
              SKU: {record?.item_sku || '—'}
            </small>
          </div>
        ),
      }),
      defineColumn({
        key: 'consumed_quantity',
        label: 'Consumed Qty',
        align: 'end',
        render: (value) => <span className="font-monospace">{formatAmount(value)}</span>,
      }),
      defineColumn({
        key: 'consumption_value',
        label: 'Consumption Value',
        align: 'end',
        render: (value) => (
          <span className="font-monospace fw-bold text-primary">{formatAmount(value)}</span>
        ),
      }),
      defineColumn({
        key: 'cumulative_pct',
        label: 'Cumulative %',
        align: 'end',
        render: (value) => <span className="font-monospace">{Number(value || 0).toFixed(1)}%</span>,
      }),
    ],
    [formatAmount]
  );

  return {
    warehouseValuationColumns,
    itemValuationColumns,
    itemAgingColumns,
    abcClassificationColumns,
  };
};

export default useStockAnalyticsTableConfig;
