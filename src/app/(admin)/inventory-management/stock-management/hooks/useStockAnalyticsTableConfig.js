'use client'

import { useMemo, useCallback } from 'react'
import { Badge } from 'react-bootstrap'
import { formatNumber } from '@/utils/numberFormatter'

export const useStockAnalyticsTableConfig = () => {
  const formatAmount = useCallback((value) => {
    return formatNumber(Number(value || 0), {
 minimumFractionDigits: 3,
maximumFractionDigits: 3 
})
  }, [])

  // 1. Warehouse Valuation Table Columns
  const warehouseValuationColumns = useMemo(() => [
    {
      key: 'warehouse_name',
      label: 'Warehouse Name',
      render: (value) => (
        <span className="fw-semibold text-dark">{value || '—'}</span>
      ),
    },
    {
      key: 'value',
      label: 'Total Valuation',
      align: 'end',
      render: (value) => (
        <span className="font-monospace fw-bold text-primary">{formatAmount(value)}</span>
      ),
    },
  ], [formatAmount])

  // 2. Item-Level Valuation Table Columns
  const itemValuationColumns = useMemo(() => [
    {
      key: 'item_name',
      label: 'Item Details',
      render: (value, record) => (
        <div className="text-wrap" style={{
 minWidth: '220px',
whiteSpace: 'normal' 
}}>
          <div className="fw-bold text-dark lh-sm">{value || '—'}</div>
          <small className="text-muted font-monospace fs-11 mt-0.5 d-block">SKU: {record.item_sku || '—'}</small>
        </div>
      ),
    },
    {
      key: 'warehouse_name',
      label: 'Warehouse Location',
      render: (value) => (
        <span className="text-muted">{value || '—'}</span>
      ),
    },
    {
      key: 'stock_status_val',
      label: 'Status',
      align: 'center',
      render: (value) => {
        let bgVariant = 'secondary'
        if (value === 'AVAILABLE') bgVariant = 'success'
        else if (value === 'QUARANTINE') bgVariant = 'warning'
        else if (value === 'REJECTED') bgVariant = 'danger'

        return (
          <Badge bg={bgVariant} className="px-2 py-1 fw-semibold">
            {value || '—'}
          </Badge>
        )
      },
    },
    {
      key: 'quantity',
      label: 'Quantity',
      align: 'end',
      render: (value) => (
        <span className="font-monospace text-dark">{formatAmount(value)}</span>
      ),
    },
    {
      key: 'value',
      label: 'Valuation',
      align: 'end',
      render: (value) => (
        <span className="font-monospace fw-bold text-primary">{formatAmount(value)}</span>
      ),
    },
  ], [formatAmount])

  // 3. Item aging Table Columns
  const itemAgingColumns = useMemo(() => [
    {
      key: 'item_name',
      label: 'Item Details',
      render: (value, record) => (
        <div className="text-wrap" style={{
 minWidth: '220px',
whiteSpace: 'normal' 
}}>
          <div className="fw-bold text-dark lh-sm">{value || '—'}</div>
          <small className="text-muted font-monospace fs-11 mt-0.5 d-block">SKU: {record.item_sku || '—'}</small>
        </div>
      ),
    },
    {
      key: 'warehouse_name',
      label: 'Warehouse Location',
      render: (value) => (
        <span className="text-muted">{value || '—'}</span>
      ),
    },
    {
      key: 'age_days',
      label: 'Age (Days)',
      align: 'end',
      render: (value) => {
        const days = Number(value || 0)
        let badgeBg = 'success'
        if (days > 90) badgeBg = 'danger'
        else if (days > 60) badgeBg = 'warning'
        else if (days > 30) badgeBg = 'primary'

        return (
          <Badge bg={badgeBg} className="px-2.5 py-1.5 font-monospace text-uppercase" style={{ fontSize: '11px' }}>
            {days} Days
          </Badge>
        )
      },
    },
    {
      key: 'quantity',
      label: 'Quantity',
      align: 'end',
      render: (value) => (
        <span className="font-monospace text-dark">{formatAmount(value)}</span>
      ),
    },
    {
      key: 'value',
      label: 'Valuation',
      align: 'end',
      render: (value) => (
        <span className="font-monospace fw-bold text-primary">{formatAmount(value)}</span>
      ),
    },
  ], [formatAmount])

  // 4. ABC Classification Columns
  const abcClassificationColumns = useMemo(() => [
    {
      key: 'abc_class',
      label: 'ABC Class',
      align: 'center',
      render: (value) => {
        let bgVariant = 'secondary'
        if (value === 'A') bgVariant = 'danger'
        else if (value === 'B') bgVariant = 'warning'
        else if (value === 'C') bgVariant = 'success'

        return (
          <Badge bg={bgVariant} className="px-2.5 py-1.5 fs-11 fw-bold">
            Class {value || '—'}
          </Badge>
        )
      },
    },
    {
      key: 'item_name',
      label: 'Item Details',
      render: (value, record) => (
        <div className="text-wrap" style={{
 minWidth: '220px',
whiteSpace: 'normal' 
}}>
          <div className="fw-bold text-dark lh-sm">{value || '—'}</div>
          <small className="text-muted font-monospace fs-11 mt-0.5 d-block">SKU: {record.item_sku || '—'}</small>
        </div>
      ),
    },
    {
      key: 'consumption_qty',
      label: 'Consumption Qty',
      align: 'end',
      render: (value) => (
        <span className="font-monospace text-dark">{formatAmount(value)}</span>
      ),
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
      render: (value) => (
        <span className="font-monospace text-muted">{formatNumber(Number(value || 0), {
 minimumFractionDigits: 1,
maximumFractionDigits: 1 
})}%</span>
      ),
    },
  ], [formatAmount])

  return {
    warehouseValuationColumns,
    itemValuationColumns,
    itemAgingColumns,
    abcClassificationColumns,
  }
}
