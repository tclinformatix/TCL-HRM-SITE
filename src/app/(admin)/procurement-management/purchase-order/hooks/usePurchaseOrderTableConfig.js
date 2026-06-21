import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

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
        underlineOnHover: true,
        copyable: true,
        whiteSpace: 'normal',
        width: 190,
        render: (value) => (
          <span className="po-no-link fw-semibold cursor-pointer font-monospace fs-14 text-wrap d-inline-block">
            {value ?? '—'}
          </span>
        ),
      },
      {
        key: 'requisition_no',
        label: 'Requisition No',
        whiteSpace: 'normal',
        width: 140,
        render: (value, row) => {
          const v = row.requisition_no || value || '—'
          return <span className="font-monospace fs-13 text-wrap d-inline-block">{v}</span>
        },
      },
      {
        key: 'source_rfq',
        label: 'Source RFQ',
        whiteSpace: 'normal',
        width: 150,
        render: (value, row) => {
          const v = row.source_rfq_no || value || '—'
          return <span className="font-monospace fs-13 text-wrap d-inline-block">{v}</span>
        },
      },
      {
        key: 'supplier_name',
        label: 'Supplier',
        whiteSpace: 'normal',
        width: 160,
        render: (value, row) => (
          <div className="d-flex flex-column text-wrap">
            <span className="text-dark fw-medium fs-13">{value || '—'}</span>
            {row.supplier_code && <small className="text-muted font-monospace fs-11">{row.supplier_code}</small>}
          </div>
        ),
      },
      {
        key: 'line_items_count',
        label: 'Line Count',
        align: 'center',
        width: 90,
        render: (value) => (
          <Badge bg="light" className="text-dark border border-light-subtle rounded-pill px-2.5 py-1 font-monospace fs-12 fw-semibold">
            {value ?? 0}
          </Badge>
        ),
      },
      {
        key: 'grand_total',
        label: 'Grand Total',
        align: 'end',
        width: 130,
        render: (value, row) => {
          const grand = value ? Number(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00'
          const curr = row.purchase_currency_code || 'BDT'
          return <span className="fw-bold text-dark font-monospace">{curr} {grand}</span>
        },
      },
      {
        key: 'subtotal',
        label: 'Sub Total',
        align: 'end',
        width: 130,
        render: (value, row) => {
          const sub = value ? Number(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00'
          const curr = row.purchase_currency_code || 'BDT'
          return <span className="text-dark font-monospace">{curr} {sub}</span>
        },
      },
      {
        key: 'expected_delivery_date',
        label: 'Expected Delivery',
        align: 'center',
        width: 110,
        render: (value) => (value ? <span className="font-monospace fs-13 text-dark">{new Date(value).toLocaleDateString('en-GB')}</span> : '—'),
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        width: 110,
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
