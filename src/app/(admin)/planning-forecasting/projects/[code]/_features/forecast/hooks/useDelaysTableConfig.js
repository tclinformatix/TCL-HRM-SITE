'use client'

import React, { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import StatusBadge from '@/components/planning/StatusBadge'
import formatDate from '@/utils/formatDate'

export const useDelaysTableConfig = ({ can, edit, remove, tasks = [], onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'task_name',
        label: 'Task',
        underlineOnHover: true,
        render: (val, row) => {
          const name = val || tasks.find((t) => t.id === row.task)?.task_name || '—'
          return <span className="fw-medium text-dark">{name}</span>
        },
      },
      {
        key: 'delay_type',
        label: 'Type',
        render: (val) => <span className="text-capitalize">{(val || '').replace(/_/g, ' ')}</span>,
      },
      {
        key: 'start_date',
        label: 'Start Date',
        align: 'center',
        render: (val) => <span className="small">{val ? formatDate(val) : '—'}</span>,
      },
      {
        key: 'expected_days',
        label: 'Expected Days',
        align: 'center',
        render: (val) => <span>{val ?? '—'}</span>,
      },
      {
        key: 'actual_days',
        label: 'Actual Days',
        align: 'center',
        render: (val) => <span>{val ?? '—'}</span>,
      },
      {
        key: 'impact_on_critical',
        label: 'Critical',
        align: 'center',
        render: (val) => (val ? <Badge bg="danger">Yes</Badge> : '—'),
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        render: (val) => <StatusBadge value={val} />,
      },
    ],
    [tasks]
  )

  const actions = useMemo(
    () => [
      {
        key: 'edit',
        onClick: edit,
      },
      {
        key: 'delete',
        onClick: remove,
      },
      {
        key: 'history',
        onClick: onHistory,
      },
    ],
    [edit, remove, onHistory]
  )

  return { columns, actions }
}

export default useDelaysTableConfig
