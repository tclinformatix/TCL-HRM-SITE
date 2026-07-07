'use client'

import React, { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

const QUAD_LABEL = {
  manage_closely: 'Manage Closely',
  keep_satisfied: 'Keep Satisfied',
  keep_informed: 'Keep Informed',
  monitor: 'Monitor'
}

export const useStakeholderTableConfig = ({ can, onEdit, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'display_name',
        label: 'Name',
        underlineOnHover: true,
        render: (val, row) => (
          <span className="fw-medium text-dark">
            {val || row.external_name || row.employee_name || '—'}
          </span>
        )
      },
      {
        key: 'role',
        label: 'Role',
        render: (val) => <span className="text-capitalize">{(val || '').replace(/_/g, ' ')}</span>
      },
      {
        key: 'stakeholder_kind',
        label: 'Kind',
        render: (val) => <span className="text-capitalize">{val || '—'}</span>
      },
      {
        key: 'influence',
        label: 'Influence/Interest',
        render: (_, row) => (
          <span className="text-capitalize">
            {row.influence || 'low'} / {row.interest || 'low'}
          </span>
        )
      },
      {
        key: 'quadrant',
        label: 'Quadrant',
        render: (val) => (
          <Badge bg="info" className="text-capitalize">
            {QUAD_LABEL[val] || val || '—'}
          </Badge>
        )
      },
      {
        key: 'sentiment',
        label: 'Sentiment',
        render: (val) => (
          <Badge
            bg={val === 'positive' ? 'success' : val === 'negative' ? 'danger' : 'secondary'}
            className="text-capitalize"
          >
            {val || '—'}
          </Badge>
        )
      }
    ],
    []
  )

  const actions = useMemo(
    () => [
      {
        key: 'edit',
        label: 'Edit',
        icon: 'solar:pen-2-broken',
        variant: 'soft-secondary',
        visible: can?.update,
        onClick: onEdit
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: can?.delete,
        onClick: onDelete
      },
      {
        key: 'history',
        label: 'History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: can?.auditView,
        onClick: onHistory
      }
    ],
    [can?.update, can?.delete, can?.auditView, onEdit, onDelete, onHistory]
  )

  return { columns, actions }
}

export default useStakeholderTableConfig
