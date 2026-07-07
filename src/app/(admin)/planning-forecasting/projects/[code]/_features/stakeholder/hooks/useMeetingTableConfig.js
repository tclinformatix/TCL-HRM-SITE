'use client'

import React, { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import StatusBadge from '@/components/planning/StatusBadge'
import formatDate from '@/utils/formatDate'

export const useMeetingTableConfig = ({ can, onView, onEdit, onDelete, onHistory, onActionItems }) => {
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
        label: 'View',
        icon: 'solar:eye-broken',
        variant: 'soft-primary',
        visible: can?.view,
        onClick: onView
      },
      {
        key: 'actionItems',
        label: 'Action items',
        icon: 'solar:checklist-broken',
        variant: 'soft-primary',
        visible: true,
        onClick: onActionItems
      },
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
    [can?.view, can?.update, can?.delete, can?.auditView, onView, onEdit, onDelete, onHistory, onActionItems]
  )

  return { columns, actions }
}

export default useMeetingTableConfig
