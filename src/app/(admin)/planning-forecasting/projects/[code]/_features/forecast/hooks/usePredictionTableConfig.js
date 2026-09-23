'use client'

import React, { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import formatDate from '@/utils/formatDate'

export const usePredictionTableConfig = () => {
  const columns = useMemo(
    () => [
      {
        key: 'milestone_name',
        label: 'Milestone',
        underlineOnHover: true,
        render: (val, row) => <span className="fw-medium text-dark">{val || row.milestone || '—'}</span>,
      },
      {
        key: 'target_date',
        label: 'Target',
        align: 'center',
        render: (val) => <span className="small">{val ? formatDate(val) : '—'}</span>,
      },
      {
        key: 'predicted_date',
        label: 'Predicted',
        align: 'center',
        render: (val) => <span className="small">{val ? formatDate(val) : '—'}</span>,
      },
      {
        key: 'slip_days',
        label: 'Slip (d)',
        align: 'center',
        // A milestone whose task the CPM run did not reach has no prediction:
        // the API sends predicted_date and confidence as null, but slip_days
        // and risk_level fall back to the model defaults (0 and 'low'). Printed
        // straight, that read as a green "0" and a "Low" badge -- a confident
        // on-time verdict for a milestone nobody forecast. Absence of a
        // prediction is shown as absence.
        render: (val, row) => {
          if (!row.predicted_date) return <span className="text-muted">—</span>
          const days = Number(val) || 0
          return <span className={days > 0 ? 'text-danger fw-semibold' : 'text-success'}>{days}</span>
        },
      },
      {
        key: 'risk_level',
        label: 'Risk',
        align: 'center',
        render: (val, row) => {
          if (!row.predicted_date) return <span className="text-muted">—</span>
          return (
            <Badge bg={val === 'high' ? 'danger' : val === 'medium' ? 'warning' : 'secondary'} className="text-capitalize">
              {val || '—'}
            </Badge>
          )
        },
      },
    ],
    []
  )

  return { columns }
}

export default usePredictionTableConfig
