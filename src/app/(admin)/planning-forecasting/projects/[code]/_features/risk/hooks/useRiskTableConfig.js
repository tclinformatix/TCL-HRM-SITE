'use client'

import React, { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import StatusBadge from '@/components/planning/StatusBadge'

const scoreVariant = (s) => (s >= 15 ? 'danger' : s >= 8 ? 'warning' : s > 0 ? 'success' : 'secondary')

export const useRiskTableConfig = ({ can, onView, onAssess, onResponses, onEdit, onClose, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'risk_ref',
        label: 'Ref',
        underlineOnHover: true,
        render: (val) => <span className="font-monospace small text-dark">{val || '—'}</span>,
      },
      {
        key: 'title',
        label: 'Title',
        render: (val) => <span className="fw-medium text-dark">{val || '—'}</span>,
      },
      {
        key: 'risk_type',
        label: 'Type',
        render: (val) => (
          <Badge bg={val === 'opportunity' ? 'success' : 'danger'} className="text-capitalize">
            {val || '—'}
          </Badge>
        ),
      },
      {
        key: 'probability_level',
        label: 'P×I',
        render: (_, row) => (
          <span>
            {row.probability_level}×{row.impact_level}
          </span>
        ),
      },
      {
        key: 'inherent_score',
        label: 'Score',
        align: 'center',
        render: (val, row) => {
          const score = val != null ? Number(val) : (row.probability_level * row.impact_level)
          return <Badge bg={scoreVariant(score)}>{score}</Badge>
        },
      },
      {
        key: 'response_strategy',
        label: 'Strategy',
        render: (val) => <span className="text-capitalize">{val || '—'}</span>,
      },
      {
        key: 'status',
        label: 'Status',
        render: (val) => <StatusBadge value={val} />,
      },
    ],
    []
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        onClick: onView,
      },
      {
        key: 'assess',
        onClick: onAssess,
      },
      {
        key: 'close',
        visible: (row) => can?.update && row?.status !== 'closed',
        onClick: onClose,
      },
      {
        key: 'delete',
        onClick: onDelete,
      },
      {
        key: 'history',
        onClick: onHistory,
      },
    ],
    [can?.update, onView, onAssess, onClose, onDelete, onHistory]
  )

  return { columns, actions }
}

export default useRiskTableConfig
