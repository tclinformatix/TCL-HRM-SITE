import { useMemo } from 'react'
import { formatAmount, formatMoney } from '@/utils/numberFormatter'

export const useIpcMeasurementsTableConfig = () => {
  const columns = useMemo(() => [
    {
      key: 'measurement_no',
      label: 'WM No',
      render: (v) => <span className="font-monospace fs-13">{v || '—'}</span>,
    },
    {
      key: 'boq_code',
      label: 'BOQ Line',
      render: (v) => v || '—',
    },
    {
      key: 'billed_qty',
      label: 'Billed Qty',
      align: 'end',
      render: (v) => (v != null ? formatAmount(v) : '—'),
    },
    {
      key: 'billed_value',
      label: 'Billed Value',
      align: 'end',
      render: (v) => (v != null ? formatMoney(v) : '—'),
    },
  ], [])

  return {
    columns,
    actions: [],
  }
}

export default useIpcMeasurementsTableConfig
