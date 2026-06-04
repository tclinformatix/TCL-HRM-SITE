import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { truncateText } from '@/utils/text'
import { formatDate } from '@/utils/formatDate'

export const useRaisedRequisitionTableConfig = ({
  can,
  setSelectedRecord,
  setShowDeleteModal,
  setShowEditModal,
  recordHistory,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'requisition_no_display',
        label: 'Requisition No',
        render: (value) => (
          <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-14 font-monospace">
            {value ?? '—'}
          </Badge>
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
        render: (value) => (
          <span className="fw-semibold text-dark">{value ?? 0}</span>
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
        render: (value) => (value ? new Date(value).toLocaleDateString('en-GB') : '—'),
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'edit',
        label: 'Edit Remarks',
        icon: 'solar:pen-broken',
        variant: 'soft-primary',
        visible: can.update,
        onClick: (record) => {
          setSelectedRecord(record)
          setShowEditModal(true)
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
    [can.auditView, can.delete, can.update, recordHistory, setSelectedRecord, setShowDeleteModal, setShowEditModal],
  )

  return { columns, actions }
}
