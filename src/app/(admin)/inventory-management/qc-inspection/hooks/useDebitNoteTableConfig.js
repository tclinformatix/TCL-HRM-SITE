'use client';

import { useMemo } from 'react';
import { defineColumn, formatNumber, makeStatusColumn } from '@/core';

const formatAmount = (value) =>
  formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 });

export function useDebitNoteTableConfig() {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'debit_note_no',
        label: 'Debit Note No',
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
        key: 'created_at',
        label: 'Date',
        align: 'center',
        width: 120,
        render: (value) => (
          <div className="text-center text-dark font-monospace" style={{ minWidth: '120px' }}>
            {value ? new Date(value).toLocaleDateString('en-GB') : '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'qc_no',
        label: 'QC Ref No',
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
        width: 180,
        render: (value) => (
          <div className="text-wrap text-muted fw-semibold fs-12" style={{ whiteSpace: 'normal' }}>
            {value || '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'reason_type_display',
        label: 'Reason Type',
        width: 180,
        render: (value) => (
          <div className="text-wrap text-muted fs-12" style={{ whiteSpace: 'normal' }}>
            {value || '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'total_amount_base',
        label: 'Debit Amount',
        align: 'end',
        width: 140,
        render: (value) => (
          <div className="text-end font-monospace fw-semibold text-dark pe-2">
            {formatAmount(value)}
          </div>
        ),
      }),
      makeStatusColumn({
        key: 'status',
        label: 'Status',
        align: 'center',
        width: 120,
      }),
    ],
    []
  );

  return { columns };
}

export default useDebitNoteTableConfig;
