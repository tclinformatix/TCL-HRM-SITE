import { useMemo } from 'react'
import StatusBadge from '@/components/ui/StatusBadge'

/**
 * Columns for the attendance pay rules table.
 *
 * The table has to answer one question at a glance — "what does a day of this status
 * cost?" — so the `summary` the API already renders is the widest column, and the raw
 * mode parameters sit beside it for anyone checking the arithmetic. Scope comes first
 * after the status because a narrower rule is meaningless without knowing what it
 * narrows.
 */
export const useAttendancePayRuleTableConfig = ({ onEdit, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'status_display',
        label: 'Attendance Status',
        underlineOnHover: true,
        width: 160,
        render: (value, row) => (
          <div className="d-flex align-items-center gap-2">
            <StatusBadge value={row?.status} status_display={value} />
          </div>
        ),
      },
      {
        key: 'scope_label',
        label: 'Applies To',
        width: 190,
        render: (value) => (
          <span className="text-wrap fw-semibold text-dark" style={{ whiteSpace: 'normal' }}>
            {value || 'Company-wide'}
          </span>
        ),
      },
      {
        key: 'mode_display',
        label: 'Rule Type',
        width: 190,
        render: (value) => <span className="text-muted fs-13">{value || '—'}</span>,
      },
      {
        key: 'summary',
        label: 'What It Costs',
        width: 320,
        render: (value) => (
          <span className="text-wrap text-dark fs-13" style={{ whiteSpace: 'normal', minWidth: '260px' }}>
            {value || '—'}
          </span>
        ),
      },
      {
        key: 'pay_percentage',
        label: 'Paid %',
        width: 90,
        align: 'center',
        render: (value, row) =>
          row?.mode === 'PER_OCCURRENCE' ? (
            <span className="fw-bold text-primary">{Number(value ?? 0).toFixed(2)}%</span>
          ) : (
            <span className="text-muted">—</span>
          ),
      },
      {
        key: 'occurrence_threshold',
        label: 'Every N Days',
        width: 110,
        align: 'center',
        render: (value, row) =>
          row?.mode === 'THRESHOLD' ? (
            <span className="font-monospace fw-semibold text-dark">{value ?? '—'}</span>
          ) : (
            <span className="text-muted">—</span>
          ),
      },
      {
        key: 'penalty_percentage',
        label: 'Penalty',
        width: 140,
        align: 'center',
        render: (value, row) =>
          row?.mode === 'THRESHOLD' ? (
            <span className="fw-bold text-danger">
              {Number(row?.penalty_days ?? 0).toFixed(2)} day × {Number(value ?? 0).toFixed(2)}%
            </span>
          ) : (
            <span className="text-muted">—</span>
          ),
      },
      {
        key: 'effective_from',
        label: 'Effective From',
        width: 130,
        render: (value) => <span className="text-muted font-monospace">{value || '—'}</span>,
      },
      {
        key: 'effective_to',
        label: 'Effective To',
        width: 130,
        render: (value) => (
          <span className="text-muted font-monospace">{value || 'Open-ended'}</span>
        ),
      },
      {
        key: 'is_active',
        label: 'Status',
        width: 100,
        align: 'center',
        render: (value) => <StatusBadge value={value} />,
      },
    ],
    []
  )

  const actions = useMemo(
    () => [
      { key: 'edit', onClick: onEdit },
      { key: 'delete', onClick: onDelete },
      { key: 'history', onClick: onHistory },
    ],
    [onEdit, onDelete, onHistory]
  )

  return {
    columns,
    actions,
    searchPlaceholder: 'search by status, scope or rule type',
  }
}

export default useAttendancePayRuleTableConfig
