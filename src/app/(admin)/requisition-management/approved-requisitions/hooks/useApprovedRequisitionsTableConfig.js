import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { fmtDate, fmt, PRIORITY_COLORS, STATUS_COLORS } from '../../requisition-list/utils/helper'

export const useApprovedRequisitionsTableConfig = ({
  can,
  setSelected,
  recordHistory,
  raiseForPoModal,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'requisition_no',
        label: 'Requisition No.',
        underlineOnHover: true,
        render: (v) => (
          <span className="fw-semibold font-monospace fs-14">
            {v || '—'}
          </span>
        ),
      },
      {
        key: 'project_name',
        label: 'Project Name',
        render: (v, r) => (
          <span>
            <span className="fw-medium">{v || '—'}</span>
            {r.project_short_name && (
              <span className="d-block text-muted small">{r.project_short_name}</span>
            )}
          </span>
        ),
      },
      {
        key: 'description',
        label: 'Description',
        render: (v) => (
          <small className="text-muted text-truncate d-inline-block" style={{ maxWidth: 220 }}>
            {v || '—'}
          </small>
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
        key: 'priority',
        label: 'Priority',
        render: (v) => (
          <Badge bg={PRIORITY_COLORS[v] ?? 'secondary'} className="text-uppercase">
            {v || '—'}
          </Badge>
        ),
      },
      {
        key: 'requisition_status',
        label: 'Status',
        render: (v) => (
          <Badge bg={STATUS_COLORS[v] ?? 'secondary'}>
            {v || '—'}
          </Badge>
        ),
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
          visible: can.raiseForPo,
          visibleWhen: (r) => !r.raised_for_po,
          onClick: (r) => {
            setSelected(r)
            raiseForPoModal.show()
          },
        },
        {
          key: 'submit',
          label: 'Submit',
          icon: 'solar:check-circle-broken',
          variant: 'soft-success',
          visible: can.submit,
          visibleWhen: (r) => r.requisition_status === 'DRAFT',
          onClick: () => {},
        },
        {
          key: 'delete',
          label: 'Delete',
          icon: 'solar:trash-bin-minimalistic-broken',
          variant: 'soft-danger',
          visible: can.delete,
          visibleWhen: (r) => r.requisition_status === 'DRAFT',
          onClick: () => {},
        },
        {
          key: 'history',
          label: 'Audit History',
          icon: 'solar:history-broken',
          variant: 'soft-secondary',
          visible: can.auditView,
          onClick: (r) => {
            setSelected(r)
            recordHistory.show()
          },
        },
      ].filter((a) => a.visible !== false),
    [can, setSelected, recordHistory, raiseForPoModal],
  )

  return { columns, actions }
}
