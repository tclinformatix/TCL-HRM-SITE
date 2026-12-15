import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import {
  defineColumn,
  makeDateColumn,
  makeTextColumn,
} from '@/core'

export const useDeliverablesTableConfig = ({
  can = {},
  isDraft = false,
  acting = false,
  onHistory,
  onEdit,
  onDelete,
}) => {
  const columns = useMemo(() => [
    defineColumn({
      key: 'code',
      label: 'Code',
      render: (v) => <span className="font-monospace small">{v || '—'}</span>,
    }),
    makeTextColumn({
      key: 'name',
      label: 'Name',
      weight: 'medium',
    }),
    defineColumn({
      key: 'deliverable_type',
      label: 'Type',
      render: (v) => (
        <Badge bg="light" className="text-dark border text-capitalize">
          {v}
        </Badge>
      ),
    }),
    makeDateColumn({
      key: 'due_date',
      label: 'Due',
      align: 'center',
      tone: 'default',
    }),
    defineColumn({
      key: 'status',
      label: 'Status',
      align: 'center',
    }),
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
