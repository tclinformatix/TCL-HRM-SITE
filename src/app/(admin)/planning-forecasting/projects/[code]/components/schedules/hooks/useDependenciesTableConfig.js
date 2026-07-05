import React, { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

export const useDependenciesTableConfig = ({
  isLocked,
  canUpdate,
  canAuditView,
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
    () => {
      const list = []
      if (!isLocked) {
        if (canUpdate) {
          list.push({
            key: 'delete',
            icon: 'solar:trash-bin-trash-broken',
            variant: 'soft-danger',
            title: 'Delete',
            visible: true,
            onClick: (d) => deleteDependency(d),
          })
        }
      }
      if (canAuditView) {
        list.push({
          key: 'history',
          icon: 'solar:history-broken',
          variant: 'soft-secondary',
          title: 'View History',
          visible: true,
          onClick: (d) => onHistory(d),
        })
      }
      return list
    },
    [isLocked, canUpdate, canAuditView, deleteDependency, onHistory]
  )

  return { columns, actions }
}
