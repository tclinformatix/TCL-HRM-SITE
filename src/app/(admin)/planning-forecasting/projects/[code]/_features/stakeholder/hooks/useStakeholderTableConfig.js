'use client'

import React, { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { defineColumn, makeTextColumn } from '@/core'

const QUAD_LABEL = {
  manage_closely: 'Manage Closely',
  keep_satisfied: 'Keep Satisfied',
  keep_informed: 'Keep Informed',
  monitor: 'Monitor'
}

export const useStakeholderTableConfig = ({ can, onEdit, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      makeTextColumn({
        key: 'display_name',
        label: 'Name',
        weight: 'medium',
        fallbackKeys: ['external_name', 'employee_name'],
        underlineOnHover: true,
      }),
      defineColumn({
        key: 'role',
        label: 'Role',
        render: (val) => <span className="text-capitalize">{(val || '').replace(/_/g, ' ')}</span>
      }),
      defineColumn({
        key: 'stakeholder_kind',
        label: 'Kind',
        render: (val) => <span className="text-capitalize">{val || '—'}</span>
      }),
      defineColumn({
        key: 'influence',
        label: 'Influence/Interest',
        render: (_, row) => (
          <span className="text-capitalize">
            {row.influence || 'low'} / {row.interest || 'low'}
          </span>
        )
      }),
      defineColumn({
        key: 'quadrant',
        label: 'Quadrant',
        render: (val) => (
          <Badge bg="info" className="text-capitalize">
            {QUAD_LABEL[val] || val || '—'}
          </Badge>
        )
      }),
      defineColumn({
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
      })
    ],
    []
  )

  const actions = useMemo(
    () => [
      {
        key: 'edit',
        onClick: onEdit
      },
      {
        key: 'delete',
        onClick: onDelete
      },
      {
        key: 'history',
        onClick: onHistory
      }
    ],
    [onEdit, onDelete, onHistory]
  )

  return { columns, actions }
}

export default useStakeholderTableConfig
