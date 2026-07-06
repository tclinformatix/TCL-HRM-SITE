import { useMemo } from 'react'
import { formatAmount } from '@/utils/numberFormatter'

export const useForecastTableConfig = ({
  can,
  openHistory,
  forecastApi,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'as_of_date',
        label: 'As of',
        underlineOnHover:true
      },
      {
        key: 'method',
        label: 'Method',
        render: (val) => <span className="text-uppercase small">{val}</span>,
      },
      {
        key: 'bac_base',
        label: 'BAC',
        align: 'end',
        render: (val) => formatAmount(val || 0),
      },
      {
        key: 'eac_base',
        label: 'EAC',
        align: 'end',
        render: (val) => formatAmount(val || 0),
      },
      {
        key: 'etc_base',
        label: 'ETC',
        align: 'end',
        render: (val) => formatAmount(val || 0),
      },
      {
        key: 'cpi',
        label: 'CPI',
        align: 'end',
        render: (val) => val ?? '—',
      },
    ],
    []
  )

  const actions = useMemo(
    () => [
      {
        key: 'history',
        label: 'View Forecast Audit History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: can.auditView,
        onClick: (record) => openHistory(() => forecastApi.history(record.id), `Forecast History: ${record.as_of_date}`),
      },
    ],
    [can.auditView, openHistory, forecastApi]
  )

  return { columns, actions }
}
