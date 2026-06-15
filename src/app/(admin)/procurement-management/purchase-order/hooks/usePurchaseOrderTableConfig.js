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
        underlineOnHover: true,
        render: (value) => (
          <span className="po-no-link fw-semibold cursor-pointer font-monospace fs-14 ">
            {value ?? '—'}
          </span>
        ),
      },
      {
        key: 'requisition_no',
        label: 'Requisition No',
        render: (value, row) => truncateText(row.requisition_no || value || '—',15),
      },
      {
        key: 'source_rfq',
        label: 'Source RFQ',
        render: (value, row) => truncateText(row.source_rfq_no || value || '—',15),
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
        label: 'Line Count',
        align: 'center',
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
        render: (value) => (value ? <span className="font-monospace fs-13 text-dark">{new Date(value).toLocaleDateString('en-GB')}</span> : '—'),
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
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
