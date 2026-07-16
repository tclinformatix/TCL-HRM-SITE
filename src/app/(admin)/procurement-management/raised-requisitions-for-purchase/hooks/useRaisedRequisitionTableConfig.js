import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import dayjs from 'dayjs'
import { truncateText } from '@/utils/text'
import CopyButton from '@/components/ui/CopyButton'
import formatDate from '@/utils/formatDate'

export const useRaisedRequisitionTableConfig = ({
  setSelectedRecord,
  setShowDeleteModal,
  recordHistory,
  onView,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'raise_no',
        label: 'Raised Requisition No',
        underlineOnHover: true,
        copyable: true,
        render: (value) => (
          <span className="requisition-no-link fw-semibold cursor-pointer text-secondary font-monospace fs-14">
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
            <small className="text-muted d-flex align-items-center gap-1 justify-content-between">
              {row.project_code || '—'}
              {row.project_code && (
                <CopyButton text={String(row.project_code)} label="Project Code" />
              )}
            </small>
          </div>
        ),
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
        width: 300,
        render: (value) => <span style={{ minWidth: 110 }} className="text-muted d-block text-wrap">{truncateText(value || '—', 35)}</span>,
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
        render: (value) => (value ? <span className="font-monospace fs-13 text-dark">{formatDate(value)}</span> : '—'),
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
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
        key: 'delete',
        onClick: (record) => {
          setSelectedRecord(record)
          setShowDeleteModal(true)
        },
      },
      {
        key: 'history',
        onClick: (record) => {
          setSelectedRecord(record)
          recordHistory.show()
        },
      },
    ],
    [recordHistory, setSelectedRecord, setShowDeleteModal, onView],
  )

  return { columns, actions }
}
