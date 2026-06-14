import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { STATUS_COLORS } from '../utils/helper'

export const useBankAccountTableConfig = ({ openEdit, onViewDetails, onChangeStatus, uiPermissions }) => {
  const columns = useMemo(
    () => [
      {
        key: 'account_name',
        label: 'Account',
        underlineOnHover: true,
        render: (v, r) => (
          <span role="button" onClick={() => openEdit(r)} className="fw-semibold">
            {v || r.account_number}
          </span>
        ),
      },
      { key: 'account_number', label: 'Number', render: (v) => <small className="text-muted">{v}</small> },
      { key: 'bank_name', label: 'Bank', render: (v) => v || '—' },
      { key: 'account_type_display', label: 'Type', render: (v) => <small>{v || '—'}</small> },
      { key: 'currency_code', label: 'Currency', render: (v) => v || '—' },
      { key: 'status', label: 'Status', render: (v) => <Badge bg={STATUS_COLORS[v] ?? 'secondary'}>{v}</Badge> },
    ],
    [openEdit],
  )

  const actions = useMemo(
    () =>
      [
        {
          key: 'details',
          label: 'GL Balance & History',
          icon: 'solar:eye-broken',
          variant: 'soft-secondary',
          onClick: onViewDetails,
        },
        {
          key: 'status',
          label: 'Change Status',
          icon: 'solar:shield-keyhole-broken',
          variant: 'soft-info',
          visible: uiPermissions.canUpdate,
          onClick: onChangeStatus,
        },
        {
          key: 'edit',
          label: 'Edit Account',
          icon: 'solar:pen-2-broken',
          variant: 'soft-warning',
          visible: uiPermissions.canUpdate,
          onClick: openEdit,
        },
      ].filter((a) => a.visible !== false),
    [uiPermissions, openEdit, onViewDetails, onChangeStatus],
  )

  return { columns, actions }
}
