import { useMemo } from 'react'
import formatDate from '@/utils/formatDate'
import { formatCeil3Decimals } from '@/utils/numberFormatter'

export const useResourceRateTableConfig = ({ can, onEdit, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'rate_type',
        label: 'Type',
        underlineOnHover: true,
        render: (v) => <span className="text-capitalize text-dark fs-13">{(v || '').replace('_', ' ')}</span>,
      },
      {
        key: 'hourly_rate',
        label: 'Hourly',
        align: 'end',
        render: (v) => <span className="font-monospace text-dark fs-13">{v != null ? formatCeil3Decimals(v) : '—'}</span>,
      },
      {
        key: 'daily_rate',
        label: 'Daily',
        align: 'end',
        render: (v) => <span className="font-monospace text-dark fs-13">{v != null ? formatCeil3Decimals(v) : '—'}</span>,
      },
      {
        key: 'cost_basis',
        label: 'Basis',
        render: (v) => <span className="text-capitalize text-dark fs-13">{v || '—'}</span>,
      },
      {
        key: 'currency',
        label: 'Currency',
        render: (v) => <span className="text-dark fs-13">{v || '—'}</span>,
      },
      {
        key: 'effective',
        label: 'Effective',
        align: 'center',
        render: (v, r) => (
          <span className="small text-muted fs-12">
            {r.effective_from ? formatDate(r.effective_from) : '—'}
            {r.effective_to ? ` → ${formatDate(r.effective_to)}` : ''}
          </span>
        ),
      },
    ],
    []
  )

  const actions = useMemo(
    () => [
      {
        key: 'edit',
        label: 'Edit',
        icon: 'solar:pen-2-broken',
        variant: 'soft-warning',
        visible: () => can.update,
        onClick: onEdit,
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: () => can.update,
        onClick: onDelete,
      },
      {
        key: 'history',
        label: 'History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: () => can.auditView ?? true,
        onClick: onHistory,
      },
    ],
    [can.update, can.auditView, onEdit, onDelete, onHistory]
  )

  return { columns, actions }
}

export default useResourceRateTableConfig
