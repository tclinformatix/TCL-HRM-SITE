import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

export const useItemCategoryTableConfig = ({ can, onView, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'code',
        label: 'Code',
        underlineOnHover: true,
        render: (value) => <span className="fw-semibold text-dark font-monospace">{value || '—'}</span>,
      },
      {
        key: 'name',
        label: 'Name',
        render: (value) => <span className="text-dark fw-medium">{value || '—'}</span>,
      },
      {
        key: 'parent_name',
        label: 'Parent Category',
        render: (value) => value || '—',
      },
      {
        key: 'valuation_method_display',
        label: 'Valuation Method',
        render: (value) => value || '—',
      },
      {
        key: 'inventory_account_name',
        label: 'Inventory Account',
        render: (value) => value || '—',
      },
      {
        key: 'cogs_account_name',
        label: 'COGS Account',
        render: (value) => value || '—',
      },
      {
        key: 'adjustment_account_name',
        label: 'Adjustment Account',
        render: (value) => value || '—',
      },
      {
        key: 'category_priority',
        label: 'Priority',
        align: 'center',
        render: (value) => (
          <Badge bg="light" className="text-dark border border-light-subtle rounded-pill font-monospace fs-12 px-2.5 py-1">
            {value ?? 0}
          </Badge>
        ),
      },
      {
        key: 'is_active',
        label: 'Status',
        align: 'center',
        render: (value) => (
          <Badge bg={value ? 'success' : 'secondary'} className="fw-semibold">
            {value ? 'Active' : 'Inactive'}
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
        label: 'View / Edit',
        icon: 'solar:pen-2-broken',
        variant: 'soft-info',
        onClick: onView,
      },
      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: () => can.auditView,
        onClick: onHistory,
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: () => can.delete,
        onClick: onDelete,
      },
    ],
    [can.delete, can.auditView, onView, onDelete, onHistory],
  )

  return { columns, actions }
}
