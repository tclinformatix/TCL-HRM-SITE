'use client'

import React, { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import StatusBadge from '@/components/planning/StatusBadge'
import formatDate from '@/utils/formatDate'

export const useMeetingTableConfig = ({ can, onView, onEdit, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'title',
        label: 'Title',
        underlineOnHover: true,
        render: (val, row) => (
          <span className="fw-medium text-dark cursor-pointer" onClick={() => onView?.(row)}>
            {val || '—'}
          </span>
        )
      },
      {
        key: 'meeting_type',
        label: 'Type',
        render: (val) => <span className="text-capitalize">{(val || '').replace(/_/g, ' ')}</span>
      },
      {
        key: 'scheduled_at',
        label: 'When',
        render: (val) => <span>{val ? formatDate(val) : '—'}</span>
      },
      {
        key: 'action_item_count',
        label: 'Action Items',
        render: (val) => (
          <Badge bg="light" className="text-dark border">
            {val ?? 0} items
          </Badge>
        )
      },
      {
        key: 'status',
        label: 'Status',
        render: (val) => <StatusBadge value={val} />
      }
    ],
    [onView]
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        onClick: onView
      },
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
    [onView, onEdit, onDelete, onHistory]
  )

  return { columns, actions }
}

export default useMeetingTableConfig
