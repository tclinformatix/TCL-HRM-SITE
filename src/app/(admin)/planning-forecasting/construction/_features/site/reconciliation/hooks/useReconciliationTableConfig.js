import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import {
  defineColumn,
  makeCurrencyColumn,
  makeQuantityColumn,
} from '@/core'

export const useReconciliationTableConfig = ({
  onEdit,
  onDelete,
  onHistory,
  onView,
  optionMaps,
}) => {
  const columns = useMemo(() => [
    defineColumn({
      key: 'item_ref',
      label: 'Item / BOQ Line',
      underlineOnHover: true,
      whiteSpace: 'normal',
      render: (v, r) => optionMaps.item?.[v] || r.item_display || r.boq_code || v || '—',
    }),
    makeQuantityColumn({
      key: 'theoretical_qty',
      label: 'Theoretical',
      decimals: 3,
      nullDisplay: '0.000',
      weight: 'normal',
    }),
    makeQuantityColumn({
      key: 'issued_qty',
      label: 'Issued',
      decimals: 3,
      nullDisplay: '0.000',
      weight: 'normal',
    }),
    makeQuantityColumn({
      key: 'consumed_qty',
      label: 'Consumed',
      decimals: 3,
      nullDisplay: '0.000',
      weight: 'normal',
    }),
    makeQuantityColumn({
      key: 'wastage_qty',
      label: 'Wastage',
      decimals: 3,
      nullDisplay: '0.000',
      weight: 'normal',
    }),
    defineColumn({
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
    }),
    makeCurrencyColumn({
      key: 'wastage_value',
      label: 'Wastage Value',
      symbol: '',
      allowNegative: true,
      weight: 'normal',
    }),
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
