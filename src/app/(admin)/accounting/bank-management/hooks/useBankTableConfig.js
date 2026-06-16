import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { STATUS_COLORS } from '../utils/helper'

export const useBankTableConfig = ({ openEdit, onManageBranches, openHistory, uiPermissions }) => {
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
    () =>
      [
        {
          key: 'view',
          label: 'View Branches',
          icon: 'solar:eye-broken',
          variant: 'soft-info',
          onClick: onManageBranches,
        },
        {
          key: 'edit',
          label: 'Edit Bank',
          icon: 'solar:pen-2-broken',
          variant: 'soft-warning',
          visible: uiPermissions.canUpdate,
          onClick: openEdit,
        },
        {
          key: 'history',
          label: 'History',
          icon: 'solar:history-broken',
          variant: 'soft-secondary',
          visible: uiPermissions.canAuditView,
          onClick: openHistory,
        },
      ].filter((a) => a.visible !== false),
    [uiPermissions, openEdit, onManageBranches, openHistory],
  )

  return { columns, actions }
}
