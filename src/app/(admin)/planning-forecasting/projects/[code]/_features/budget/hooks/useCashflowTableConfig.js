import { useMemo } from 'react'
import { defineColumn, formatMoney } from '@/core'

export const useCashflowTableConfig = ({
  can,
  openHistory,
  cashflowApi,
}) => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'bucket_date',
        label: 'Date',
        underlineOnHover: true,
      }),
      defineColumn({
        key: 'inflow_amount',
        label: 'Inflow',
        align: 'end',
        render: (val) => formatMoney(val || 0),
      }),
      defineColumn({
        key: 'outflow_amount',
        label: 'Outflow',
        align: 'end',
        render: (val) => formatMoney(val || 0),
      }),
      defineColumn({
        key: 'net_amount',
        label: 'Net',
        align: 'end',
        render: (val) => formatMoney(val || 0),
      }),
      defineColumn({
        // The running net position, not a running total of outflows. Inflow and
        // Net sit beside it because without them a negative cumulative next to a
        // positive outflow reads as a sign bug rather than as "nothing has been
        // billed against this spend yet".
        key: 'cumulative_amount',
        label: 'Cumulative net',
        align: 'end',
        render: (val) => formatMoney(val || 0),
      }),
    ],
    []
  )

  const actions = useMemo(
    () => [
      {
        key: 'history',
        onClick: (record) => openHistory(() => cashflowApi.bucketHistory(record.id), `Bucket History: ${record.bucket_date}`),
      },
    ],
    [openHistory, cashflowApi]
  )

  return { columns, actions }
}

export default useCashflowTableConfig
