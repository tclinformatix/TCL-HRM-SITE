import React, { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { defineColumn } from '@/core'

export const useDependenciesTableConfig = ({
  isLocked,
  can = {},
  deleteDependency,
  onHistory,
}) => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'predecessor_name',
        label: 'Predecessor',
        underlineOnHover: true,
      }),
      defineColumn({
        key: 'dependency_type',
        label: 'Type',
        render: (val) => (
          <Badge bg="light" className="text-dark border">
            {val}
          </Badge>
        ),
      }),
      defineColumn({
        key: 'successor_name',
        label: 'Successor',
      }),
      defineColumn({
        key: 'lag_days',
        label: 'Lag',
        render: (val) => <span>{val || 0}d</span>,
      }),
    ],
    []
  )

  const actions = useMemo(
    () => [
      {
        key: 'delete',
        visible: !isLocked,
        onClick: deleteDependency,
      },
      {
        key: 'history',
        onClick: onHistory,
      },
    ],
    [isLocked, deleteDependency, onHistory]
  )

  return { columns, actions }
}
