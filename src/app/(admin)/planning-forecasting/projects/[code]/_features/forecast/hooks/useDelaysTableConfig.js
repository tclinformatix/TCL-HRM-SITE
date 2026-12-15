'use client'

import React, { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import {
  defineColumn,
  makeDateColumn,
  makeQuantityColumn,
} from '@/core'

export const useDelaysTableConfig = ({ can, edit, remove, tasks = [], onHistory }) => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'task_name',
        label: 'Task',
        underlineOnHover: true,
        render: (val, row) => {
          const name = val || tasks.find((t) => t.id === row.task)?.task_name || '—'
          return <span className="fw-medium text-dark">{name}</span>
        },
      }),
      defineColumn({
        key: 'delay_type',
        label: 'Type',
        render: (val) => <span className="text-capitalize">{(val || '').replace(/_/g, ' ')}</span>,
      }),
      makeDateColumn({
        key: 'start_date',
        label: 'Start Date',
        align: 'center',
        tone: 'default',
      }),
      makeQuantityColumn({
        key: 'expected_days',
        label: 'Expected Days',
        align: 'center',
        decimals: 0,
        weight: 'normal',
      }),
      makeQuantityColumn({
        key: 'actual_days',
        label: 'Actual Days',
        align: 'center',
        decimals: 0,
        weight: 'normal',
      }),
      defineColumn({
        key: 'impact_on_critical',
        label: 'Critical',
        align: 'center',
        render: (val) => (val ? <Badge bg="danger">Yes</Badge> : '—'),
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        align: 'center',
      }),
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
