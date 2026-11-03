'use client'

import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import StatusBadge from '@/components/ui/StatusBadge'
import { fmt } from '../utils/helper'

/**
 * Column + row-action config for the receipt register (SmartTableSection).
 * Row click navigates to details; history modal action is exposed.
 */
export const useReceiptTableConfig = ({ onHistory } = {}) => {
  const columns = useMemo(() => [
    {
      key: 'receipt_no',
      label: 'Receipt No',
      copyable: true,
      underlineOnHover: true,
      render: (v) => <span className="fw-semibold">{v || '—'}</span>,
    },
    {
      key: 'receipt_type',
      label: 'Type',
      render: (v, r) => <Badge bg="light" className="text-dark">{r.receipt_type_display || v || '—'}</Badge>,
    },
    {
      key: 'payer_name',
      label: 'Payer',
      render: (v, r) => r.payer_display || v || '—',
    },
    {
      key: 'bank_account_number',
      label: 'Bank A/C',
      render: (v) => v || '—',
    },
    {
      key: 'amount',
      label: 'Amount',
      align: 'end',
      render: (v) => <span className="fw-semibold">{fmt(v)}</span>,
    },
    {
      key: 'receipt_date',
      label: 'Date',
    },
    {
      key: 'status',
      label: 'Status',
      render: (v, r) => <StatusBadge value={v} status_display={r.status_display} />,
    },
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
