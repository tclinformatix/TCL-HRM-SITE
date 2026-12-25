import { useMemo } from 'react'
import StatusBadge from '@/components/planning/StatusBadge'
import {
  defineColumn,
  makeCurrencyColumn,
  makeTextColumn,
} from '@/core'

export const useContractTableConfig = ({ onViewDetails, onDelete, onHistory, staticUtils }) => {
  const columns = useMemo(() => [
    defineColumn({
      key: 'contract_no',
      label: 'Contract No',
      underlineOnHover: true,
      whiteSpace: 'normal',
      render: (v) => <span className="fw-medium font-monospace fs-13">{v || '—'}</span>,
    }),
    makeTextColumn({
      key: 'title',
      label: 'Title',
      whiteSpace: 'normal',
    }),
    makeTextColumn({
      key: 'client_name',
      label: 'Client',
    }),
    makeCurrencyColumn({
      key: 'contract_value',
      label: 'Value',
      symbol: '',
      currencyKey: 'currency_code',
      allowNegative: true,
      weight: 'normal',
    }),
    defineColumn({
      key: 'status',
      label: 'Status',
      align: 'center',
      render: (v, r) => <StatusBadge value={v} status_display={staticUtils.status[v] || r.status_display} />,
    }),
  ], [staticUtils])

  const actions = useMemo(() => [
    {
      key: 'view',
      onClick: onViewDetails,
    },
    {
      key: 'delete',
      onClick: onDelete,
    },
    {
      key: 'history',
      onClick: onHistory,
    },
  ], [onViewDetails, onDelete, onHistory])

  return {
    columns,
    actions,
  }
}

export default useContractTableConfig
