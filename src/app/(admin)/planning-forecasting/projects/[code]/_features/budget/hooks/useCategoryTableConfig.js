import React, { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

export const useCategoryTableConfig = ({
  canUpdate,
  canDelete,
  canAuditView,
  accountOptions,
  onEdit,
  onDelete,
  onHistory,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'name',
        label: 'Name',
        underlineOnHover:true,
        render: (val) => <span className="fw-medium text-dark">{val}</span>,
      },
      {
        key: 'code',
        label: 'Code',
        render: (val) => (val ? <span className="font-monospace small">{val}</span> : '—'),
      },
      {
        key: 'cost_nature',
        label: 'Cost Nature',
        render: (val) => <span className="text-uppercase small">{val}</span>,
      },
      {
        key: 'parent_name',
        label: 'Parent',
      },
      {
        key: 'default_gl_account',
        label: 'Default GL Account',
        render: (val, row) => {
          if (row.default_gl_account_name) return row.default_gl_account_name
          if (!val) return '—'
          return accountOptions.find((o) => o.value === String(val))?.label || val || '—'
        },
      },
      {
        key: 'is_active',
        label: 'Status',
        align: 'center',
        render: (val) => (
          <Badge bg={val ? 'success' : 'secondary'}>
            {val ? 'Active' : 'Inactive'}
          </Badge>
        ),
      },
    ],
    [accountOptions]
  )

  const actions = useMemo(
    () => [
      {
        key: 'edit',
        label: 'Edit',
        icon: 'solar:pen-2-broken',
        variant: 'soft-primary',
        visible: canUpdate,
        onClick: onEdit,
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: canDelete,
        onClick: onDelete,
      },
      {
        key: 'history',
        label: 'History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: canAuditView,
        onClick: onHistory,
      },
    ],
    [canUpdate, canDelete, canAuditView, onEdit, onDelete, onHistory]
  )

  return { columns, actions }
}

export default useCategoryTableConfig
