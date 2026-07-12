'use client'

import { useState, useEffect, useMemo } from 'react'
import Button from '@/components/ui/AppButton';
import { Modal, Form, Spinner, Alert, Badge, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { paymentApi } from '../utils/paymentApi'
import { toArray, fmt, PAYABLE_STATUS_COLORS } from '../utils/helper'

/**
 * Open-payable picker for a vendor payment, scoped to a chosen supplier. The
 * payables carry the full Requisition → PO → GRN → Bill trace. If no supplier is
 * provided, falls back to listing every open payable grouped by supplier.
 *
 * Returns via onApply: { supplierId, supplierName, allocations: [{ purchase_payable, allocated_amount }] }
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
    initialAllocations.forEach((a) => { seed[a.purchase_payable] = String(a.allocated_amount) })
    setAmounts(seed)
    paymentApi.payables.open({
 company: companyId,
supplier: lockedSupplier 
})
      .then((res) => setPayables(toArray(res?.results ?? res)))
      .catch((e) => setError(e.message || 'Failed to load open payables'))
      .finally(() => setLoading(false))
  }, [show, companyId, lockedSupplier]) // eslint-disable-line react-hooks/exhaustive-deps

  // Distinct suppliers present in the open payables (only used when no supplier is locked).
  const suppliers = useMemo(() => {
    const map = new Map()
    payables.forEach((p) => {
      if (p.supplier && !map.has(p.supplier)) map.set(p.supplier, p.supplier_name || p.supplier)
    })
    return Array.from(map, ([id, name]) => ({
 id,
name 
}))
  }, [payables])

  const supplierPayables = useMemo(
    () => (lockedSupplier ? payables : payables.filter((p) => String(p.supplier) === String(supplierId))),
    [payables, supplierId, lockedSupplier],
  )

  const total = useMemo(
    () => supplierPayables.reduce((sum, p) => sum + (parseFloat(amounts[p.payable_id || p.id]) || 0), 0),
    [supplierPayables, amounts],
  )

  const setAmount = (id, value) => setAmounts((prev) => ({
 ...prev,
[id]: value 
}))

  const fillRemaining = (p) => setAmount(p.payable_id || p.id, String(p.remaining))

  const apply = () => {
    const allocations = supplierPayables
      .map((p) => ({
 purchase_payable: p.payable_id || p.id,
allocated_amount: parseFloat(amounts[p.payable_id || p.id]) || 0,
remaining: parseFloat(p.remaining) || 0 
}))
      .filter((a) => a.allocated_amount > 0)
    if (!supplierId) { setError('Select a supplier.'); return }
    if (allocations.length === 0) { setError('Allocate an amount to at least one payable.'); return }
    const over = allocations.find((a) => a.allocated_amount > a.remaining + 1e-9)
    if (over) { setError('An allocation exceeds the remaining payable amount.'); return }
    const supplierName = lockedSupplier
      ? lockedSupplierName
      : suppliers.find((s) => String(s.id) === String(supplierId))?.name
    onApply({
      supplierId,
      supplierName,
      allocations: allocations.map(({ purchase_payable, allocated_amount }) => ({
 purchase_payable,
allocated_amount 
})),
    })
  }

  return (
    <Modal show={show} onHide={onHide} size="xl" centered>
      <Modal.Header closeButton>
        <Modal.Title>Select open payables</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {error && <Alert variant="danger">{error}</Alert>}
        {loading ? (
          <div className="text-center py-4"><Spinner animation="border" variant="primary" /></div>
        ) : payables.length === 0 ? (
          <p className="text-muted mb-0">No open payables for this company.</p>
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
                      <th>Payable / Bill</th>
                      <th>Source trace</th>
                      <th className="text-end">Total</th>
                      <th className="text-end">Remaining</th>
                      <th style={{ width: 180 }} className="text-end">Allocate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {supplierPayables.map((p) => {
                      const id = p.payable_id || p.id
                      const bills = (p.vendor_bills || []).map((b) => b.bill_no).join(', ')
                      return (
                        <tr key={id}>
                          <td>
                            <div className="fw-semibold">{bills || p.grn_no || id}</div>
                            <Badge bg={PAYABLE_STATUS_COLORS[p.status] || 'secondary'}>{p.status}</Badge>
                          </td>
                          <td className="small text-muted">
                            {p.requisition_no && <div>Req: {p.requisition_no}</div>}
                            {p.po_no && <div>PO: {p.po_no}</div>}
                            {p.grn_no && <div>GRN: {p.grn_no}</div>}
                          </td>
                          <td className="text-end">{fmt(p.total_amount)}</td>
                          <td className="text-end fw-semibold">{fmt(p.remaining)}</td>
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
