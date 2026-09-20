'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Badge, Col, Form, Modal, Row, Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import ModalFooter from '@/components/ui/ModalFooter'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { formatAmount as fmt } from '@/utils/numberFormatter'
import { vendorAdjustmentApi } from '../utils/vendorAdjustmentApi'

const num = (v) => parseFloat(v) || 0
const today = () => new Date().toISOString().slice(0, 10)

/**
 * Create / edit a DRAFT Vendor Adjustment: which of the supplier's advances or credits settles
 * which of their posted bills, and how much. "Suggest" asks the backend for the recovery order
 * (AP credits, then PO / project / untied advances, oldest first; PO recovery % respected).
 * The backend splits each line into AP settled + AIT released and re-validates everything.
 */
const AdjustmentModal = ({ show, companyId, adjustment, onHide, onSaved }) => {
  const editing = Boolean(adjustment?.id)
  const [supplier, setSupplier] = useState('')
  const [date, setDate] = useState(today())
  const [narration, setNarration] = useState('')
  const [lines, setLines] = useState([]) // [{ advance, vendor_bill, amount }]
  const [credits, setCredits] = useState([])
  const [bills, setBills] = useState([])
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!show) return
    setError('')
    setSupplier(adjustment?.supplier || '')
    setDate(adjustment?.adjustment_date || today())
    setNarration(adjustment?.narration || '')
    setLines((adjustment?.lines || []).map((l) => ({ advance: l.advance, vendor_bill: l.vendor_bill, amount: l.amount })))
  }, [show, adjustment])

  useEffect(() => {
    if (!show || !supplier) { setCredits([]); setBills([]); return }
    setLoading(true)
    Promise.all([
      vendorAdjustmentApi.lookups.openCredits(supplier, adjustment?.id),
      vendorAdjustmentApi.lookups.openBills(supplier, adjustment?.id),
    ]).then(([c, b]) => { setCredits(c?.results || []); setBills(b?.results || []) })
      .catch((e) => setError(e.message || 'Failed to load credits and bills'))
      .finally(() => setLoading(false))
  }, [show, supplier, adjustment?.id])

  const fetchSuppliers = useCallback((search) => vendorAdjustmentApi.lookups.suppliers(companyId, search), [companyId])
  const creditById = useMemo(() => Object.fromEntries(credits.map((c) => [c.id, c])), [credits])
  const billById = useMemo(() => Object.fromEntries(bills.map((b) => [b.id, b])), [bills])
  const creditOptions = credits.map((c) => ({
    value: c.id,
    label: `${c.advance_no} · ${c.kind === 'AP_CREDIT' ? 'AP credit' : 'Advance'}${c.po_no ? ` · PO ${c.po_no}` : ''} · available ${fmt(c.available)}`,
  }))
  const billOptions = bills.map((b) => ({
    value: b.id, label: `${b.bill_no} · ${b.supplier_invoice_date || ''} · available ${fmt(b.available)}`,
  }))

  const usedByCredit = useMemo(() => lines.reduce((acc, l) => ({ ...acc, [l.advance]: (acc[l.advance] || 0) + num(l.amount) }), {}), [lines])
  const total = lines.reduce((s, l) => s + num(l.amount), 0)

  const setLine = (i, patch) => setLines((prev) => prev.map((l, idx) => (idx === i ? { ...l, ...patch } : l)))
  const addLine = () => setLines((prev) => [...prev, { advance: '', vendor_bill: '', amount: '' }])
  const removeLine = (i) => setLines((prev) => prev.filter((_, idx) => idx !== i))

  const suggestFor = async (billId) => {
    try {
      const res = await vendorAdjustmentApi.adjustments.suggest(billId)
      const proposed = (res?.results || []).map((l) => ({ advance: l.advance, vendor_bill: l.vendor_bill, amount: l.amount }))
      if (!proposed.length) { setError('No advance or credit can be used on that bill.'); return }
      setError('')
      setLines((prev) => [...prev.filter((l) => l.vendor_bill !== billId), ...proposed])
    } catch (e) {
      setError(e.message || 'Could not suggest an adjustment')
    }
  }

  const save = async () => {
    setError('')
    if (!supplier) return setError('Select a supplier.')
    const clean = lines.filter((l) => l.advance && l.vendor_bill && num(l.amount) > 0)
    if (!clean.length) return setError('Add at least one line: a credit, a bill and an amount.')
    const over = Object.entries(usedByCredit).find(([id, used]) => creditById[id] && used > num(creditById[id].available) + 1e-9)
    if (over) return setError(`${creditById[over[0]].advance_no} only has ${fmt(creditById[over[0]].available)} available.`)
    const payload = { supplier, adjustment_date: date, narration, lines: clean }
    try {
      setBusy(true)
      const saved = editing
        ? await vendorAdjustmentApi.adjustments.update(adjustment.id, payload)
        : await vendorAdjustmentApi.adjustments.create(payload)
      onSaved?.(saved)
    } catch (e) {
      setError(e.message || 'Failed to save the adjustment')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} size="xl" centered backdrop="static" scrollable>
      <Modal.Header closeButton>
        <Modal.Title>{editing ? `Edit ${adjustment.adjustment_no}` : 'New Vendor Adjustment'}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {error && <Alert variant="danger">{error}</Alert>}
        <div className="small text-muted mb-3">
          <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
          Uses advances already paid (or credits the supplier owes back) to settle their posted bills.
          Posting books <em>Dr Accounts Payable / Cr Advance to Suppliers</em>; when the advance had AIT
          withheld, the bill&apos;s AIT on the covered part is released so tax is withheld once.
        </div>
        <Row className="g-3 mb-3">
          <Col md={5}>
            <UniversalSearchableDropdown
              label="Supplier" required name="supplier" value={supplier} valueKey="id" labelKey="label"
              fetchOptions={fetchSuppliers} onChange={(e) => { setSupplier(e.target.value); setLines([]) }}
              disabled={!companyId || editing} placeholder="Suppliers holding an advance or credit" showIcon={false}
              emptyPlaceholder="No supplier holds an open advance or credit"
            />
          </Col>
          <Col md={3}>
            <Form.Label>Adjustment date <span className="text-danger">*</span></Form.Label>
            <UniversalDatePicker type="date" style={{ height: 42 }} value={date} onChange={(e) => setDate(e.target.value)} />
          </Col>
          <Col md={4}>
            <Form.Label>Narration</Form.Label>
            <Form.Control value={narration} onChange={(e) => setNarration(e.target.value)} placeholder="Optional" />
          </Col>
        </Row>

        {loading && <div className="py-3"><Spinner size="sm" animation="border" /> Loading credits and bills…</div>}

        {supplier && !loading && (
          <>
            <div className="d-flex justify-content-between align-items-center mb-2">
              <div className="fw-semibold">Open bills</div>
              <div className="small text-muted">Click “Suggest” to fill the recovery for a bill.</div>
            </div>
            <Table size="sm" className="align-middle mb-3">
              <thead className="bg-light-subtle small">
                <tr><th>Bill</th><th>Invoice date</th><th>PO</th><th className="text-end">Open</th><th className="text-end">Available</th><th /></tr>
              </thead>
              <tbody>
                {bills.map((b) => (
                  <tr key={b.id}>
                    <td className="fw-semibold">{b.bill_no}{b.payment_hold && <Badge bg="danger" className="ms-1">On hold</Badge>}</td>
                    <td>{b.supplier_invoice_date}</td>
                    <td>{b.po_no || '—'}</td>
                    <td className="text-end">{fmt(b.remaining)}</td>
                    <td className="text-end">{fmt(b.available)}</td>
                    <td className="text-end">
                      <AppButton size="sm" variant="soft-primary" type="button" icon="solar:magic-stick-3-broken"
                        onClick={() => suggestFor(b.id)} disabled={num(b.available) <= 0}>Suggest</AppButton>
                    </td>
                  </tr>
                ))}
                {!bills.length && <tr><td colSpan={6} className="text-muted">No posted bill of this supplier has anything left to settle.</td></tr>}
              </tbody>
            </Table>

            <div className="d-flex justify-content-between align-items-center mb-2">
              <div className="fw-semibold">Lines</div>
              <AppButton size="sm" variant="soft-secondary" type="button" icon="solar:add-circle-broken" onClick={addLine}>Add line</AppButton>
            </div>
            <Table size="sm" className="align-middle">
              <thead className="bg-light-subtle small">
                <tr><th style={{ width: '38%' }}>Advance / credit</th><th style={{ width: '38%' }}>Bill</th><th className="text-end">Amount</th><th /></tr>
              </thead>
              <tbody>
                {lines.map((l, i) => (
                  // eslint-disable-next-line react/no-array-index-key
                  <tr key={i}>
                    <td>
                      <UniversalSearchableDropdown name={`advance-${i}`} value={l.advance} options={creditOptions}
                        onChange={(e) => setLine(i, { advance: e.target.value })} placeholder="Select credit" showIcon={false} />
                    </td>
                    <td>
                      <UniversalSearchableDropdown name={`bill-${i}`} value={l.vendor_bill} options={billOptions}
                        onChange={(e) => setLine(i, { vendor_bill: e.target.value })} placeholder="Select bill" showIcon={false} />
                    </td>
                    <td className="text-end">
                      <Form.Control type="number" step="0.001" min="0" value={l.amount}
                        onChange={(e) => setLine(i, { amount: e.target.value })} placeholder="0.000" />
                      {l.vendor_bill && billById[l.vendor_bill] && (
                        <Form.Text className="text-muted">bill available {fmt(billById[l.vendor_bill].available)}</Form.Text>
                      )}
                    </td>
                    <td className="text-end">
                      <AppButton size="sm" variant="soft-danger" type="button" icon="solar:trash-bin-minimalistic-broken"
                        onClick={() => removeLine(i)} aria-label="Remove line" />
                    </td>
                  </tr>
                ))}
                {!lines.length && <tr><td colSpan={4} className="text-muted">No lines yet.</td></tr>}
              </tbody>
            </Table>
          </>
        )}
      </Modal.Body>
      <ModalFooter onCancel={onHide} onSubmit={save} submitLabel={editing ? 'Save changes' : 'Create draft'}
        submitIcon="solar:diskette-broken" submitting={busy} submitDisabled={!companyId} align="between">
        <span className="fw-semibold">Total used: {fmt(total)}</span>
      </ModalFooter>
    </Modal>
  )
}

export default AdjustmentModal
