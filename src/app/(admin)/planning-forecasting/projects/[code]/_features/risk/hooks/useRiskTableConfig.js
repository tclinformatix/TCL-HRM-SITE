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
        label: 'View',
        icon: 'solar:eye-broken',
        variant: 'soft-primary',
        visible: can?.view,
        onClick: onView,
      },
      {
        key: 'assess',
        label: 'Assess',
        icon: 'solar:tuning-square-broken',
        variant: 'soft-info',
        visible: can?.update,
        onClick: onAssess,
      },
      {
        key: 'responses',
        label: 'Responses',
        icon: 'solar:shield-check-broken',
        variant: 'soft-primary',
        visible: can?.update,
        onClick: onResponses,
      },
      // {
      //   key: 'edit',
      //   label: 'Edit',
      //   icon: 'solar:pen-2-broken',
      //   variant: 'soft-secondary',
      //   visible: can?.update,
      //   onClick: onEdit,
      // },
      {
        key: 'close',
        label: 'Close',
        icon: 'solar:check-circle-broken',
        variant: 'soft-success',
        visible: (row) => can?.update && row?.status !== 'closed',
        onClick: onClose,
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: can?.delete,
        onClick: onDelete,
      },
      {
        key: 'history',
        label: 'History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: can?.auditView,
        onClick: onHistory,
      },
    ],
    [can?.view, can?.update, can?.delete, can?.auditView, onView, onAssess, onResponses, onEdit, onClose, onDelete, onHistory]
  )

  return { columns, actions }
}

export default useRiskTableConfig
