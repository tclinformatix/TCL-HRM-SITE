import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { STATUS_COLORS } from '../utils/helper'

export const useBankTableConfig = ({ openEdit, onManageBranches }) => {
  const columns = useMemo(
    () => [
      {
        key: 'name',
        label: 'Bank',
        underlineOnHover: true,
        render: (v) => (
          <span className="fw-semibold">
            {v || '—'}
          </span>
        ),
      },
      { key: 'short_name', label: 'Short Name', render: (v) => v || '—' },
      { key: 'swift_code', label: 'SWIFT', render: (v) => <small className="text-muted">{v || '—'}</small> },
      { key: 'country', label: 'Country', render: (v) => v || '—' },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        render: (v) => (
          <Badge bg={STATUS_COLORS[v] ?? 'secondary'} className="text-capitalize fw-semibold">
            {String(v || '').toLowerCase()}
          </Badge>
        ),
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View Branches',
        onClick: onManageBranches,
      },
      {
        key: 'edit',
        onClick: openEdit,
      },
    ],
    [openEdit, onManageBranches],
  )

  return { columns, actions }
}
