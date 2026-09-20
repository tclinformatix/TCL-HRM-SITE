'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import { useState, useEffect, useMemo, useCallback } from 'react'
import Button from '@/components/ui/AppButton'
import { Modal, Form, Spinner, Alert, Row, Col, Table, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { vendorBillApi } from '../utils/vendorBillApi'
import { toArray, toOpt, fmt, BILL_TYPES } from '../utils/helper'

const today = () => new Date().toISOString().slice(0, 10)

const emptyHeader = () => ({
  bill_type: 'GOODS',
  supplier_invoice_no: '',
  supplier_invoice_date: today(),
  supplier_invoice_received_date: '',
  exchange_rate: '',
  other_charges: '',
  remarks: '',
})

/**
 * Create a DRAFT Vendor Bill from billable GRN lines. Pick supplier → pick PO →
 * select GRN lines and confirm billed qty / invoice price → save. Taxes default from
 * the source PO line when left blank. The bill posts the real AP on approval.
 *
 * The PO's line discounts and adjustments come across for the billed quantity: left blank
 * they follow the PO exactly (so a bill on PO terms has no price variance); typed in, they
 * record what the supplier actually invoiced and any difference shows as a variance.
 */

const num = (v) => {
  const n = parseFloat(v)
  return Number.isFinite(n) ? n : 0
}

// A row's PO share for the quantity being billed (the server computes the exact figure,
// including rounding on the final bill; this is the on-screen estimate).
const shareFor = (row, qty, amount) => {
  const available = num(row.available_to_bill)
  return available > 0 ? (num(amount) * num(qty)) / available : 0
}
const VendorBillModal = ({ show, companyId, suppliers = [], onHide, onSaved, showAlert }) => {
  const [header, setHeader] = useState(emptyHeader())
  const [supplierId, setSupplierId] = useState('')
  const [rows, setRows] = useState([])        // billable grn lines for the supplier
  const [poId, setPoId] = useState('')        // selected PO (bill is per-PO)
  const [selected, setSelected] = useState({}) // grn_line -> { include, billed_quantity, invoice_unit_price, vat_percentage, ait_percentage }
  const [loadingRows, setLoadingRows] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!show) return
    setHeader(emptyHeader()); setSupplierId(''); setRows([]); setPoId(''); setSelected({}); setError('')
  }, [show])

  // Load billable GRN lines whenever the supplier changes.
  useEffect(() => {
    if (!show || !supplierId) { setRows([]); setPoId(''); setSelected({}); return }
    setLoadingRows(true)
    vendorBillApi.bills.billableGrns({ supplier: supplierId })
      .then((res) => setRows(toArray(res?.data ?? res?.results ?? res)))
      .catch((e) => setError(e.message || 'Failed to load billable GRN lines'))
      .finally(() => setLoadingRows(false))
  }, [show, supplierId])

  const set = (field) => (e) => setHeader((h) => ({ ...h, [field]: e.target.value }))

  const supplierOptions = useMemo(
    () => toOpt(suppliers, (s) => String(s.id), (s) => s.supplier_name || s.name || s.label),
    [suppliers],
  )

  const fetchSupplierOptions = useCallback(
    async (search) => {
      try {
        const res = await vendorBillApi.lookups.suppliers(companyId, search || '')
        const list = toArray(res?.results ?? res?.data ?? res)
        const results = list.map((s) => ({
          value: String(s.id),
          label: s.supplier_name || s.name || s.label || String(s.id),
        }))
        return { results, next: false }
      } catch (err) {
        console.error('Failed to fetch suppliers:', err)
        return { results: [], next: false }
      }
    },
    [companyId],
  )

  // Distinct POs present in the billable rows.
  const poOptions = useMemo(() => {
    const map = new Map()
    rows.forEach((r) => { if (r.purchase_order && !map.has(r.purchase_order)) map.set(r.purchase_order, r.po_no || r.purchase_order) })
    return Array.from(map, ([value, label]) => ({ value, label }))
  }, [rows])

  const poRows = useMemo(
    () => (poId ? rows.filter((r) => String(r.purchase_order) === String(poId)) : []),
    [rows, poId],
  )

  // A freshly selected row bills everything still available at the PO price.
  const newLine = (r) => ({
    include: true,
    billed_quantity: r.available_to_bill ?? r.received_quantity ?? '',
    invoice_unit_price: r.po_unit_price ?? '',
    vat_percentage: '',
    ait_percentage: '',
    discount_amount: '',
  })

  const toggle = (r) => setSelected((prev) => {
    const id = r.grn_line
    if (prev[id]?.include) {
      const next = { ...prev }; delete next[id]; return next
    }
    return { ...prev, [id]: newLine(r) }
  })

  // Rows already selected keep whatever the user typed into them.
  const selectAll = () => setSelected((prev) => {
    const next = { ...prev }
    poRows.forEach((r) => { if (!next[r.grn_line]?.include) next[r.grn_line] = newLine(r) })
    return next
  })

  const unselectAll = () => setSelected((prev) => {
    const next = { ...prev }
    poRows.forEach((r) => { delete next[r.grn_line] })
    return next
  })

  const setLine = (id, field, value) =>
    setSelected((prev) => ({ ...prev, [id]: { ...prev[id], [field]: value } }))

  const chosen = useMemo(
    () => poRows.filter((r) => selected[r.grn_line]?.include),
    [poRows, selected],
  )

  // PO adjustments carried by the chosen lines, summed per PO adjustment.
  const [adjustmentOverrides, setAdjustmentOverrides] = useState({}) // po_adjustment -> amount string
  useEffect(() => { setAdjustmentOverrides({}) }, [poId])
  const expectedAdjustments = useMemo(() => {
    const map = new Map()
    chosen.forEach((r) => {
      const qty = selected[r.grn_line]?.billed_quantity
      ;(r.expected_adjustments || []).forEach((a) => {
        const prev = map.get(a.po_adjustment) || { ...a, amount: 0 }
        prev.amount += shareFor(r, qty, a.amount)
        map.set(a.po_adjustment, prev)
      })
    })
    return Array.from(map.values())
  }, [chosen, selected])

  const estimate = useMemo(() => {
    let goods = 0
    let discount = 0
    chosen.forEach((r) => {
      const l = selected[r.grn_line]
      goods += num(l.billed_quantity) * num(l.invoice_unit_price)
      discount += l.discount_amount !== '' && l.discount_amount != null
        ? num(l.discount_amount)
        : shareFor(r, l.billed_quantity, r.expected_discount)
    })
    const adjustments = expectedAdjustments.reduce((sum, a) => {
      const override = adjustmentOverrides[a.po_adjustment]
      const amount = override !== undefined && override !== '' ? num(override) : a.amount
      return sum + (a.direction === 'DEDUCT' ? -amount : amount)
    }, 0)
    return { goods, discount, adjustments, net: goods - discount + adjustments + num(header.other_charges) }
  }, [chosen, selected, expectedAdjustments, adjustmentOverrides, header.other_charges])

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!supplierId) return setError('Select a supplier.')
    if (!poId) return setError('Select a purchase order.')
    if (!header.supplier_invoice_no.trim()) return setError('Supplier invoice no is required.')
    if (!header.supplier_invoice_date) return setError('Supplier invoice date is required.')
    if (chosen.length === 0) return setError('Select at least one GRN line to bill.')

    const line_items = chosen.map((r) => {
      const l = selected[r.grn_line]
      const li = {
        grn_line: r.grn_line,
        billed_quantity: parseFloat(l.billed_quantity) || 0,
        invoice_unit_price: parseFloat(l.invoice_unit_price) || 0,
      }
      if (l.vat_percentage !== '' && l.vat_percentage != null) li.vat_percentage = parseFloat(l.vat_percentage)
      if (l.ait_percentage !== '' && l.ait_percentage != null) li.ait_percentage = parseFloat(l.ait_percentage)
      // Blank follows the PO's discount share for this quantity (computed exactly on the server).
      if (l.discount_amount !== '' && l.discount_amount != null) li.discount_amount = parseFloat(l.discount_amount)
      return li
    })

    const invalid = line_items.find((li) => li.billed_quantity <= 0)
    if (invalid) return setError('Billed quantity must be greater than zero on every selected line.')

    const payload = {
      purchase_order: poId,
      bill_type: header.bill_type,
      supplier: supplierId,
      supplier_invoice_no: header.supplier_invoice_no.trim(),
      supplier_invoice_date: header.supplier_invoice_date,
      supplier_invoice_received_date: header.supplier_invoice_received_date || null,
      exchange_rate: header.exchange_rate || null,
      other_charges: header.other_charges || 0,
      remarks: header.remarks,
      line_items,
      adjustments: Object.entries(adjustmentOverrides)
        .filter(([, amount]) => amount !== '' && amount != null)
        .map(([po_adjustment, amount]) => ({ po_adjustment, amount: parseFloat(amount) })),
    }
    if (payload.adjustments.some((a) => !Number.isFinite(a.amount) || a.amount < 0)) {
      return setError('Adjustment amounts must be zero or more.')
    }

    try {
      setBusy(true)
      const created = await vendorBillApi.bills.create(payload)
      showAlert('Vendor Bill created', 'success')
      onSaved?.(created?.data ?? created)
    } catch (err) {
      setError(err.message || 'Failed to create vendor bill')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} size="xl" centered backdrop="static">
      <Form onSubmit={submit}>
        <Modal.Header closeButton>
          <Modal.Title>New Vendor Bill</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {error && <Alert variant="danger">{error}</Alert>}

          <Row className="g-3">
            <Col md={4}>
              <UniversalSearchableDropdown
                label="Supplier"
                required
                name="supplier"
                value={supplierId}
                onChange={(e) => { setSupplierId(e.target.value); setPoId(''); setSelected({}) }}
                options={supplierOptions}
                fetchOptions={fetchSupplierOptions}
                serverSearch
                placeholder="Select a supplier…"
                showIcon={false}
              />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown
                label="Purchase Order"
                required
                name="purchase_order"
                value={poId}
                onChange={(e) => { setPoId(e.target.value); setSelected({}) }}
                options={poOptions}
                placeholder={loadingRows ? 'Loading billable GRNs…' : 'Select a PO…'}
                disabled={!supplierId || loadingRows}
                loading={loadingRows}
                showIcon={false}
              />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown
                label="Bill Type"
                name="bill_type"
                value={header.bill_type}
                onChange={set('bill_type')}
                options={BILL_TYPES}
                isClearable={false}
                showIcon={false}
              />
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
              <Form.Label>Exchange Rate (optional)</Form.Label>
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
                <div className="d-flex align-items-center justify-content-between gap-2 mb-2 flex-wrap">
                  <div className="small text-muted">
                    Billable GRN lines {poId ? '' : '— select a PO to list its received goods'}
                  </div>
                  {poId && poRows.length > 0 && (
                    <div className="d-flex gap-2">
                      <Button variant="soft-secondary" size="sm" type="button" icon="solar:close-square-broken"
                        onClick={unselectAll} disabled={busy || chosen.length === 0}>
                        Unselect All
                      </Button>
                      <Button variant="soft-primary" size="sm" type="button" icon="solar:check-square-broken"
                        onClick={selectAll} disabled={busy || chosen.length === poRows.length}>
                        Select All
                      </Button>
                    </div>
                  )}
                </div>
                {poId && poRows.length === 0 ? (
                  <div className="text-muted p-2">No billable GRN lines for this PO.</div>
                ) : poId ? (
                  <div className="table-responsive">
                    <Table size="sm" className="align-middle mb-0">
                      <thead>
                        <tr>
                          <th style={{ width: 40 }} />
                          <th>Item</th><th>GRN</th>
                          <th className="text-end">Available</th>
                          <th className="text-end" style={{ width: 120 }}>Bill Qty</th>
                          <th className="text-end" style={{ width: 130 }}>Inv. Price</th>
                          <th className="text-end" style={{ width: 120 }} title="Blank follows the PO line discount for this quantity">Discount</th>
                          <th className="text-end" style={{ width: 90 }}>VAT %</th>
                          <th className="text-end" style={{ width: 90 }}>AIT %</th>
                        </tr>
                      </thead>
                      <tbody>
                        {poRows.map((r) => {
                          const l = selected[r.grn_line]
                          const on = !!l?.include
                          return (
                            <tr key={r.grn_line} className={on ? 'table-active' : ''}>
                              <td><Form.Check type="checkbox" checked={on} onChange={() => toggle(r)} /></td>
                              <td>{r.item_name || r.item || '—'}</td>
                              <td className="small text-muted">{r.grn_no}</td>
                              <td className="text-end">{fmt(r.available_to_bill)}</td>
                              <td className="text-end">
                                <Form.Control size="sm" type="number" step="0.001" min="0" disabled={!on}
                                  value={l?.billed_quantity ?? ''} onChange={(e) => setLine(r.grn_line, 'billed_quantity', e.target.value)} />
                              </td>
                              <td className="text-end">
                                <Form.Control size="sm" type="number" step="0.000001" min="0" disabled={!on}
                                  value={l?.invoice_unit_price ?? ''} onChange={(e) => setLine(r.grn_line, 'invoice_unit_price', e.target.value)} />
                              </td>
                              <td className="text-end">
                                <Form.Control size="sm" type="number" step="0.001" min="0" disabled={!on}
                                  placeholder={on ? fmt(shareFor(r, l?.billed_quantity, r.expected_discount)) : 'PO'}
                                  value={l?.discount_amount ?? ''} onChange={(e) => setLine(r.grn_line, 'discount_amount', e.target.value)} />
                              </td>
                              <td className="text-end">
                                <Form.Control size="sm" type="number" step="0.01" min="0" disabled={!on} placeholder={r.vat_percentage != null ? String(Number(r.vat_percentage)) : 'PO'}
                                  value={l?.vat_percentage ?? ''} onChange={(e) => setLine(r.grn_line, 'vat_percentage', e.target.value)} />
                              </td>
                              <td className="text-end">
                                <Form.Control size="sm" type="number" step="0.01" min="0" disabled={!on} placeholder={r.ait_percentage != null ? String(Number(r.ait_percentage)) : 'PO'}
                                  value={l?.ait_percentage ?? ''} onChange={(e) => setLine(r.grn_line, 'ait_percentage', e.target.value)} />
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </Table>
                  </div>
                ) : null}
              </div>
            </Col>

            {expectedAdjustments.length > 0 && (
              <Col xs={12}>
                <div className="border rounded p-2">
                  <div className="small text-muted mb-2">
                    PO charges &amp; deductions for the billed quantity — leave blank to follow the PO; type the invoiced
                    amount if the supplier billed a different figure (the difference shows as a variance).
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
                      {expectedAdjustments.map((a) => (
                        <tr key={a.po_adjustment}>
                          <td>
                            <span className={`font-monospace fw-bold me-1 ${a.direction === 'DEDUCT' ? 'text-danger' : 'text-success'}`}>
                              {a.direction === 'DEDUCT' ? '−' : '+'}
                            </span>
                            {a.name}
                          </td>
                          <td className="small text-muted">{a.in_item_cost ? 'In item cost (clears GR-IR)' : 'Not in item cost (expense account)'}</td>
                          <td className="text-end font-monospace">{fmt(a.amount)}</td>
                          <td className="text-end">
                            <Form.Control size="sm" type="number" step="0.001" min="0" placeholder={fmt(a.amount)}
                              value={adjustmentOverrides[a.po_adjustment] ?? ''}
                              onChange={(e) => setAdjustmentOverrides((prev) => ({ ...prev, [a.po_adjustment]: e.target.value }))} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              </Col>
            )}
          </Row>
        </Modal.Body>
        <Modal.Footer className="justify-content-between">
          <span className="fw-semibold">
            <Badge bg="info" className="me-2">{chosen.length} line(s)</Badge>
            Est. before tax: {fmt(estimate.net)}
            <span className="text-muted small ms-1">
              (goods {fmt(estimate.goods)} − discount {fmt(estimate.discount)} ± adjustments {fmt(estimate.adjustments)}; VAT/AIT added on save)
            </span>
          </span>
          <div className="d-flex gap-2">
            <Button variant="secondary" type="button" onClick={onHide} disabled={busy}>Cancel</Button>
            <Button variant="primary" type="submit" disabled={busy}>
              {busy ? <><Spinner animation="border" size="sm" className="" />Saving…</> : <><IconifyIcon icon="solar:diskette-broken" className="" />Create Draft</>}
            </Button>
          </div>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default VendorBillModal
