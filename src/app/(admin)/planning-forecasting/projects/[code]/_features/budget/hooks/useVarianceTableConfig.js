import { useMemo } from 'react'
import { formatAmount } from '@/utils/numberFormatter'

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
      {
        key: 'cost_category',
        label: 'Cost Category',
        underlineOnHover: true,
        render: (val, row) => <span className="text-capitalize">{getRowLabel(row)}</span>,
      },
      {
        key: 'planned_base',
        label: 'Planned',
        align: 'end',
        render: (val) => formatAmount(val || 0),
      },
      {
        key: 'committed_base',
        label: 'Committed',
        align: 'end',
        render: (val) => formatAmount(val || 0),
      },
      {
        key: 'actual_base',
        label: 'Actual',
        align: 'end',
        render: (val) => formatAmount(val || 0),
      },
      {
        key: 'variance_base',
        label: 'Variance',
        align: 'end',
        render: (val) => (
          <span className={`fw-semibold ${Number(val) < 0 ? 'text-danger' : 'text-success'}`}>
            {formatAmount(val || 0)}
          </span>
        ),
      },
      {
        key: 'variance_pct',
        label: '%',
        align: 'end',
        render: (val) => (val !== null && val !== undefined ? `${parseFloat(val).toFixed(2)}%` : '—'),
      },
    ],
    []
  )

  return { columns }
}

export default useVarianceTableConfig
