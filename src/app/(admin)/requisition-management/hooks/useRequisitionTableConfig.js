import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { fmtDate, fmt, PRIORITY_COLORS, STATUS_COLORS } from '../requisition-list/utils/helper'
import formatDate from '@/utils/formatDate'

export const useRequisitionTableConfig = ({ onView, onSubmit, onDelete, onHistory, onRaiseForPo }) => {
  const columns = useMemo(
    () => [
      {
        key: 'requisition_no',
        label: 'Requisition No.',
        width: 170,
        whiteSpace: 'normal',
        underlineOnHover: true,
        copyable: true,
        render: (v) => <span className="text-secondary font-monospace fs-14">{v || '—'}</span>,
      },
      {
        key: 'project_name',
        label: 'Project Name',
        render: (v, r) => (
          <span>
            <span className="fw-medium">{v || '—'}</span>
            {r.project_short_name && <span className="d-block text-muted small">{r.project_short_name}</span>}
          </span>
        ),
      },
      {
        key: 'description',
        label: 'Description',
        width: 300,
        render: (val) => (
          <div
            style={{
              minWidth: 150,
              whiteSpace: 'normal',
              display: '-webkit-box',
              WebkitLineClamp: 6,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              fontSize: 13,
            }}
            title={val}
          >
            {val ?? '—'}
          </div>
        ),
      },
      {
        key: 'created_at',
        label: 'Created On',
        render: (v) => <small className="text-muted">{formatDate(v)}</small>,
      },
      {
        key: 'required_by_date',
        label: 'Required By',
        render: (v) => <small className="text-muted">{formatDate(v)}</small>,
      },
      {
        key: 'created_by_name',
        label: 'Creator',
        render: (v, r) => (
          <span>
            <span className="fw-medium">{v || '—'}</span>
            {r.created_by && <small className="d-block text-muted">{r.created_by}</small>}
          </span>
          
        ),
      },
      {
        key: 'line_item_count',
        label: 'Items',
        align: 'center',
        render: (v) => (
          <span className="badge badge-soft-secondary border border-secondary border-opacity-25 font-monospace px-2 py-0.5 rounded fw-semibold">
            {v ?? 0}
          </span>
        ),
      },
      {
        key: 'total_amount',
        label: 'Total Amount',
        align: 'end',
        render: (v) => fmt(v),
      },
      {
        key: 'priority_display',
        label: 'Priority',
        render: (v, r) => {
          const color = PRIORITY_COLORS[r.priority] ?? 'secondary'
          return (
            <span className={`badge badge-soft-${color} border border-${color} border-opacity-25 px-2 py-0.5 rounded fw-medium`}>
              {v || r.priority || '—'}
            </span>
          )
        },
      },
      {
        key: 'status_display',
        label: 'Status',
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        onClick: onView,
      },
      {
        key: 'raiseForPo',
        disabled: (r) => r.can_raise_for_po?.can === false,
        title: (r) => r.can_raise_for_po?.can === false ? r.can_raise_for_po?.reason : 'Raise for PO',
        onClick: onRaiseForPo,
      },
      {
        key: 'submit',
        visibleWhen: (r) => r.requisition_status === 'DRAFT',
        onClick: onSubmit,
      },
      {
        key: 'delete',
        visibleWhen: (r) => r.requisition_status === 'DRAFT',
        onClick: onDelete,
      },
      {
        key: 'history',
        onClick: onHistory,
      },
    ],
    [onView, onSubmit, onDelete, onHistory, onRaiseForPo],
  )

  return { columns, actions }
}
