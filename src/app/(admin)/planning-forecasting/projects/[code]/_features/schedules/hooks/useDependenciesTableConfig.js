import React, { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

export const useDependenciesTableConfig = ({
  isLocked,
  can = {},
  deleteDependency,
  onHistory,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'predecessor_name',
        label: 'Predecessor',
        underlineOnHover: true,
      },
      {
        key: 'dependency_type',
        label: 'Type',
        render: (val) => (
          <Badge bg="light" className="text-dark border">
            {val}
          </Badge>
        ),
      },
      {
        key: 'successor_name',
        label: 'Successor',
      },
      {
        key: 'lag_days',
        label: 'Lag',
        render: (val) => <span>{val || 0}d</span>,
      },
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

  return {
 columns,
actions 
}
}
