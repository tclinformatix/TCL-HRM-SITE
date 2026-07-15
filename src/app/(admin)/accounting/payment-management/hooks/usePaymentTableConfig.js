'use client'

import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import StatusBadge from '@/components/ui/StatusBadge'
import { fmt } from '../utils/helper'

/**
 * Column + row-action config for the payment register (SmartTableSection / TableView).
 * Lifecycle transitions (submit/release/post/cancel/reverse) live on the detail page
 * where their confirmation modals are hosted; the row exposes view (row click) + history.
 */
export const usePaymentTableConfig = ({ onHistory } = {}) => {
  const columns = useMemo(() => [
    {
 key: 'payment_no',
label: 'Payment No',
copyable: true,
underlineOnHover: true,
      render: (v) => <span className="fw-semibold">{v || '—'}</span> 
},
    {
 key: 'payment_type',
label: 'Type',
      render: (v, r) => <Badge bg="light" className="text-dark">{r.payment_type_display || v || '—'}</Badge> 
},
    {
 key: 'payee_name',
label: 'Payee',
render: (v, r) => v || r.supplier_name || '—' 
},
    {
 key: 'bank_account_number',
label: 'Bank A/C',
render: (v) => v || '—' 
},
    {
 key: 'amount',
label: 'Amount',
align: 'end',
render: (v) => <span className="fw-semibold">{fmt(v)}</span> 
},
    {
 key: 'payment_date',
label: 'Date' 
},
    {
 key: 'status',
label: 'Status',
render: (v, r) => <StatusBadge value={v} status_display={r.status_display} /> 
},
  ], [])

  const actions = useMemo(() => [
    {
 key: 'history',
onClick: (row) => onHistory?.(row) 
},
  ], [onHistory])

  return {
 columns,
actions 
}
}

export default usePaymentTableConfig
