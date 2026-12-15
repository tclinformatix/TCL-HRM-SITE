import { useMemo } from 'react'
import { defineColumn, formatMoney } from '@/core'

export const useForecastTableConfig = ({
  can,
  openHistory,
  forecastApi,
}) => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'as_of_date',
        label: 'As of',
        underlineOnHover: true,
      }),
      defineColumn({
        key: 'method',
        label: 'Method',
        render: (val) => <span className="text-uppercase small">{val}</span>,
      }),
      defineColumn({
        key: 'bac_base',
        label: 'BAC',
        align: 'end',
        render: (val) => formatMoney(val || 0),
      }),
      defineColumn({
        key: 'eac_base',
        label: 'EAC',
        align: 'end',
        render: (val) => formatMoney(val || 0),
      }),
      defineColumn({
        key: 'etc_base',
        label: 'ETC',
        align: 'end',
        render: (val) => formatMoney(val || 0),
      }),
      defineColumn({
        key: 'cpi',
        label: 'CPI',
        align: 'end',
        render: (val) => val ?? '—',
      }),
    ],
    []
  )

  const actions = useMemo(
    () => [
      {
        key: 'history',
        onClick: (record) => openHistory(() => forecastApi.history(record.id), `Forecast History: ${record.as_of_date}`),
      },
    ],
    [openHistory, forecastApi]
  )

  return { columns, actions }
}
