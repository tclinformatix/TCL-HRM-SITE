'use client'

import React, { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import StatusBadge from '@/components/planning/StatusBadge'
import formatDate from '@/utils/formatDate'

export const useDelaysTableConfig = ({ can, edit, remove, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'task_name',
        label: 'Task',
        underlineOnHover: true,
        render: (val) => <span className="fw-medium text-dark">{val || '—'}</span>,
      },
      {
        key: 'delay_type',
        label: 'Type',
        render: (val) => <span className="text-capitalize">{(val || '').replace(/_/g, ' ')}</span>,
      },
      {
        key: 'start_date',
        label: 'Start Date',
        align: 'center',
        render: (val) => <span className="small">{val ? formatDate(val) : '—'}</span>,
      },
      {
        key: 'expected_days',
        label: 'Expected Days',
        align: 'center',
        render: (val) => <span>{val ?? '—'}</span>,
      },
      {
        key: 'actual_days',
        label: 'Actual Days',
        align: 'center',
        render: (val) => <span>{val ?? '—'}</span>,
      },
      {
        key: 'impact_on_critical',
        label: 'Critical',
        align: 'center',
        render: (val) => (val ? <Badge bg="danger">Yes</Badge> : '—'),
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        render: (val) => <StatusBadge value={val} />,
      },
      ...((can?.update || can?.auditView)
        ? [
            {
              key: 'actions',
              label: 'Actions',
              align: 'right',
              render: (_, row) => (
                <div className="d-flex justify-content-end gap-1">
                  {can?.auditView && (
                    <AppButton
                      variant="soft-secondary"
                      size="sm"
                      icon="solar:clipboard-check-broken"
                      onClick={() => onHistory(row)}
                    />
                  )}
                  {can?.update && (
                    <>
                      <AppButton
                        variant="soft-primary"
                        size="sm"
                        icon="solar:pen-broken"
                        onClick={() => edit(row)}
                      />
                      <AppButton
                        variant="soft-danger"
                        size="sm"
                        icon="solar:trash-bin-trash-broken"
                        onClick={() => remove(row)}
                      />
                    </>
                  )}
                </div>
              ),
            },
          ]
        : []),
    ],
    [can?.update, can?.auditView, edit, remove, onHistory]
  )

  return { columns }
}

export default useDelaysTableConfig
