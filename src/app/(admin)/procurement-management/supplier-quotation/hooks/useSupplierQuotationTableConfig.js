import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { truncateText } from '@/utils/text'
import CopyButton from '@/components/ui/CopyButton'

export const useSupplierQuotationTableConfig = ({
  setSelectedRecord,
  recordHistory,
  onView,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'quotation_no',
        label: 'Quotation No',
        width: '240px',
        underlineOnHover: true,
        copyable: true,
        render: (value) => (
          <span className="text-secondary font-monospace fs-14 text-wrap text-break d-block" style={{ width: '240px' }}>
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
        key: 'supplier_name',
        label: 'Supplier',
        render: (value, row) => (
          <div className="d-flex flex-column">
            <span className="text-dark fw-medium">{truncateText(value || '—', 25)}</span>
            <small className="text-muted d-flex align-items-center gap-1 justify-content-between">
              {row.supplier_code || '—'}
              {row.supplier_code && (
                <CopyButton text={String(row.supplier_code)} label="Supplier Code" />
              )}
            </small>
          </div>
        ),
      },
     
      {
        key: 'grand_total',
        label: 'Grand Total',
        align: 'end',
        render: (value) => {
          const formatted = typeof value === 'number' || !isNaN(Number(value)) 
            ? Number(value).toLocaleString('en-US', {
 minimumFractionDigits: 2,
maximumFractionDigits: 2 
})
            : '—'
          return <span className="fw-bold text-dark font-monospace">{formatted}</span>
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
        key: 'quotation_status',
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
        onClick: (record) => {
          onView(record)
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
    [recordHistory, setSelectedRecord, onView],
  )

  return {
 columns,
actions 
}
}
