'use client'

import { useState, useEffect, useMemo } from 'react'
import Button from '@/components/ui/AppButton';
import { Modal, Form, Spinner, Alert, Badge, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { paymentApi } from '../utils/paymentApi'
import { toArray, fmt, PAYABLE_STATUS_COLORS } from '../utils/helper'

/**
 * Open vendor-bill picker for a supplier payment. A payment settles posted vendor bills — the
 * document whose voucher credited supplier AP with what is owed (after discounts, adjustments,
 * VAT and AIT withheld on the bill). "Remaining" is what the bill still owes after earlier
 * payments and supplier credits (debit notes). If no supplier is provided, lists every open bill
 * grouped by supplier.
 *
 * Returns via onApply: { supplierId, supplierName, allocations: [{ vendor_bill, allocated_amount, bill_no, ait_withheld_on_bill }] }
 */
const AllocationModal = ({ show, companyId, supplierId: lockedSupplier, supplierName: lockedSupplierName, initialAllocations = [], onHide, onApply }) => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [payables, setPayables] = useState([])
  const [supplierId, setSupplierId] = useState(lockedSupplier || '')
  const [amounts, setAmounts] = useState({}) // payable_id -> string

  useEffect(() => {
    if (!show || !companyId) return
    setError('')
    setLoading(true)
    setSupplierId(lockedSupplier || '')
    const seed = {}
    initialAllocations.forEach((a) => { seed[a.vendor_bill] = String(a.allocated_amount) })
    setAmounts(seed)
    paymentApi.payables.open({ company: companyId, supplier: lockedSupplier })
      .then((res) => setPayables(toArray(res?.results ?? res)))
      .catch((e) => setError(e.message || 'Failed to load open vendor bills'))
      .finally(() => setLoading(false))
  }, [show, companyId, lockedSupplier]) // eslint-disable-line react-hooks/exhaustive-deps

  // Distinct suppliers present in the open payables (only used when no supplier is locked).
  const suppliers = useMemo(() => {
    const map = new Map()
    payables.forEach((p) => {
      if (p.supplier && !map.has(p.supplier)) map.set(p.supplier, p.supplier_name || p.supplier)
    })
    return Array.from(map, ([id, name]) => ({ id, name }))
  }, [payables])

  const supplierPayables = useMemo(
    () => (lockedSupplier ? payables : payables.filter((p) => String(p.supplier) === String(supplierId))),
    [payables, supplierId, lockedSupplier],
  )

  const total = useMemo(
    () => supplierPayables.reduce((sum, p) => sum + (parseFloat(amounts[p.vendor_bill_id || p.id]) || 0), 0),
    [supplierPayables, amounts],
  )

  const setAmount = (id, value) => setAmounts((prev) => ({ ...prev, [id]: value }))

  // What this payment may still take from a bill: its open amount less what other in-flight
  // payments already hold (`available`; falls back to `remaining` for older API responses).
  const availableOf = (p) => parseFloat(p.available ?? p.remaining) || 0

  const fillRemaining = (p) => setAmount(p.vendor_bill_id || p.id, String(availableOf(p)))

  const apply = () => {
    const allocations = supplierPayables
      .map((p) => {
        const id = p.vendor_bill_id || p.id
        return {
          vendor_bill: id,
          allocated_amount: parseFloat(amounts[id]) || 0,
          remaining: availableOf(p),
          bill_no: p.bill_no,
          ait_withheld_on_bill: parseFloat(p.ait_withheld_on_bill) || 0,
        }
      })
      .filter((a) => a.allocated_amount > 0)
    if (!supplierId) { setError('Select a supplier.'); return }
    if (allocations.length === 0) { setError('Allocate an amount to at least one vendor bill.'); return }
    const over = allocations.find((a) => a.allocated_amount > a.remaining + 1e-9)
    if (over) { setError(`The allocation to ${over.bill_no} exceeds what is still available on the bill (after other payments awaiting posting).`); return }
    const supplierName = lockedSupplier
      ? lockedSupplierName
      : suppliers.find((s) => String(s.id) === String(supplierId))?.name
    onApply({
      supplierId,
      supplierName,
      allocations: allocations.map(({ remaining, ...rest }) => rest),
    })
  }

  return (
    <Modal show={show} onHide={onHide} size="xl" centered>
      <Modal.Header closeButton>
        <Modal.Title>Select vendor bills to pay</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {error && <Alert variant="danger">{error}</Alert>}
        {loading ? (
          <div className="text-center py-4"><Spinner animation="border" variant="primary" /></div>
        ) : payables.length === 0 ? (
          <p className="text-muted mb-0">No posted vendor bills with an open amount. Goods are paid once the supplier&apos;s bill is posted.</p>
        ) : (
          <>
            {lockedSupplier ? (
              <div className="mb-3 small">
                <span className="text-muted">Supplier:</span> <strong>{lockedSupplierName || lockedSupplier}</strong>
              </div>
            ) : (
              <Form.Group className="mb-3" style={{ maxWidth: 420 }}>
                <Form.Label className="small text-muted mb-1">Supplier</Form.Label>
                <Form.Select value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
                  <option value="">Select a supplier…</option>
                  {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Form.Select>
              </Form.Group>
            )}

            {(supplierId || lockedSupplier) && (
              <div className="table-responsive">
                <Table className="align-middle table-hover">
                  <thead className="bg-light-subtle">
                    <tr>
                      <th>Vendor Bill</th>
                      <th>Source trace</th>
                      <th className="text-end">Bill total</th>
                      <th className="text-end" title="Payments and supplier credits (debit notes) already applied">Paid / credited</th>
                      <th className="text-end">Remaining</th>
                      <th className="text-end" title="Already in other payments that are not yet posted">Reserved</th>
                      <th style={{ width: 180 }} className="text-end">Allocate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {supplierPayables.map((p) => {
                      const id = p.vendor_bill_id || p.id
                      const covered = (parseFloat(p.settled_amount) || 0) + (parseFloat(p.credited_amount) || 0)
                      return (
                        <tr key={id}>
                          <td>
                            <div className="fw-semibold">{p.bill_no}</div>
                            <div className="small text-muted">Invoice {p.supplier_invoice_no || '—'}{p.supplier_invoice_date ? ` · ${p.supplier_invoice_date}` : ''}</div>
                            <Badge bg={PAYABLE_STATUS_COLORS[p.status] || 'secondary'}>{p.status}</Badge>
                            {parseFloat(p.ait_withheld_on_bill) > 0 && (
                              <Badge bg="light" text="dark" className="ms-1" title="AIT was withheld when the bill posted; do not withhold it again on the payment">
                                AIT {fmt(p.ait_withheld_on_bill)} withheld on bill
                              </Badge>
                            )}
                          </td>
                          <td className="small text-muted">
                            {p.requisition_no && <div>Req: {p.requisition_no}</div>}
                            {p.po_no && <div>PO: {p.po_no}</div>}
                            {p.grn_no && <div>GRN: {p.grn_no}</div>}
                          </td>
                          <td className="text-end">{fmt(p.total_amount)}</td>
                          <td className="text-end text-muted">{fmt(covered)}</td>
                          <td className="text-end fw-semibold">{fmt(p.remaining)}</td>
                          <td className="text-end">
                            {parseFloat(p.reserved) > 0 ? (
                              <span className="text-warning" title={`Held by ${(p.reserved_by || []).join(', ')}`}>
                                {fmt(p.reserved)}
                                <div className="small text-muted">{(p.reserved_by || []).join(', ')}</div>
                              </span>
                            ) : <span className="text-muted">—</span>}
                          </td>
                          <td className="text-end">
                            <div className="d-flex gap-1 justify-content-end">
                              <Form.Control
                                type="number" step="0.001" min="0" size="sm" style={{ maxWidth: 120 }}
                                value={amounts[id] ?? ''}
                                onChange={(e) => setAmount(id, e.target.value)}
                                placeholder="0.000"
                              />
                              <Button variant="soft-secondary" size="sm" title="Fill remaining" onClick={() => fillRemaining(p)}>
                                <IconifyIcon icon="solar:download-minimalistic-broken" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </Table>
              </div>
            )}
          </>
        )}
      </Modal.Body>
      <Modal.Footer className="justify-content-between">
        <span className="fw-semibold">Total allocated: {fmt(total)}</span>
        <div className="d-flex gap-2">
          <Button variant="secondary" onClick={onHide}>Cancel</Button>
          <Button variant="primary" onClick={apply} disabled={loading || !(supplierId || lockedSupplier)}>
            <IconifyIcon icon="solar:check-circle-broken" className="" /> Apply
          </Button>
        </div>
      </Modal.Footer>
    </Modal>
  )
}

export default AllocationModal
