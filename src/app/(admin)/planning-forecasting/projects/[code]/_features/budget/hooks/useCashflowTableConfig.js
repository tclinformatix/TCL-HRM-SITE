import { useMemo } from 'react'
import { formatAmount } from '@/utils/numberFormatter'

export const useCashflowTableConfig = ({
  can,
  openHistory,
  cashflowApi,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'bucket_date',
        label: 'Date',
        underlineOnHover:true,
        
      },
      {
        key: 'outflow_amount',
        label: 'Outflow Amount',
        align: 'end',
        render: (val) => formatAmount(val || 0),
      },
      {
        key: 'cumulative_amount',
        label: 'Cumulative Amount',
        align: 'end',
        render: (val) => formatAmount(val || 0),
      },
    ],
    []
  )

  const actions = useMemo(
    () => [
      {
        key: 'history',
        label: 'View Bucket Audit History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: can.auditView,
        onClick: (record) => openHistory(() => cashflowApi.bucketHistory(record.id), `Bucket History: ${record.bucket_date}`),
      },
    ],
    [can.auditView, openHistory, cashflowApi]
  )

  return { columns, actions }
}

export default useCashflowTableConfig
