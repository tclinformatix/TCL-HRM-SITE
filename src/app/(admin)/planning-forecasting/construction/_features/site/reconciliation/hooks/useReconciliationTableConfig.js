import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { formatAmount } from '@/utils/numberFormatter'

export const useReconciliationTableConfig = ({
  onEdit,
  onDelete,
  onHistory,
  onView,
  optionMaps,
}) => {
  const columns = useMemo(() => [
    {
      key: 'item_ref',
      label: 'Item / BOQ Line',
      underlineOnHover: true,
      whiteSpace: 'normal',
      render: (v, r) => optionMaps.item?.[v] || r.item_display || r.boq_code || v || '—',
    },
    {
      key: 'theoretical_qty',
      label: 'Theoretical',
      align: 'end',
      render: (v) => (v != null ? Number(v).toFixed(3) : '0.000'),
    },
    {
      key: 'issued_qty',
      label: 'Issued',
      align: 'end',
      render: (v) => (v != null ? Number(v).toFixed(3) : '0.000'),
    },
    {
      key: 'consumed_qty',
      label: 'Consumed',
      align: 'end',
      render: (v) => (v != null ? Number(v).toFixed(3) : '0.000'),
    },
    {
      key: 'wastage_qty',
      label: 'Wastage',
      align: 'end',
      render: (v) => (v != null ? Number(v).toFixed(3) : '0.000'),
    },
    {
      key: 'wastage_pct',
      label: 'Wastage %',
      align: 'center',
      render: (v) => {
        const val = Number(v) || 0
        return (
          <Badge
            bg={
              val > 5
                ? 'danger'
                : val > 2
                  ? 'warning'
                  : 'success'
            }
          >
            {v ?? '0.00'}%
          </Badge>
        )
      },
    },
    {
      key: 'wastage_value',
      label: 'Wastage Value',
      align: 'end',
      render: (val) => (val != null ? formatAmount(val) : '—'),
    },
  ], [optionMaps])

  const actions = useMemo(() => [
    {
      key: 'view',
      onClick: onView,
    },
    {
      key: 'edit',
      onClick: onEdit,
    },
    {
      key: 'delete',
      onClick: onDelete,
    },
    {
      key: 'history',
      onClick: onHistory,
    },
  ], [onEdit, onDelete, onHistory, onView])

  return {
    columns,
    actions,
  }
}

export default useReconciliationTableConfig
