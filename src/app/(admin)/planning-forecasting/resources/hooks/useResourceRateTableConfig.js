import { useMemo } from 'react'
import { formatCeil3Decimals, formatDateText } from '@/core'

export const useResourceRateTableConfig = ({ onEdit, onDelete, onHistory } = {}) => {
  const columns = useMemo(
    () => [
      {
        key: 'rate_type',
        label: 'Type',
        underlineOnHover: true,
        render: (v) => (
          <span className="text-capitalize text-dark fs-13">
            {(v || '').replace(/_/g, ' ') || '—'}
          </span>
        ),
      },
      {
        key: 'hourly_rate',
        label: 'Hourly',
        align: 'end',
        render: (v) => (
          <span className="font-monospace text-dark fs-13">
            {v != null ? formatCeil3Decimals(v) : '—'}
          </span>
        ),
      },
      {
        key: 'daily_rate',
        label: 'Daily',
        align: 'end',
        render: (v) => (
          <span className="font-monospace text-dark fs-13">
            {v != null ? formatCeil3Decimals(v) : '—'}
          </span>
        ),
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
        render: (_, r) => (
          <span className="small text-muted fs-12">
            {r.effective_from ? formatDateText(r.effective_from) : '—'}
            {r.effective_to ? ` → ${formatDateText(r.effective_to)}` : ''}
          </span>
        ),
      },
    ],
    []
  )

  const actions = useMemo(
    () => [
      ...(onEdit ? [{ key: 'edit', onClick: onEdit }] : []),
      ...(onDelete ? [{ key: 'delete', onClick: onDelete }] : []),
      ...(onHistory ? [{ key: 'history', onClick: onHistory }] : []),
    ],
    [onEdit, onDelete, onHistory]
  )

  return { columns, actions }
}

export default useResourceRateTableConfig
