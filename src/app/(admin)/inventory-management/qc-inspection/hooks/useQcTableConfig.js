import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

export const useQcTableConfig = ({ can, onView, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'qc_no',
        label: 'QC Number',
        underlineOnHover: true,
        width: 180,
        render: (value) => (
          <div className="text-wrap fw-semibold text-dark font-monospace" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'grn_no',
        label: 'GRN Number',
        width: 180,
        render: (value, record) => (
          <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
            <span className="fw-semibold text-dark d-block font-monospace">{value || '—'}</span>
            <span className="fs-12">{record.supplier_name || '—'}</span>
          </div>
        ),
      },
      {
        key: 'warehouse_name',
        label: 'Warehouse',
        width: 160,
        render: (value) => (
          <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '160px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'inspection_type',
        label: 'Inspection Type',
        width: 140,
        render: (value) => {
          let labelText = value || '—'
          if (value === 'FULL') labelText = 'Full Inspection'
          if (value === 'SAMPLING') labelText = 'Sampling Inspection'
          return (
            <div className="text-wrap text-dark" style={{ whiteSpace: 'normal', minWidth: '140px' }}>
              {labelText}
            </div>
          )
        },
      },
      {
        key: 'inspected_by_name',
        label: 'Inspected By',
        width: 160,
        render: (value) => (
          <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '160px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'line_count',
        label: 'Lines Count',
        align: 'center',
        width: 100,
        render: (value) => (
          <span className="font-monospace text-muted">{value ?? 0}</span>
        ),
      },
      {
        key: 'created_at',
        label: 'Created Date',
        width: 130,
        render: (value) => (
          <div className="text-wrap text-muted font-monospace" style={{ whiteSpace: 'normal', minWidth: '130px' }}>
            {value ? new Date(value).toLocaleDateString('en-GB') : '—'}
          </div>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        width: 130,
        render: (value, record) => {
          let bgVariant = 'secondary'
          const labelText = record.status_display || value || '—'

          if (value === 'DRAFT') {
            bgVariant = 'light text-dark border'
          } else if (value === 'PENDING_APPROVAL') {
            bgVariant = 'warning'
          } else if (value === 'APPROVED') {
            bgVariant = 'success'
          } else if (value === 'REJECTED') {
            bgVariant = 'danger'
          }

          return (
            <Badge bg={bgVariant} className="fw-semibold">
              {labelText}
            </Badge>
          )
        },
      },
    ],
    []
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View',
        icon: 'solar:eye-broken',
        variant: 'soft-info',
        onClick: onView,
      },
      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: () => can.auditView,
        onClick: onHistory,
      },
    ],
    [can.auditView, onView, onHistory]
  )

  return { columns, actions }
}
