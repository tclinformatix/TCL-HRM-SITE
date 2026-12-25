'use client'

import React, { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { defineColumn, formatAmount } from '@/core'

const sevColor = (s) => {
  const low = s?.toLowerCase()
  if (['critical', 'blocker', 'high'].includes(low)) return 'danger'
  if (['major', 'medium'].includes(low)) return 'warning'
  if (['minor', 'cosmetic'].includes(low)) return 'primary'
  return 'secondary'
}

export const useNcrTableConfig = ({ can, utilsData, onView, onHistory, onDisposition, onClose, onDelete }) => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'ncr_ref',
        label: 'Ref',
        underlineOnHover: true,
        render: (val) => <span className="font-monospace small text-dark">{val || '—'}</span>,
      }),
      defineColumn({
        key: 'severity',
        label: 'Severity',
        render: (val) => (
          <Badge bg={sevColor(val)} className="text-capitalize">
            {utilsData?.severity?.[val] || val || '—'}
          </Badge>
        ),
      }),
      defineColumn({
        key: 'disposition',
        label: 'Disposition',
        render: (val) => (
          <span className="text-capitalize">
            {utilsData?.disposition_choice?.[val] || (val || '').replace(/_/g, ' ') || '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'cost_of_nonconformance',
        label: 'CoNC',
        align: 'end',
        render: (val) => <span className="text-dark">{val != null ? formatAmount(val) : '—'}</span>,
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
      }),
    ],
    [utilsData]
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        onClick: onView,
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
    [onView, onDelete, onHistory]
  )

  return { columns, actions }
}

export default useNcrTableConfig
