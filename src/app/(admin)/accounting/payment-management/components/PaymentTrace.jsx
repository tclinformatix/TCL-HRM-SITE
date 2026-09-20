'use client'

import { Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { fmt, PAYABLE_STATUS_COLORS } from '../utils/helper'

const Step = ({ icon, label, value, sub }) => {
  if (!value) return null
  return (
    <div className="d-flex align-items-center gap-2 px-2 py-1 rounded bg-light-subtle">
      <IconifyIcon icon={icon} className="fs-18 text-primary" />
      <div className="lh-sm">
        <div className="text-muted" style={{ fontSize: 10 }}>{label}</div>
        <div className="fw-semibold small">{value}</div>
        {sub && <div className="text-muted" style={{ fontSize: 10 }}>{sub}</div>}
      </div>
    </div>
  )
}

const Arrow = () => <IconifyIcon icon="solar:alt-arrow-right-broken" className="text-muted" />

/**
 * Source-document trace for one settlement target — the Procure-to-Pay chain
 * (Requisition → PO → GRN → Vendor Bill) from the backend `bill_trace` (a paid vendor bill) or,
 * for payments made before bills were paid directly, `payable_trace` (a receipt payable).
 * Read-only; used in the payment detail allocations table.
 */
const PaymentTrace = ({ trace }) => {
  if (!trace) return <span className="text-muted small">Non-procurement allocation</span>

  const isBill = !!trace.vendor_bill_id
  const bills = isBill
    ? [{ bill_no: trace.bill_no, payment_status: trace.status }]
    : (trace.vendor_bills || [])
  const rollup = trace.po_payment_rollup

  return (
    <div className="d-flex flex-column gap-2">
      <div className="d-flex align-items-center gap-2 flex-wrap">
        <Step icon="solar:clipboard-list-broken" label="Requisition" value={trace.requisition_no} />
        {trace.requisition_no && trace.po_no && <Arrow />}
        <Step icon="solar:cart-large-2-broken" label="Purchase Order" value={trace.po_no} sub={trace.po_status} />
        {trace.po_no && trace.grn_no && <Arrow />}
        <Step icon="solar:box-broken" label="GRN" value={trace.grn_no} />
        {trace.grn_no && bills.length > 0 && <Arrow />}
        {bills.length > 0 && (
          <Step
            icon="solar:bill-list-broken"
            label="Vendor Bill"
            value={bills.map((b) => b.bill_no).join(', ')}
            sub={bills.map((b) => b.payment_status).join(', ')}
          />
        )}
      </div>

      <div className="d-flex align-items-center gap-3 flex-wrap small">
        <span><span className="text-muted">Supplier:</span> <strong>{trace.supplier_name || '—'}</strong></span>
        <span><span className="text-muted">{isBill ? 'Bill total:' : 'Payable:'}</span> {fmt(trace.total_amount)}</span>
        <span><span className="text-muted">Settled:</span> {fmt(trace.settled_amount)}</span>
        {isBill && Number(trace.credited_amount) > 0 && (
          <span><span className="text-muted">Supplier credits:</span> {fmt(trace.credited_amount)}</span>
        )}
        <span><span className="text-muted">Remaining:</span> {fmt(trace.remaining)}</span>
        <Badge bg={PAYABLE_STATUS_COLORS[trace.status] || 'secondary'}>{trace.status}</Badge>
        {rollup && (
          <span className="text-muted">
            PO settled {fmt(rollup.settled_amount)} / {fmt(rollup.total_amount)}
            {rollup.fully_paid && <Badge bg="success" className="ms-1">PO fully paid</Badge>}
          </span>
        )}
      </div>
    </div>
  )
}

export default PaymentTrace
