'use client';

import { useMemo } from 'react';
import { AppBadge } from '@/core';

export function useGrnTableConfig() {
  const columns = useMemo(
    () => [
      {
        key: 'grn_no',
        label: 'GRN No',
        underlineOnHover: true,
        width: 140,
        copyable: true,
        render: (value) => (
          <div
            className="text-wrap text-secondary font-monospace"
            style={{ whiteSpace: 'normal', minWidth: '140px' }}
          >
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'po_no',
        label: 'PO / Requisition No',
        width: 140,
        copyable: true,
        render: (value) => (
          <div
            className="text-wrap text-dark font-monospace"
            style={{ whiteSpace: 'normal', minWidth: '140px' }}
          >
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'supplier_name',
        label: 'Supplier / Shops',
        width: 150,
        render: (value, row) => (
          <div className="text-wrap" style={{ whiteSpace: 'normal' }}>
            <span className="text-dark fw-semibold fs-12">{value || '—'}</span>
            {row?.settlement_mode === 'EMPLOYEE' && (
              <small className="d-block text-muted fs-11">Paid in cash by an employee</small>
            )}
          </div>
        ),
      },
      {
        key: 'warehouse_name',
        label: 'Warehouse',
        width: 120,
        render: (value) => (
          <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '120px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'challan_no',
        label: 'Challan',
        width: 90,
        render: (value) => (
          <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '90px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'receive_date',
        label: 'Receive Date',
        width: 100,
        render: (value) => (
          <div
            className="text-wrap text-muted font-monospace"
            style={{ whiteSpace: 'normal', minWidth: '100px' }}
          >
            {value ? new Date(value).toLocaleDateString('en-GB') : '—'}
          </div>
        ),
      },
      {
        key: 'grn_value_base',
        label: 'Value',
        align: 'right',
        width: 110,
        render: (value) => {
          if (value == null || Number.isNaN(Number(value))) return '—';
          return (
            <span className="fw-semibold text-dark font-monospace">
              {Number(value).toLocaleString('en-US', {
                minimumFractionDigits: 3,
                maximumFractionDigits: 3,
              })}
            </span>
          );
        },
      },
      {
        key: 'is_reversed',
        label: 'Reversed?',
        align: 'center',
        width: 90,
        render: (value) => (
          <AppBadge variant={value ? 'soft-danger' : 'soft-secondary'} size="sm">
            {value ? 'Yes' : 'No'}
          </AppBadge>
        ),
      },
      {
        key: 'line_count',
        label: 'Line Count',
        align: 'center',
        width: 90,
        render: (value) => <span className="font-monospace text-muted">{value ?? 0}</span>,
      },
      {
        key: 'status',
        label: 'Status',
        width: 140,
        align: 'center',
      },
    ],
    []
  );

  return { columns };
}

export default useGrnTableConfig;
