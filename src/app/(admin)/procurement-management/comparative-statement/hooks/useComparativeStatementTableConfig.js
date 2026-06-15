import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { truncateText } from '@/utils/text'

export const useComparativeStatementTableConfig = ({ can, setSelectedRecord, recordHistory, onView }) => {
  const columns = useMemo(
    () => [
      {
        key: 'comparison_no',
        label: 'CS No',
        width: '240px',
        underlineOnHover: true,
        render: (value) => (
          <span className="fw-semibold font-monospace fs-14 text-wrap text-break d-block" style={{ width: '240px' }}>
            {value ?? '—'}
          </span>
        ),
      },
      {
        key: 'rfq_no',
        label: 'RFQ No',
        width: '200px',
        render: (value) => (
          <span className="font-monospace fs-14 text-dark text-wrap text-break d-block" style={{ width: '200px' }}>
            {value ?? '—'}
          </span>
        ),
      },
      {
        key: 'compared_quotations_count',
        label: 'Compared Quotations',
        align: 'center',
        render: (value) => (
          <Badge bg="light" className="text-dark border border-light-subtle rounded-pill px-2.5 py-1 font-monospace fs-12 fw-semibold">
            {value ?? 0}
          </Badge>
        ),
      },
      {
        key: 'awards_count',
        label: 'Awards Count',
        align: 'center',
        render: (value) => (
          <Badge bg="light" className="text-dark border border-light-subtle rounded-pill px-2.5 py-1 font-monospace fs-12 fw-semibold">
            {value ?? 0}
          </Badge>
        ),
      },
      {
        key: 'unawarded_count',
        label: 'Unawarded Count',
        align: 'center',
        render: (value) => (
          <Badge bg="light" className="text-dark border border-light-subtle rounded-pill px-2.5 py-1 font-monospace fs-12 fw-semibold">
            {value ?? 0}
          </Badge>
        ),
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
      {
        key: 'comparison_status',
        label: 'Status',
        align: 'center',
        render: (value, row) => {
          const statusText = row.status_display || value || '—'
          let bgVariant = 'secondary'

          if (value === 'PENDING' || value === 'PENDING_APPROVAL') bgVariant = 'warning'
          else if (value === 'VIEWED') bgVariant = 'info'
          else if (value === 'SUBMITTED') bgVariant = 'info'
          else if (value === 'APPROVED') bgVariant = 'success'
          else if (value === 'CANCELLED' || value === 'REJECTED') bgVariant = 'danger'
          else if (value === 'DRAFT') bgVariant = 'secondary'

          return (
            <Badge bg={bgVariant} className="fw-semibold">
              {statusText}
            </Badge>
          )
        },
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
    [can.auditView, recordHistory, setSelectedRecord, onView],
  )

  return { columns, actions }
}
