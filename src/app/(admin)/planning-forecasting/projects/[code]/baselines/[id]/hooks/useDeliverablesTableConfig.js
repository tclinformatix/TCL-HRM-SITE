import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import formatDate from '@/utils/formatDate'

export const useDeliverablesTableConfig = ({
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
      key: 'deliverable_type',
      label: 'Type',
      render: (v) => (
        <Badge bg="light" className="text-dark border text-capitalize">
          {v}
        </Badge>
      ),
    },
    {
      key: 'due_date',
      label: 'Due',
      align: 'center',
      render: (v) => (v ? formatDate(v) : '—'),
    },
    {
      key: 'status',
      label: 'Status',
      align: 'center',
      render: (v) => (
        <span className="badge bg-light border text-dark text-capitalize">{v}</span>
      ),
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
      visible: () => isDraft && can.update,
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
  ], [can.auditView, can.update, isDraft, acting, onHistory, onEdit, onDelete])

  return { columns, actions }
}

export default useDeliverablesTableConfig
