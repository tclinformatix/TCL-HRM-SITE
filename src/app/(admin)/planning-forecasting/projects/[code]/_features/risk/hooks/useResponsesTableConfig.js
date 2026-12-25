import React, { useMemo } from 'react'
import { defineColumn, makeQuantityColumn } from '@/core'

export const useResponsesTableConfig = ({
  can,
  utilsData,
  getOwnerLabel,
  onView,
  onDelete,
  onHistory,
}) => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'response_kind',
        label: 'Kind',
        width: '120px',
        render: (val) => {
          const kindLabel = utilsData?.response_kinds?.[val] || val
          return (
            <span
              className={`badge ${
                val === 'mitigation'
                  ? 'bg-soft-success text-success'
                  : val === 'contingency'
                  ? 'bg-soft-warning text-warning'
                  : 'bg-soft-info text-info'
              } border text-capitalize px-2 py-1`}
            >
              {kindLabel}
            </span>
          )
        },
      }),
      defineColumn({
        key: 'action_description',
        label: 'Action Description',
        render: (val, row) => (
          <>
            <div className="fw-medium text-dark text-wrap">{val}</div>
            {row.trigger_condition && (
              <div
                className="text-muted small mt-1 font-monospace"
                style={{ fontSize: '0.75rem' }}
              >
                <span className="text-info fw-semibold">Trigger:</span> {row.trigger_condition}
              </div>
            )}
          </>
        ),
      }),
      defineColumn({
        key: 'owner',
        label: 'Owner',
        width: '180px',
        render: (val) => <span className="small text-dark">{getOwnerLabel(val)}</span>,
      }),
      defineColumn({
        key: 'effectiveness',
        label: 'Effectiveness',
        width: '100px',
        render: (val) => (
          <span className="text-capitalize small text-dark">
            {utilsData?.effectiveness?.[val] || val || '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'due_date',
        label: 'Due Date',
        width: '110px',
        render: (val) => <span className="small text-dark">{val || '—'}</span>,
      }),
      makeQuantityColumn({
        key: 'cost_estimate',
        label: 'Cost Estimate',
        width: '130px',
        decimals: 3,
        weight: 'normal',
      }),
      defineColumn({
        key: 'approval_status',
        label: 'Approval Status',
        width: '130px',
        align: 'center',
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        width: '110px',
        align: 'center',
      }),
    ],
    [utilsData, getOwnerLabel]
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

export default useResponsesTableConfig
