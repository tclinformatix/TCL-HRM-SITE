'use client'

import { Badge, Form, OverlayTrigger, Table, Tooltip } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { fmt } from '../utils/helper'

const num = (v) => parseFloat(v) || 0

// One colour per slice of what a bill owes. Order = the order the money arrived.
const SLICES = [
  { key: 'paid', label: 'Paid', className: 'bg-success' },
  { key: 'credited', label: 'Debit notes', className: 'bg-secondary' },
  { key: 'adjusted', label: 'Advance / credit adjusted', className: 'bg-info' },
  { key: 'reserved', label: 'Held by other payments', className: 'bg-warning' },
  { key: 'this_payment', label: 'This payment', className: 'bg-primary' },
]

const daysSince = (iso) => {
  if (!iso) return null
  const ms = Date.now() - new Date(`${iso}T00:00:00`).getTime()
  return Math.max(0, Math.floor(ms / 86400000))
}

const ageVariant = (days) => {
  if (days == null) return 'light'
  if (days > 90) return 'danger'
  if (days > 60) return 'warning'
  if (days > 30) return 'info'
  return 'light'
}

/** Stacked bar: how much of the bill is already covered, and what this payment adds. */
const CoverageBar = ({ row }) => {
  const total = num(row.total)
  if (total <= 0) return null
  return (
    <div className="d-flex rounded overflow-hidden bg-light" style={{ height: 8, minWidth: 140 }} aria-hidden>
      {SLICES.map((s) => {
        const width = Math.min(100, (num(row[s.key]) / total) * 100)
        return width > 0 ? <div key={s.key} className={s.className} style={{ width: `${width}%`, transition: 'width .35s ease' }} /> : null
      })}
    </div>
  )
}

export const WaterfallLegend = () => (
  <div className="d-flex flex-wrap gap-3 small text-muted">
    {SLICES.map((s) => (
      <span key={s.key} className="d-inline-flex align-items-center gap-1">
        <span className={`d-inline-block rounded ${s.className}`} style={{ width: 10, height: 10 }} />{s.label}
      </span>
    ))}
  </div>
)

/**
 * The supplier's open bills, oldest first, and how a lump sum pours into them. Each row shows
 * the bill's coverage bar, its age, whether it is on hold or partly held by other payments, and
 * the amount this payment puts on it. Rows can be skipped (excluded from FIFO) or pinned to a
 * hand-typed amount; FIFO then fills the rest.
 */
const BillWaterfall = ({ rows = [], skipped = [], excluded = [], pinned = {}, onToggleExclude, onPin, disabled }) => {
  const skippedReason = Object.fromEntries(skipped.map((s) => [s.vendor_bill, s.reason]))
  if (!rows.length) {
    return <p className="text-muted mb-0">No posted bills with an open amount for this supplier in the selected scope.</p>
  }
  return (
    <div className="table-responsive">
      <Table size="sm" className="align-middle mb-0">
        <thead className="bg-light-subtle small">
          <tr>
            <th style={{ width: 36 }} title="Include in oldest-first allocation">Use</th>
            <th>Bill</th>
            <th>Coverage</th>
            <th className="text-end">Bill total</th>
            <th className="text-end">Available</th>
            <th className="text-end" style={{ width: 170 }}>This payment</th>
            <th className="text-end">Left after</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const id = row.vendor_bill
            const isExcluded = excluded.includes(id)
            const isPinned = pinned[id] != null
            const days = daysSince(row.supplier_invoice_date)
            const reason = skippedReason[id]
            const thisPayment = num(row.this_payment)
            return (
              <tr key={id} className={isExcluded || row.payment_hold ? 'opacity-50' : ''}>
                <td>
                  <Form.Check type="checkbox" checked={!isExcluded} disabled={disabled}
                    onChange={() => onToggleExclude?.(id)} aria-label={`Include ${row.bill_no}`} />
                </td>
                <td>
                  <div className="fw-semibold">{row.bill_no}</div>
                  <div className="small text-muted">
                    Inv {row.supplier_invoice_no || '—'}{row.po_no ? ` · PO ${row.po_no}` : ''}
                  </div>
                  <div className="d-flex flex-wrap gap-1 mt-1">
                    {days != null && <Badge bg={ageVariant(days)} text={ageVariant(days) === 'light' ? 'dark' : undefined}>{days}d old</Badge>}
                    {row.payment_hold && (
                      <OverlayTrigger overlay={<Tooltip>{row.hold_reason || 'On payment hold'}</Tooltip>}>
                        <Badge bg="danger"><IconifyIcon icon="solar:hand-stars-broken" className="me-1" />On hold</Badge>
                      </OverlayTrigger>
                    )}
                    {num(row.reserved) > 0 && (
                      <OverlayTrigger overlay={<Tooltip>Held by {(row.reserved_by || []).join(', ')}</Tooltip>}>
                        <Badge bg="warning" text="dark">{fmt(row.reserved)} held</Badge>
                      </OverlayTrigger>
                    )}
                    {num(row.ait_withheld_on_bill) > 0 && <Badge bg="light" text="dark">AIT on bill</Badge>}
                    {reason && !row.payment_hold && <Badge bg="light" text="dark">{reason}</Badge>}
                  </div>
                </td>
                <td style={{ minWidth: 160 }}><CoverageBar row={row} /></td>
                <td className="text-end">{fmt(row.total)}</td>
                <td className="text-end">{fmt(row.available)}</td>
                <td className="text-end">
                  <div className="d-flex gap-1 justify-content-end align-items-center">
                    <Form.Control type="number" step="0.001" min="0" size="sm" style={{ maxWidth: 120 }}
                      className={isPinned ? 'border-primary' : ''}
                      value={isPinned ? pinned[id] : (thisPayment ? row.this_payment : '')}
                      placeholder="auto" disabled={disabled || isExcluded}
                      onChange={(e) => onPin?.(id, e.target.value)}
                      title={isPinned ? 'Pinned by you — oldest-first fills the rest' : 'Filled oldest-first; type to pin an amount'} />
                    {isPinned && (
                      <button type="button" className="btn btn-sm btn-link p-0" title="Unpin (let oldest-first decide)"
                        onClick={() => onPin?.(id, null)}>
                        <IconifyIcon icon="solar:pin-broken" />
                      </button>
                    )}
                  </div>
                </td>
                <td className={`text-end ${num(row.after) <= 0 ? 'text-success fw-semibold' : ''}`}>
                  {num(row.after) <= 0 ? 'Cleared' : fmt(row.after)}
                </td>
              </tr>
            )
          })}
        </tbody>
      </Table>
    </div>
  )
}

export default BillWaterfall
