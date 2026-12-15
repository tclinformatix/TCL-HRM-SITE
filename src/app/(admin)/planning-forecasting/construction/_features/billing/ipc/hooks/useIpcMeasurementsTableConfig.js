import { useMemo } from 'react'
import {
  defineColumn,
  formatAmount,
  makeCurrencyColumn,
  makeTextColumn,
} from '@/core'

export const useIpcMeasurementsTableConfig = () => {
  const columns = useMemo(() => [
    defineColumn({
      key: 'measurement_no',
      label: 'WM No',
      render: (v) => <span className="font-monospace fs-13">{v || '—'}</span>,
    }),
    makeTextColumn({
      key: 'boq_code',
      label: 'BOQ Line',
    }),
    defineColumn({
      key: 'billed_qty',
      label: 'Billed Qty',
      align: 'end',
      render: (v) => (v != null ? formatAmount(v) : '—'),
    }),
    makeCurrencyColumn({
      key: 'billed_value',
      label: 'Billed Value',
      symbol: '',
      allowNegative: true,
      weight: 'normal',
    }),
  ], [])

  return {
    columns,
    actions: [],
  }
}

export default useIpcMeasurementsTableConfig
