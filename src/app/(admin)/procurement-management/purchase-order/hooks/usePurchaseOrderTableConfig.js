import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { truncateText } from '@/utils/text'

export const usePurchaseOrderTableConfig = ({
  can,
  setSelectedRecord,
  recordHistory,
  onView,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'po_no',
        label: 'PO No',
        render: (value) => (
          <span className="po-no-link fw-semibold cursor-pointer font-monospace fs-14 ">
            {value ?? '—'}
          </span>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        render: (value, row) => {
          const statusText = row.status_display || value || '—'
          let bgVariant = 'secondary'
          
          if (value === 'PENDING_APPROVAL') bgVariant = 'warning'
          else if (value === 'APPROVED') bgVariant = 'success'
          else if (value === 'SENT_TO_VENDOR') bgVariant = 'primary'
          else if (['PARTIALLY_RECEIVED', 'PARTIALLY_BILLED'].includes(value)) bgVariant = 'info'
          else if (['FULLY_RECEIVED', 'FULLY_BILLED'].includes(value)) bgVariant = 'success'
          else if (['REJECTED', 'CANCELLED'].includes(value)) bgVariant = 'danger'
          else if (value === 'CLOSED') bgVariant = 'dark'

          return (
            <Badge bg={bgVariant} className="fw-semibold">
              {statusText}
            </Badge>
          )
        },
      },
      {
        key: 'requisition',
        label: 'Requisition',
        render: (value, row) => row.requisition_id || value || '—',
      },
      {
        key: 'source_rfq',
        label: 'Source RFQ',
        render: (value, row) => row.source_rfq_no || value || '—',
      },
      {
        key: 'supplier_name',
        label: 'Supplier',
        render: (value, row) => (
          <div className="d-flex flex-column">
            <span className="text-dark fw-medium">{truncateText(value || '—', 20)}</span>
            {row.supplier_code && <small className="text-muted">{row.supplier_code}</small>}
          </div>
        ),
      },
      {
        key: 'line_items_count',
        label: 'Line Items',
        render: (value) => (
          <span className="fw-semibold text-dark">{value ?? 0}</span>
        ),
      },
      {
        key: 'grand_total',
        label: 'Amounts',
        render: (value, row) => {
          const grand = value ? Number(value).toFixed(2) : '0.00'
          const sub = row.subtotal ? Number(row.subtotal).toFixed(2) : '0.00'
          const curr = row.purchase_currency_code || 'BDT'
          return (
            <div className="d-flex flex-column">
              <span className="fw-semibold text-dark">{curr} {grand} (Grand)</span>
              <span className="text-muted fs-11">{curr} {sub} (Sub)</span>
            </div>
          )
        },
      },
      {
        key: 'expected_delivery_date',
        label: 'Expected Delivery',
        render: (value) => (value ? new Date(value).toLocaleDateString('en-GB') : '—'),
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
        label: 'View Status History',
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
