import React, { useMemo } from 'react'
import StatusBadge from '@/components/planning/StatusBadge'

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
      {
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
      },
      {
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
      },
      {
        key: 'owner',
        label: 'Owner',
        width: '180px',
        render: (val) => <span className="small text-dark">{getOwnerLabel(val)}</span>,
      },
      {
        key: 'effectiveness',
        label: 'Effectiveness',
        width: '100px',
        render: (val) => (
          <span className="text-capitalize small text-dark">
            {utilsData?.effectiveness?.[val] || val || '—'}
          </span>
        ),
      },
      {
        key: 'due_date',
        label: 'Due Date',
        width: '110px',
        render: (val) => <span className="small text-dark">{val || '—'}</span>,
      },
      {
        key: 'cost_estimate',
        label: 'Cost Estimate',
        width: '130px',
        align: 'end',
        render: (val) => (
          <span className="font-monospace text-dark">
            {val != null
              ? Number(val).toLocaleString(undefined, {
                  minimumFractionDigits: 3,
                  maximumFractionDigits: 3,
                })
              : '—'}
          </span>
        ),
      },
      {
        key: 'approval_status',
        label: 'Approval Status',
        width: '130px',
        align: 'center',
        render: (val) => <StatusBadge value={val} />,
      },
      {
        key: 'status',
        label: 'Status',
        width: '110px',
        align: 'center',
        render: (val) => <StatusBadge value={val} />,
      },
    ],
    [utilsData, getOwnerLabel]
  )

  const actions = useMemo(
    () => {
      const list = []
      list.push({
        key: 'view',
        label: 'View',
        icon: 'solar:eye-broken',
        variant: 'soft-primary',
        visible: true,
        onClick: onView,
      })
      if (can?.delete) {
        list.push({
          key: 'delete',
          label: 'Delete',
          icon: 'solar:trash-bin-trash-broken',
          variant: 'soft-danger',
          visible: true,
          onClick: onDelete,
        })
      }
      list.push({
        key: 'history',
        label: 'History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: can?.auditView,
        onClick: onHistory,
      })
      return list
    },
    [can?.delete, can?.auditView, onView, onDelete, onHistory]
  )

  return { columns, actions }
}

export default useResponsesTableConfig
