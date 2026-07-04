import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

export const useScopeItemsTableConfig = ({
  can = {},
  isDraft = false,
  acting = false,
  onHistory,
  onEdit,
  onDelete,
}) => {
  const columns = useMemo(() => [
    {
      key: 'code',
      label: 'Code',
      render: (v) => <span className="font-monospace small">{v || '—'}</span>,
    },
    {
      key: 'name',
      label: 'Name',
      render: (v) => <span className="fw-medium text-dark">{v}</span>,
    },
    {
      key: 'inclusion',
      label: 'Inclusion',
      render: (v) => (
        <Badge
          bg={
            v === 'in_scope'
              ? 'success'
              : v === 'out_of_scope' || v === 'exclusion'
              ? 'secondary'
              : 'info'
          }
          className="text-capitalize"
        >
          {String(v || '').replace(/_/g, ' ')}
        </Badge>
      ),
    },
    {
      key: 'estimated_effort_hours',
      label: 'Effort (h)',
      align: 'center',
      render: (v) => <span className="font-monospace">{v ?? '—'}</span>,
    },
  ], [])

  const actions = useMemo(() => [
    {
      key: 'edit',
      title: 'Edit',
      icon: 'solar:pen-2-broken',
      variant: 'soft-secondary',
      visible: () => isDraft && can.update,
      onClick: onEdit,
    },
    {
      key: 'delete',
      title: 'Delete',
      icon: 'solar:trash-bin-trash-broken',
      variant: 'soft-danger',
      visible: () => isDraft && can.delete,
      loading: acting,
      onClick: onDelete,
    },
    {
      key: 'history',
      title: 'View history',
      icon: 'solar:history-broken',
      variant: 'soft-secondary',
      visible: () => can.auditView,
      onClick: onHistory,
    },
  ], [can.auditView, can.update, can.delete, isDraft, acting, onHistory, onEdit, onDelete])

  return { columns, actions }
}

export default useScopeItemsTableConfig
