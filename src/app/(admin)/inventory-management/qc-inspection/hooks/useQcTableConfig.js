import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

export const useQcTableConfig = ({ can, onView, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'qc_no',
        label: 'QC No',
        underlineOnHover: true,
        width: 150,
        render: (value) => (
          <div className="text-wrap fw-semibold text-dark font-monospace" style={{ whiteSpace: 'normal', minWidth: '150px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'grn_no',
        label: 'GRN No',
        width: 150,
        render: (value) => (
          <div className="text-wrap text-dark font-monospace" style={{ whiteSpace: 'normal', minWidth: '150px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'supplier_name',
        label: 'Supplier',
        width: 150,
        render: (value) => (
          <div className="text-wrap text-muted fw-semibold fs-12" style={{ whiteSpace: 'normal' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'warehouse_name',
        label: 'Warehouse',
        width: 150,
        render: (value) => (
          <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '150px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'inspection_type',
        label: 'Inspection Type',
        width: 130,
        render: (value) => {
          let labelText = value || '—'
          if (value === 'FULL') labelText = 'Full Inspection'
          if (value === 'SAMPLING') labelText = 'Sampling Inspection'
          return (
            <div className="text-wrap text-dark" style={{ whiteSpace: 'normal', minWidth: '130px' }}>
              {labelText}
            </div>
          )
        },
      },
      {
        key: 'inspected_by_name',
        label: 'Inspected By',
        width: 130,
        render: (value) => (
          <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '130px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'line_count',
        label: 'Line Count',
        align: 'center',
        width: 90,
        render: (value) => (
          <span className="font-monospace text-muted">{value ?? 0}</span>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        width: 120,
        align: 'center',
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
        visible: () => can.canAuditView,
        onClick: onHistory,
      },
    ],
    [can.canAuditView, onView, onHistory]
  )

  return { columns, actions, searchPlaceholder: 'search by qc no, grn no...' }
}
