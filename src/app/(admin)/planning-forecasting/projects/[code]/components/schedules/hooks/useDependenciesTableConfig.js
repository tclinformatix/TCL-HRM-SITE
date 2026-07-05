import React, { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

export const useDependenciesTableConfig = ({
  isLocked,
  canUpdate,
  deleteDependency,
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
    () => {
      if (isLocked) return []
      return [
        {
          key: 'delete',
          icon: 'solar:trash-bin-trash-broken',
          variant: 'soft-danger',
          title: 'Delete',
          visible: canUpdate,
          onClick: (d) => deleteDependency(d),
        },
      ]
    },
    [isLocked, canUpdate, deleteDependency]
  )

  return { columns, actions }
}
