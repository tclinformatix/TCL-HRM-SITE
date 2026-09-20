'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { Modal, Form, Spinner, Alert, Row, Col, Table, Badge } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import { vendorBillApi } from '../utils/vendorBillApi'
import { fmt } from '../utils/helper'

/**
 * Edit a DRAFT Vendor Bill — the only status the API lets through
 * (VendorBillService.update_bill refuses anything else).
 *
 * What the server accepts, and therefore what this form exposes:
 *   • header — supplier invoice no / dates, exchange rate, unplanned charges, remarks
 *   • existing lines (by line id) — billed qty, invoice price, discount, VAT %, AIT %
 *   • PO adjustments — the invoiced amount for a charge/deduction the PO carries
 * Supplier, PO and the set of billed GRN lines are fixed at creation, so they show read-only.
 *
 * Only fields the user actually changed are sent. That matters: the server re-derives a
 * line's PO discount share when the quantity moves and the discount was still the PO share,
 * and it re-derives every adjustment that has not been overridden. Echoing back untouched
 * values would freeze those at the old quantity and record them as variances.
 */

const num = (v) => {
  const n = parseFloat(v)
  return Number.isFinite(n) ? n : 0
}

// '' / null / undefined all mean "not filled in"; 0 is a real value.
const blank = (v) => v === '' || v === null || v === undefined

const str = (v) => (blank(v) ? '' : String(v))

// Number-aware equality so "12.500" and 12.5 don't read as an edit.
const same = (a, b) => {
  if (blank(a) && blank(b)) return true
  if (blank(a) || blank(b)) return false
  const [x, y] = [parseFloat(a), parseFloat(b)]
  if (Number.isFinite(x) && Number.isFinite(y)) return Math.abs(x - y) < 1e-9
  return String(a) === String(b)
}

const headerFrom = (bill) => ({
  supplier_invoice_no: bill?.supplier_invoice_no || '',
  supplier_invoice_date: bill?.supplier_invoice_date || '',
  supplier_invoice_received_date: bill?.supplier_invoice_received_date || '',
  exchange_rate: str(bill?.exchange_rate),
  other_charges: str(bill?.other_charges),
  remarks: bill?.remarks || '',
})

const LINE_FIELDS = ['billed_quantity', 'invoice_unit_price', 'discount_amount', 'vat_percentage', 'ait_percentage']

const lineFrom = (line) => Object.fromEntries(LINE_FIELDS.map((f) => [f, str(line[f])]))

