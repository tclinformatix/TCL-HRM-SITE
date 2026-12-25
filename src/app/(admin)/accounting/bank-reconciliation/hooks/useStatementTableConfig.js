import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { defineColumn, formatAmount, makeStatusColumn, makeTextColumn } from '@/core';

export const useStatementTableConfig = ({ setDetailId }) => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'statement_date',
        label: 'Statement Date',
      }),
      makeTextColumn({
        key: 'bank_account_number',
        label: 'Bank A/C',
      }),
      defineColumn({
        key: 'period',
        label: 'Period',
        render: (_, r) => `${r.period_start || '—'} → ${r.period_end || '—'}`,
      }),
      defineColumn({
        key: 'opening_balance',
        label: 'Opening',
        align: 'end',
        render: (v) => formatAmount(v),
      }),
      defineColumn({
        key: 'closing_balance',
        label: 'Closing',
        align: 'end',
        render: (v) => formatAmount(v),
      }),
      defineColumn({
        key: 'line_count',
        label: 'Lines',
        align: 'center',
        render: (v) => <Badge bg="info">{v}</Badge>,
      }),
      makeStatusColumn({
        key: 'status',
        label: 'Status',
        align: 'center',
      }),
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

  return { columns, actions }
}
