import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { STATUS_COLORS } from '../utils/helper'

export const useBankTableConfig = ({ openEdit, onManageBranches, uiPermissions }) => {
  const columns = useMemo(
    () => [
      {
        key: 'name',
        label: 'Bank',
        underlineOnHover: true,
        render: (v, r) => (
          <span role="button" onClick={() => openEdit(r)} className="fw-semibold">
            {v || '—'}
          </span>
        ),
      },
      { key: 'short_name', label: 'Short Name', render: (v) => v || '—' },
      { key: 'swift_code', label: 'SWIFT', render: (v) => <small className="text-muted">{v || '—'}</small> },
      { key: 'country', label: 'Country', render: (v) => v || '—' },
      { key: 'status', label: 'Status', render: (v) => <Badge bg={STATUS_COLORS[v] ?? 'secondary'}>{v}</Badge> },
    ],
    [openEdit],
  )

  const actions = useMemo(
    () =>
      [
        {
          key: 'edit',
          label: 'Edit Bank',
          icon: 'solar:pen-2-broken',
          variant: 'soft-warning',
          visible: uiPermissions.canUpdate,
          onClick: openEdit,
        },
        {
          key: 'branches',
          label: 'Manage Branches',
          icon: 'solar:map-point-broken',
          variant: 'soft-secondary',
          onClick: onManageBranches,
        },
      ].filter((a) => a.visible !== false),
    [uiPermissions, openEdit, onManageBranches],
  )

  return { columns, actions }
}
