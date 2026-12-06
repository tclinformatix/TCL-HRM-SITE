'use client';

import { useCallback, useMemo } from 'react';
import { AppBadge, StatusBadge } from '@/core';
import { formatNumber } from '@/utils/numberFormatter';

export const useStockAnalyticsTableConfig = () => {
  const formatAmount = useCallback(
    (value) => formatNumber(Number(value || 0), { minimumFractionDigits: 3, maximumFractionDigits: 3 }),
    []
  );

  const warehouseValuationColumns = useMemo(
    () => [
      {
        key: 'warehouse_name',
        label: 'Warehouse Name',
        render: (value) => <span className="fw-semibold">{value || '—'}</span>,
      },
      {
        key: 'value',
        label: 'Total Valuation',
        align: 'end',
        render: (value) => (
          <span className="font-monospace fw-bold text-primary">{formatAmount(value)}</span>
        ),
      },
    ],
    [formatAmount]
  );

  const itemValuationColumns = useMemo(
    () => [
      {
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
      },
      {
        key: 'warehouse_name',
        label: 'Warehouse Location',
        render: (value) => <span className="text-muted">{value || '—'}</span>,
      },
      {
        key: 'stock_status_val',
        label: 'Status',
        align: 'center',
        render: (value) => <StatusBadge value={value} />,
      },
      {
        key: 'quantity',
        label: 'Quantity',
        align: 'end',
        render: (value) => <span className="font-monospace">{formatAmount(value)}</span>,
      },
      {
        key: 'value',
        label: 'Valuation',
        align: 'end',
        render: (value) => (
          <span className="font-monospace fw-bold text-primary">{formatAmount(value)}</span>
        ),
      },
    ],
    [formatAmount]
  );

  const itemAgingColumns = useMemo(
    () => [
      {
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
      },
      {
        key: 'warehouse_name',
        label: 'Warehouse Location',
        render: (value) => <span className="text-muted">{value || '—'}</span>,
      },
      {
        key: 'age_days',
        label: 'Age (Days)',
        align: 'end',
        render: (value) => {
          const days = Number(value || 0);
          let variant = 'success';
          if (days > 90) variant = 'danger';
          else if (days > 60) variant = 'warning';
          else if (days > 30) variant = 'primary';

          return (
            <AppBadge variant={variant} size="sm" className="font-monospace text-uppercase">
              {days} Days
            </AppBadge>
          );
        },
      },
      {
        key: 'quantity',
        label: 'Quantity',
        align: 'end',
        render: (value) => <span className="font-monospace">{formatAmount(value)}</span>,
      },
      {
        key: 'value',
        label: 'Valuation',
        align: 'end',
        render: (value) => (
          <span className="font-monospace fw-bold text-primary">{formatAmount(value)}</span>
        ),
      },
    ],
    [formatAmount]
  );

  const abcClassificationColumns = useMemo(
    () => [
      {
        key: 'abc_class',
        label: 'ABC Class',
        align: 'center',
        render: (value) => {
          let variant = 'secondary';
          if (value === 'A') variant = 'danger';
          else if (value === 'B') variant = 'warning';
          else if (value === 'C') variant = 'success';

          return (
            <AppBadge variant={variant} size="sm" className="fw-bold">
              Class {value || '—'}
            </AppBadge>
          );
        },
      },
      {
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
      },
      {
        key: 'consumed_quantity',
        label: 'Consumed Qty',
        align: 'end',
        render: (value) => <span className="font-monospace">{formatAmount(value)}</span>,
      },
      {
        key: 'consumption_value',
        label: 'Consumption Value',
        align: 'end',
        render: (value) => (
          <span className="font-monospace fw-bold text-primary">{formatAmount(value)}</span>
        ),
      },
      {
        key: 'cumulative_pct',
        label: 'Cumulative %',
        align: 'end',
        render: (value) => <span className="font-monospace">{Number(value || 0).toFixed(1)}%</span>,
      },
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
