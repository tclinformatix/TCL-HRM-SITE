import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import formatDate from '@/utils/formatDate'
import StatusBadge from '@/components/planning/StatusBadge'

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
      render: (v) => <StatusBadge value={v} />,
    },
  ], [])

  const actions = useMemo(() => [
    {
      key: 'edit',
      visible: isDraft && can.update,
      onClick: onEdit,
    },
    {
      key: 'delete',
      visible: isDraft && can.update,
      loading: acting,
      onClick: onDelete,
    },
    {
      key: 'history',
      onClick: onHistory,
    },
  ], [can.update, isDraft, acting, onHistory, onEdit, onDelete])

  return { columns, actions }
}

export default useDeliverablesTableConfig
