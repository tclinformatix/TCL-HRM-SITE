import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { formatAmount } from '@/utils/numberFormatter'

export const useStatementTableConfig = ({ setDetailId }) => {
  const columns = useMemo(
    () => [
      {
        key: 'statement_date',
        label: 'Statement Date',
      },
      {
        key: 'bank_account_number',
        label: 'Bank A/C',
        render: (v) => v || '—',
      },
      {
        key: 'period',
        label: 'Period',
        render: (_, r) => `${r.period_start || '—'} → ${r.period_end || '—'}`,
      },
      {
        key: 'opening_balance',
        label: 'Opening',
        align: 'end',
        render: (v) => formatAmount(v),
      },
      {
        key: 'closing_balance',
        label: 'Closing',
        align: 'end',
        render: (v) => formatAmount(v),
      },
      {
        key: 'line_count',
        label: 'Lines',
        align: 'center',
        render: (v) => <Badge bg="info">{v}</Badge>,
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
      },
    ],
    []
  )

  const actions = useMemo(
    () => [
      {
        key: 'match',
        label: 'Match',
        icon: 'solar:tuning-square-broken',
        variant: 'soft-primary',
        onClick: (r) => setDetailId(r.id),
      },
    ],
    [setDetailId]
  )

  return {
 columns,
actions 
}
}
