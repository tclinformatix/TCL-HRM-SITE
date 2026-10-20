import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { formatNumber } from '@/utils/numberFormatter'

export const usePurchaseOrderTableConfig = ({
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
          <span className="po-no-link text-secondary cursor-pointer font-monospace fs-14 text-wrap d-inline-block">
            {value ?? '—'}
          </span>
        ),
      },
      {
        key: 'requisition_no',
        label: 'Requisition No',
        whiteSpace: 'normal',
        width: 140,
        copyable: true,
        render: (value, row) => {
          const v = row.requisition_no || value || '—'
          return <span className="font-monospace fs-14 text-wrap d-inline-block">{v}</span>
        },
      },
      {
        key: 'source_rfq',
        label: 'Source RFQ',
        whiteSpace: 'normal',
        width: 150,
        copyable: true,
        render: (value, row) => {
          const v = row.source_rfq_no || value || '—'
          return <span className="font-monospace fs-14 text-wrap d-inline-block">{v}</span>
        },
      },
      {
        key: 'supplier_name',
        label: 'Supplier / Shops',
        whiteSpace: 'normal',
        width: 160,
        render: (value, row) => {
          // An employee-paid purchase has no supplier: the backend sends the shop
          // names (or a count), and the buyer is who the company settles with.
          const isEmployeeSettled = row.settlement_mode === 'EMPLOYEE'
          return (
            <div className="d-flex flex-column text-wrap">
              <span className="text-dark fw-medium fs-13">{value || '—'}</span>
              {isEmployeeSettled ? (
                <small className="text-muted fs-11">
                  Paid by {row.settlement_employee_name || 'an employee'}
                </small>
              ) : (
                row.supplier_code && (
                  <small className="text-muted font-monospace fs-11">{row.supplier_code}</small>
                )
              )}
            </div>
          )
        },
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
          const grand = value ? formatNumber(value) : '0.000'
          const curr = row.purchase_currency_code || 'BDT'
          return <span className="fw-bold text-dark font-monospace">{grand} {curr}</span>
        },
      },
      {
        key: 'subtotal',
        label: 'Sub Total',
        align: 'end',
        width: 130,
        render: (value, row) => {
          const sub = value ? formatNumber(value) : '0.000'
          const curr = row.purchase_currency_code || 'BDT'
          return <span className="text-dark font-monospace">{sub} {curr}</span>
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
          recordHistory.show(record)
        },
      },
    ],
    [recordHistory, onView],
  )

  return { columns, actions }
}
