'use client'

import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { defineColumn, makeStatusColumn, makeTextColumn } from '@/core';
import { fmt } from '../utils/helper';

/**
 * Column + row-action config for the receipt register (SmartTableSection).
 * Row click navigates to details; history modal action is exposed.
 */
export const useReceiptTableConfig = ({ onHistory } = {}) => {
  const columns = useMemo(() => [
    makeTextColumn({
      key: 'receipt_no',
      label: 'Receipt No',
      weight: 'semibold',
      tone: 'emphasis',
      copyable: true,
      underlineOnHover: true,
    }),
    defineColumn({
      key: 'receipt_type',
      label: 'Type',
      render: (v, r) => <Badge bg="light" className="text-dark">{r.receipt_type_display || v || '—'}</Badge>,
    }),
    makeTextColumn({
      key: 'payer_name',
      label: 'Payer',
      fallbackKeys: ['payer_display'],
    }),
    makeTextColumn({
      key: 'bank_account_number',
      label: 'Bank A/C',
    }),
    defineColumn({
      key: 'amount',
      label: 'Amount',
      align: 'end',
      render: (v) => <span className="fw-semibold">{fmt(v)}</span>,
    }),
    defineColumn({
      key: 'receipt_date',
      label: 'Date',
    }),
    makeStatusColumn({
      key: 'status',
      label: 'Status',
      align: 'start',
    }),
  ], [])

  const actions = useMemo(() => [
    {
      key: 'history',
      onClick: (row) => onHistory?.(row),
    },
  ], [onHistory])

  return {
    columns,
    actions,
  }
}

export default useReceiptTableConfig
