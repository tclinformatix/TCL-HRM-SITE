'use client';

import { useCallback, useMemo } from 'react';
import { AppBadge, IconifyIcon } from '@/core';
import { formatNumber } from '@/utils/numberFormatter';

export const useLineItemsTable = () => {
  const formatAmount = useCallback(
    (value) => formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 }),
    []
  );

  const columns = useMemo(
    () => [
      {
        key: 'item_name',
        label: 'Item Details',
        underlineOnHover: true,
        width: 220,
        render: (_, record) => (
          <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
            <span className="fw-semibold text-dark d-block fs-12">{record?.item_name || '—'}</span>
            <small className="text-muted font-monospace fs-10">{record?.item_sku || '—'}</small>
          </div>
        ),
      },
      {
        key: 'quantity',
        label: 'Base Qty',
        align: 'end',
        width: 120,
        render: (value) => (
          <span className="font-monospace fw-semibold text-dark pe-1">{formatAmount(value)}</span>
        ),
      },
      {
        key: 'entered_quantity',
        label: 'Entered Qty',
        align: 'end',
        width: 120,
        render: (value) => (
          <span className="font-monospace fw-semibold text-dark pe-1">{formatAmount(value)}</span>
        ),
      },
      {
        key: 'entered_uom_symbol',
        label: 'UoM',
        align: 'start',
        width: 100,
        render: (value) =>
          value ? (
            <AppBadge variant="soft-secondary" size="sm">
              {value}
            </AppBadge>
          ) : (
            <span>—</span>
          ),
      },
      {
        key: 'source_bin_code',
        label: 'Source Bin',
        align: 'start',
        width: 140,
        render: (value) =>
          value ? (
            <div className="d-flex align-items-center gap-1">
              <IconifyIcon icon="solar:map-arrow-left-broken" className="text-muted fs-14" />
              <span className="font-monospace text-dark fs-12 fw-medium">{value}</span>
            </div>
          ) : (
            <span>—</span>
          ),
      },
      {
        key: 'destination_bin_code',
        label: 'Dest Bin',
        align: 'start',
        width: 140,
        render: (value) =>
          value ? (
            <div className="d-flex align-items-center gap-1">
              <IconifyIcon icon="solar:map-arrow-right-broken" className="text-muted fs-14" />
              <span className="font-monospace text-dark fs-12 fw-medium">{value}</span>
            </div>
          ) : (
            <span>—</span>
          ),
      },
      {
        key: 'batch_number',
        label: 'Batch',
        align: 'start',
        width: 130,
        render: (value) =>
          value ? <span className="font-monospace text-dark fs-12 fw-medium">{value}</span> : '—',
      },
      {
        key: 'unit_cost',
        label: 'Unit Cost',
        align: 'end',
        width: 115,
        render: (value) => (
          <span className="font-monospace text-muted pe-1">{formatAmount(value)}</span>
        ),
      },
      {
        key: 'total_cost',
        label: 'Total Cost',
        align: 'end',
        width: 125,
        render: (value) => (
          <span className="font-monospace fw-semibold text-dark pe-1">{formatAmount(value)}</span>
        ),
      },
      {
        key: 'remarks',
        label: 'Remarks',
        render: (value) => (
          <div className="text-wrap text-muted fs-12" style={{ minWidth: '140px' }}>
            {value || '—'}
          </div>
        ),
      },
    ],
    [formatAmount]
  );

  return { columns };
};

export default useLineItemsTable;
