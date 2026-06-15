import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { truncateText } from '@/utils/text'
import { formatDate } from '@/utils/formatDate'

export const useRaisedRequisitionTableConfig = ({
  can,
  setSelectedRecord,
  setShowDeleteModal,
  recordHistory,
  onView,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'requisition_no_display',
        label: 'Requisition No',
        underlineOnHover: true,
        render: (value) => (
          <span className="requisition-no-link fw-semibold cursor-pointer font-monospace fs-14">
            {value ?? '—'}
          </span>
        ),
      },
      {
        key: 'project_name',
        label: 'Project',
        render: (value, row) => (
          <div className="d-flex flex-column">
            <span className="text-dark fw-medium">{truncateText(value || '—', 25)}</span>
            <small className="text-muted">{row.project_code || '—'}</small>
          </div>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        render: (value, row) => {
          const statusText = row.status_display || value || '—'
          let bgVariant = 'secondary'
          
          if (value === 'PENDING') bgVariant = 'warning'
          else if (value === 'RFQ') bgVariant = 'info'
          else if (value === 'PO_CREATED') bgVariant = 'primary'
          else if (value === 'PO_APPROVED') bgVariant = 'success'
          else if (value === 'CANCELLED') bgVariant = 'danger'

          return (
            <Badge bg={bgVariant} className="fw-semibold">
              {statusText}
            </Badge>
          )
        },
      },
      {
        key: 'line_items_count',
        label: 'Line Items',
        align: 'center',
        render: (value) => (
          <Badge bg="light" className="text-dark border border-light-subtle rounded-pill px-2.5 py-1 font-monospace fs-12 fw-semibold">
            {value ?? 0}
          </Badge>
        ),
      },
      {
        key: 'remarks',
        label: 'Remarks',
        render: (value) => <span className="text-muted">{truncateText(value || '—', 35)}</span>,
      },
      {
        key: 'created_by_name',
        label: 'Created By',
        render: (value, row) => (
          <div className="d-flex flex-column">
            <span className="text-dark fw-medium">{truncateText(value || '—', 20)}</span>
            <small className="text-muted">{row.created_by || '—'}</small>
          </div>
        ),
      },
      {
        key: 'created_at',
        label: 'Created At',
        align: 'center',
        render: (value) => (value ? <span className="font-monospace fs-13 text-dark">{new Date(value).toLocaleDateString('en-GB')}</span> : '—'),
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View',
        icon: 'solar:eye-broken',
        variant: 'soft-info',
        visible: true,
        onClick: (record) => {
          onView(record)
        },
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'soft-danger',
        visible: can.delete,
        onClick: (record) => {
          setSelectedRecord(record)
          setShowDeleteModal(true)
        },
      },
      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: can.auditView,
        onClick: (record) => {
          setSelectedRecord(record)
          recordHistory.show()
        },
      },
    ],
    [can.auditView, can.delete, recordHistory, setSelectedRecord, setShowDeleteModal, onView],
  )

  return { columns, actions }
}