const VendorBillEditModal = ({ show, billId, onHide, onSaved, showAlert }) => {
  const [bill, setBill] = useState(null)
  const [header, setHeader] = useState(headerFrom(null))
  const [lines, setLines] = useState({})               // line id -> editable figures
  const [adjustments, setAdjustments] = useState({})   // adjustment id -> invoiced amount
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // The list row carries only summary fields, so always load the full bill.
  const load = useCallback(async () => {
    try {
      setLoading(true)
      setError('')
      const res = await vendorBillApi.bills.detail(billId)
      const data = res?.data ?? res
      setBill(data)
      setHeader(headerFrom(data))
      setLines(Object.fromEntries((data?.line_items || []).map((l) => [l.id, lineFrom(l)])))
      setAdjustments(Object.fromEntries((data?.adjustments || []).map((a) => [a.id, str(a.amount)])))
    } catch (err) {
      setError(err.message || 'Failed to load the bill')
    } finally {
      setLoading(false)
    }
  }, [billId])

  useEffect(() => {
    if (!show || !billId) {
      setBill(null)
      setLines({})
      setAdjustments({})
      setError('')
      return
    }
    load()
  }, [show, billId, load])

  const set = (field) => (e) => setHeader((h) => ({ ...h, [field]: e.target.value }))
  const setLine = (id, field, value) =>
    setLines((prev) => ({ ...prev, [id]: { ...prev[id], [field]: value } }))

  const lineItems = useMemo(() => bill?.line_items || [], [bill])
  const billAdjustments = useMemo(() => bill?.adjustments || [], [bill])

  // Running estimate of what the edits add up to, before tax.
  const estimate = useMemo(() => {
    let goods = 0
    let discount = 0
    lineItems.forEach((l) => {
      const edited = lines[l.id] || {}
      goods += num(edited.billed_quantity) * num(edited.invoice_unit_price)
      discount += num(blank(edited.discount_amount) ? l.discount_amount : edited.discount_amount)
    })
    const adjusted = billAdjustments.reduce((sum, a) => {
      const typed = adjustments[a.id]
      const amount = blank(typed) ? num(a.amount) : num(typed)
      return sum + (a.direction === 'DEDUCT' ? -amount : amount)
    }, 0)
    return { goods, discount, adjusted, net: goods - discount + adjusted + num(header.other_charges) }
  }, [lineItems, lines, billAdjustments, adjustments, header.other_charges])

  const buildPayload = () => {
    const payload = {}

    const original = headerFrom(bill)
    Object.keys(original).forEach((field) => {
      if (same(header[field], original[field])) return
      if (field === 'supplier_invoice_received_date') {
        payload[field] = header[field] || null
      } else if (field === 'other_charges') {
        payload[field] = num(header[field])
      } else if (field === 'exchange_rate') {
        payload[field] = header[field] || null
      } else {
        payload[field] = typeof header[field] === 'string' ? header[field].trim() : header[field]
      }
    })

    // Only changed figures per line — see the note at the top of this file.
    const line_items = []
    lineItems.forEach((l) => {
      const edited = lines[l.id] || {}
      const changed = {}
      LINE_FIELDS.forEach((field) => {
        if (!blank(edited[field]) && !same(edited[field], l[field])) changed[field] = parseFloat(edited[field])
      })
      if (Object.keys(changed).length) {
        line_items.push({
          id: l.id,
          ...changed,
        })
      }
    })
    if (line_items.length) payload.line_items = line_items

    // An untouched adjustment is left out so the server keeps it following the PO share.
    // Clearing the box asks for exactly that, explicitly.
    const adjustmentRows = []
    billAdjustments.forEach((a) => {
      const typed = adjustments[a.id]
      if (blank(typed)) {
        if (a.amount_overridden) adjustmentRows.push({ id: a.id, po_adjustment: a.po_adjustment, reset: true })
        return
      }
      if (!same(typed, a.amount)) {
        adjustmentRows.push({
          id: a.id,
          po_adjustment: a.po_adjustment,
          amount: parseFloat(typed),
        })
      }
    })
    if (adjustmentRows.length) payload.adjustments = adjustmentRows

    return payload
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!header.supplier_invoice_no.trim()) return setError('Supplier invoice no is required.')
    if (!header.supplier_invoice_date) return setError('Supplier invoice date is required.')

    const badQty = lineItems.find((l) => {
      const qty = lines[l.id]?.billed_quantity
      return !blank(qty) && num(qty) <= 0
    })
    if (badQty) return setError(`Line ${badQty.line_no}: billed quantity must be greater than zero.`)

    const badDiscount = lineItems.find((l) => num(lines[l.id]?.discount_amount) < 0)
    if (badDiscount) return setError(`Line ${badDiscount.line_no}: discount cannot be negative.`)

    const badAdjustment = billAdjustments.find((a) => {
      const typed = adjustments[a.id]
      return !blank(typed) && (!Number.isFinite(parseFloat(typed)) || parseFloat(typed) < 0)
    })
    if (badAdjustment) return setError(`${badAdjustment.name}: amount must be zero or more.`)

    const payload = buildPayload()
    if (Object.keys(payload).length === 0) {
      return setError('Nothing has changed.')
    }

    try {
      setBusy(true)
      const saved = await vendorBillApi.bills.update(billId, payload)
      showAlert?.('Vendor Bill updated', 'success')
      onSaved?.(saved?.data ?? saved)
    } catch (err) {
      setError(err.message || 'Failed to update vendor bill')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} size="xl" centered backdrop="static">
      <Form onSubmit={submit}>
        <Modal.Header closeButton>
          <Modal.Title className="d-flex align-items-center gap-2">
            <span>Edit Vendor Bill</span>
            {bill?.bill_no && <span className="font-monospace fs-16 text-muted">{bill.bill_no}</span>}
            {bill?.status && <Badge bg="secondary">{bill.status_display || bill.status}</Badge>}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {error && <Alert variant="danger">{error}</Alert>}

          {loading || !bill ? (
            <div className="text-center py-5">
              <Spinner animation="border" size="sm" className="me-2" />
              Loading bill…
            </div>
          ) : (
            <Row className="g-3">
              <Col xs={12}>
                <div className="small text-muted">
                  Supplier <span className="fw-semibold text-dark">{bill.supplier_name || '—'}</span>
                  {' · '}PO <span className="fw-semibold text-dark font-monospace">{bill.po_no || '—'}</span>
                  {' · '}Type <span className="fw-semibold text-dark">{bill.bill_type_display || bill.bill_type}</span>
                  <span className="ms-1">— fixed when the bill was created.</span>
                </div>
              </Col>

              <Col md={4}>
                <Form.Label>Supplier Invoice No <span className="text-danger">*</span></Form.Label>
                <Form.Control value={header.supplier_invoice_no} onChange={set('supplier_invoice_no')} placeholder="e.g. INV-2026-001" />
              </Col>
              <Col md={4}>
                <Form.Label>Invoice Date <span className="text-danger">*</span></Form.Label>
                <UniversalDatePicker type="date" value={header.supplier_invoice_date} onChange={set('supplier_invoice_date')} />
              </Col>
              <Col md={4}>
                <Form.Label>Invoice Received Date</Form.Label>
                <UniversalDatePicker type="date" value={header.supplier_invoice_received_date} onChange={set('supplier_invoice_received_date')} />
              </Col>

              <Col md={4}>
                <Form.Label>Exchange Rate</Form.Label>
                <Form.Control type="number" step="0.000001" min="0" value={header.exchange_rate} onChange={set('exchange_rate')} placeholder="from PO" />
              </Col>
              <Col md={4}>
                <Form.Label title="Anything the supplier invoiced that is not on the PO. Posted as purchase price variance.">
                  Unplanned Charges <span className="text-muted small">(price variance)</span>
                </Form.Label>
                <Form.Control type="number" step="0.001" min="0" value={header.other_charges} onChange={set('other_charges')} placeholder="0.000" />
              </Col>
              <Col md={4}>
                <Form.Label>Remarks</Form.Label>
                <Form.Control value={header.remarks} onChange={set('remarks')} />
              </Col>

              <Col xs={12}>
                <div className="border rounded p-2 bg-light-subtle">
                  <div className="small text-muted mb-2">
                    Billed lines — the GRN receipts this bill was raised against. To bill a different
                    receipt, reject this draft and raise a new bill.
                  </div>
                  {lineItems.length === 0 ? (
                    <div className="text-muted p-2">This bill has no line items.</div>
                  ) : (
                    <div className="table-responsive">
                      <Table size="sm" className="align-middle mb-0">
                        <thead>
                          <tr>
                            <th style={{ width: 40 }}>#</th>
                            <th>Item</th><th>GRN</th>
                            <th className="text-end">Received</th>
                            <th className="text-end" style={{ width: 120 }}>Bill Qty</th>
                            <th className="text-end" style={{ width: 130 }}>Inv. Price</th>
                            <th className="text-end" style={{ width: 120 }} title="Clear the box and the PO share follows the billed quantity you set">Discount</th>
                            <th className="text-end" style={{ width: 90 }}>VAT %</th>
                            <th className="text-end" style={{ width: 90 }}>AIT %</th>
                          </tr>
                        </thead>
                        <tbody>
                          {lineItems.map((l) => {
                            const edited = lines[l.id] || {}
                            return (
                              <tr key={l.id}>
                                <td className="font-monospace text-muted">{l.line_no ?? '—'}</td>
                                <td>{l.item_name || l.item || '—'}</td>
                                <td className="small text-muted">{l.grn_no || '—'}</td>
                                <td className="text-end">{fmt(l.received_quantity)}</td>
                                <td className="text-end">
                                  <Form.Control size="sm" type="number" step="0.001" min="0"
                                    value={edited.billed_quantity ?? ''}
                                    onChange={(e) => setLine(l.id, 'billed_quantity', e.target.value)} />
                                </td>
                                <td className="text-end">
                                  <Form.Control size="sm" type="number" step="0.000001" min="0"
                                    placeholder={l.po_unit_price != null ? fmt(l.po_unit_price) : ''}
                                    value={edited.invoice_unit_price ?? ''}
                                    onChange={(e) => setLine(l.id, 'invoice_unit_price', e.target.value)} />
                                </td>
                                <td className="text-end">
                                  <Form.Control size="sm" type="number" step="0.001" min="0"
                                    title={l.expected_discount_amount != null ? `PO share: ${fmt(l.expected_discount_amount)}` : undefined}
                                    placeholder={l.expected_discount_amount != null ? fmt(l.expected_discount_amount) : 'PO'}
                                    value={edited.discount_amount ?? ''}
                                    onChange={(e) => setLine(l.id, 'discount_amount', e.target.value)} />
                                </td>
                                <td className="text-end">
                                  <Form.Control size="sm" type="number" step="0.01" min="0"
                                    value={edited.vat_percentage ?? ''}
                                    onChange={(e) => setLine(l.id, 'vat_percentage', e.target.value)} />
                                </td>
                                <td className="text-end">
                                  <Form.Control size="sm" type="number" step="0.01" min="0"
                                    value={edited.ait_percentage ?? ''}
                                    onChange={(e) => setLine(l.id, 'ait_percentage', e.target.value)} />
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </Table>
                    </div>
                  )}
                </div>
              </Col>

              {billAdjustments.length > 0 && (
                <Col xs={12}>
                  <div className="border rounded p-2">
                    <div className="small text-muted mb-2">
                      PO charges &amp; deductions for the billed quantity — clear a box to follow the PO;
                      type the invoiced amount if the supplier billed a different figure (the difference
                      shows as a variance).
                    </div>
                    <Table size="sm" className="align-middle mb-0">
                      <thead>
                        <tr>
                          <th>Adjustment</th>
                          <th>Treatment</th>
                          <th className="text-end">Per PO</th>
                          <th className="text-end" style={{ width: 160 }}>Invoiced</th>
                        </tr>
                      </thead>
                      <tbody>
                        {billAdjustments.map((a) => (
                          <tr key={a.id}>
                            <td>
                              <span className={`font-monospace fw-bold me-1 ${a.direction === 'DEDUCT' ? 'text-danger' : 'text-success'}`}>
                                {a.direction === 'DEDUCT' ? '−' : '+'}
                              </span>
                              {a.name}
                            </td>
                            <td className="small text-muted">{a.in_item_cost ? 'In item cost (clears GR-IR)' : 'Not in item cost (expense account)'}</td>
                            <td className="text-end font-monospace">{fmt(a.expected_amount)}</td>
                            <td className="text-end">
                              <Form.Control size="sm" type="number" step="0.001" min="0"
                                placeholder={fmt(a.expected_amount)}
                                value={adjustments[a.id] ?? ''}
                                onChange={(e) => setAdjustments((prev) => ({ ...prev, [a.id]: e.target.value }))} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </div>
                </Col>
              )}
            </Row>
          )}
        </Modal.Body>
        <Modal.Footer className="justify-content-between">
          <span className="fw-semibold">
            <Badge bg="info" className="me-2">{lineItems.length} line(s)</Badge>
            Est. before tax: {fmt(estimate.net)}
            <span className="text-muted small ms-1">
              (goods {fmt(estimate.goods)} − discount {fmt(estimate.discount)} ± adjustments {fmt(estimate.adjusted)}; VAT/AIT recomputed on save)
            </span>
          </span>
          <div className="d-flex gap-2">
            <Button variant="secondary" type="button" onClick={onHide} disabled={busy}>Cancel</Button>
            <Button variant="primary" type="submit" disabled={busy || loading || !bill}>
              {busy ? <><Spinner animation="border" size="sm" />Saving…</> : <><IconifyIcon icon="solar:diskette-broken" />Save Changes</>}
            </Button>
          </div>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default VendorBillEditModal
