'use client';

import { useMemo } from 'react';
import { defineColumn, makeStatusColumn } from '@/core';

export function useQcTableConfig() {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'qc_no',
        label: 'QC No',
        underlineOnHover: true,
        width: 150,
        copyable: true,
        render: (value) => (
          <div
            className="text-wrap text-secondary font-monospace"
            style={{ whiteSpace: 'normal', minWidth: '150px' }}
          >
            {value || '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'grn_no',
        label: 'GRN No',
        width: 150,
        copyable: true,
        render: (value) => (
          <div
            className="text-wrap text-dark font-monospace"
            style={{ whiteSpace: 'normal', minWidth: '150px' }}
          >
            {value || '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'supplier_name',
        label: 'Supplier',
        width: 150,
        render: (value) => (
          <div className="text-wrap text-muted fw-semibold fs-12" style={{ whiteSpace: 'normal' }}>
            {value || '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'warehouse_name',
        label: 'Warehouse',
        width: 150,
        render: (value) => (
          <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '150px' }}>
            {value || '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'inspection_type',
        label: 'Inspection Type',
        width: 140,
        render: (value) => {
          let labelText = value || '—';
          if (value === 'FULL') labelText = 'Full Inspection';
          if (value === 'SAMPLING') labelText = 'Sampling Inspection';
          return (
            <div className="text-wrap text-dark" style={{ whiteSpace: 'normal', minWidth: '130px' }}>
              {labelText}
            </div>
          );
        },
      }),
      defineColumn({
        key: 'inspected_by_name',
        label: 'Inspected By',
        width: 130,
        render: (value) => (
          <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '130px' }}>
            {value || '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'line_count',
        label: 'Line Count',
        align: 'center',
        width: 90,
        render: (value) => <span className="font-monospace text-muted">{value ?? 0}</span>,
      }),
      makeStatusColumn({
        key: 'status',
        label: 'Status',
        width: 120,
        align: 'center',
      }),
    ],
    []
  );

  return { columns };
}

export default useQcTableConfig;
