import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { fmtDate, fmt, PRIORITY_COLORS, STATUS_COLORS } from '../requisition-list/utils/helper'

export const useRequisitionTableConfig = ({ can, onSubmit, onDelete, onHistory, onRaiseForPo }) => {
  const columns = useMemo(
    () => [
      {
        key: 'requisition_no',
        label: 'Requisition No.',
        width: 170,
        whiteSpace: 'normal',
        underlineOnHover: true,
        copyable: true,
        render: (v) => <span className="fw-semibold font-monospace fs-14">{v || '—'}</span>,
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
        render: (v) => <small className="text-muted">{fmtDate(v)}</small>,
      },
      {
        key: 'required_by_date',
        label: 'Required By',
        render: (v) => <small className="text-muted">{fmtDate(v)}</small>,
      },
      {
        key: 'created_by_name',
        label: 'Creator',
        render: (v) => <small className="text-muted">{v || '—'}</small>,
      },
      {
        key: 'line_item_count',
        label: 'Items',
        align: 'center',
        render: (v) => (
          <Badge bg="light" text="dark" className="border">
            {v ?? 0}
          </Badge>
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
        render: (v, r) => (
          <Badge bg={PRIORITY_COLORS[r.priority] ?? 'secondary'}>
            {v || '—'}
          </Badge>
        ),
      },
      {
        key: 'status_display',
        label: 'Status',
        render: (v, r) => <Badge bg={STATUS_COLORS[r.requisition_status] ?? 'secondary'}>{v || '—'}</Badge>,
      },
    ],
    [],
  )

  const actions = useMemo(
    () =>
      [
        {
          key: 'raiseForPo',
          label: 'Raise for PO',
          icon: 'solar:file-send-broken',
          variant: 'soft-primary',
          visible: !!can.raiseForPo,
          disabled: (r) => r.can_raise_for_po?.can === false,
          title: (r) => r.can_raise_for_po?.can === false ? r.can_raise_for_po?.reason : 'Raise for PO',
          onClick: onRaiseForPo,
        },
        {
          key: 'submit',
          label: 'Submit',
          icon: 'solar:check-circle-broken',
          variant: 'soft-success',
          visible: !!can.submit,
          visibleWhen: (r) => r.requisition_status === 'DRAFT',
          onClick: onSubmit,
        },
        {
          key: 'delete',
          label: 'Delete',
          icon: 'solar:trash-bin-minimalistic-broken',
          variant: 'soft-danger',
          visible: !!can.delete,
          visibleWhen: (r) => r.requisition_status === 'DRAFT',
          onClick: onDelete,
        },
        {
          key: 'history',
          label: 'Audit History',
          icon: 'solar:history-broken',
          variant: 'soft-secondary',
          visible: !!can.auditView,
          onClick: onHistory,
        },
      ].filter((action) => action.visible !== false),
    [can, onSubmit, onDelete, onHistory, onRaiseForPo],
  )

  return { columns, actions }
}
