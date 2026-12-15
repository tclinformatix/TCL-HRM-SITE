import { useMemo } from 'react'
import {
  defineColumn,
  formatMoney,
  makePercentColumn,
} from '@/core'

export const useVarianceTableConfig = () => {
  const getRowLabel = (v) => {
    const parts = []
    if (v.cost_center_name) {
      parts.push(v.cost_center_name)
    } else if (v.cost_center) {
      parts.push(typeof v.cost_center === 'object' ? v.cost_center.name : `Cost Center: ${v.cost_center}`)
    }
    if (v.cost_type) {
      parts.push(v.cost_type)
    }
    return parts.length > 0 ? parts.join(' - ') : 'Grand Total'
  }

  const columns = useMemo(
    () => [
      defineColumn({
        key: 'cost_category',
        label: 'Cost Category',
        underlineOnHover: true,
        render: (val, row) => <span className="text-capitalize">{getRowLabel(row)}</span>,
      }),
      defineColumn({
        key: 'planned_base',
        label: 'Planned',
        align: 'end',
        render: (val) => formatMoney(val || 0),
      }),
      defineColumn({
        key: 'committed_base',
        label: 'Committed',
        align: 'end',
        render: (val) => formatMoney(val || 0),
      }),
      defineColumn({
        key: 'actual_base',
        label: 'Actual',
        align: 'end',
        render: (val) => formatMoney(val || 0),
      }),
      defineColumn({
        key: 'variance_base',
        label: 'Variance',
        align: 'end',
        render: (val) => (
          <span className={`fw-semibold ${Number(val) < 0 ? 'text-danger' : 'text-success'}`}>
            {formatMoney(val || 0)}
          </span>
        ),
      }),
      makePercentColumn({
        key: 'variance_pct',
        label: '%',
        align: 'end',
        decimals: 2,
      }),
    ],
    []
  )

  return { columns }
}

export default useVarianceTableConfig
