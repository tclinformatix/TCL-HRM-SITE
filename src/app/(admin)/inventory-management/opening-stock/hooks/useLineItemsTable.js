'use client';

import { useMemo } from 'react';
import { AppBadge } from '@/core';
import { formatNumber } from '@/utils/numberFormatter';

const formatVal = (v) =>
  v !== null && v !== undefined && v !== ''
    ? formatNumber(v, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
    : '—';

export function useLineItemsTable() {
  const columns = useMemo(
    () => [
      {
        key: 'line_no',
        label: 'Line No',
        align: 'center',
        width: 70,
        render: (value) => (
          <span className="font-monospace text-dark fw-medium">{value || '—'}</span>
        ),
      },
      {
        key: 'item_name',
        label: 'Item Details',
        width: 200,
        render: (_, record) => (
          <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '140px' }}>
            <span className="fw-semibold text-dark d-block fs-12">{record?.item_name || '—'}</span>
            {record?.item_sku && (
              <small className="text-muted font-monospace fs-10">{record.item_sku}</small>
            )}
          </div>
        ),
      },
      {
        key: 'quantity',
        label: 'Qty',
        align: 'end',
        width: 90,
        render: (value) => (
          <span className="font-monospace fw-semibold text-dark pe-1">{formatVal(value)}</span>
        ),
      },
      {
        key: 'base_uom_symbol',
        label: 'Base UoM',
        align: 'center',
        width: 85,
        render: (value) => (
          <AppBadge variant="soft-secondary" size="sm">
            {value || '—'}
          </AppBadge>
        ),
      },
      {
        key: 'entered_quantity',
        label: 'Entered Qty',
        align: 'end',
        width: 100,
        render: (value) => (
          <span className="font-monospace fw-semibold text-dark pe-1">{formatVal(value)}</span>
        ),
      },
      {
        key: 'entered_uom_symbol',
        label: 'Entered UoM',
        align: 'center',
        width: 95,
        render: (value) => (
          <AppBadge variant="soft-secondary" size="sm">
            {value || '—'}
          </AppBadge>
        ),
      },
      {
        key: 'bin_code',
        label: 'Bin',
        align: 'center',
        width: 120,
        render: (value) => (
          <span className="font-monospace text-dark fs-11 fw-medium">{value || '—'}</span>
        ),
      },
      {
        key: 'batch_number',
        label: 'Batch',
        align: 'center',
        width: 100,
        render: (value) =>
          value ? (
            <AppBadge variant="soft-dark" size="sm" className="font-monospace">
              {value}
            </AppBadge>
          ) : (
            <span className="text-muted">—</span>
          ),
      },
      {
        key: 'unit_cost',
        label: 'Unit Cost',
        align: 'end',
        width: 100,
        render: (value) => (
          <span className="font-monospace text-dark fw-medium pe-2">{formatVal(value)}</span>
        ),
      },
      {
        key: 'total_cost',
        label: 'Total Cost',
        align: 'end',
        width: 105,
        render: (value) => (
          <span className="font-monospace fw-bold text-dark pe-2">{formatVal(value)}</span>
        ),
      },
      {
        key: 'remarks',
        label: 'Remarks',
        width: 140,
        render: (value) =>
          value ? (
            <span className="fs-12 text-wrap text-secondary">{value}</span>
          ) : (
            <span className="text-muted">—</span>
          ),
      },
    ],
    []
  );

  return { columns };
}

export default useLineItemsTable;
