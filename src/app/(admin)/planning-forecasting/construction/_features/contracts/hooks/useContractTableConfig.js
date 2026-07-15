import { useMemo } from 'react'
import { formatAmount } from '@/utils/numberFormatter'
import StatusBadge from '@/components/planning/StatusBadge'

export const useContractTableConfig = ({ onViewDetails, onDelete, onHistory, staticUtils }) => {
  const columns = useMemo(() => [
    {
      key: 'contract_no',
      label: 'Contract No',
      underlineOnHover: true,
      whiteSpace: 'normal',
      render: (v) => <span className="fw-medium font-monospace fs-13">{v || '—'}</span>,
    },
    {
      key: 'title',
      label: 'Title',
      whiteSpace: 'normal',
      render: (v) => v || '—',
    },
    {
      key: 'client_name',
      label: 'Client',
      render: (v) => v || '—',
    },
    {
      key: 'contract_value',
      label: 'Value',
      align: 'end',
      render: (v, r) => (v != null ? `${formatAmount(v)} ${r.currency_code || ''}` : '—'),
    },
    {
      key: 'status',
      label: 'Status',
      align: 'center',
      render: (v, r) => <StatusBadge value={v} status_display={staticUtils.status[v] || r.status_display} />,
    },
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
