'use client'

import { useState, useEffect, useMemo } from 'react'
import Button from '@/components/ui/AppButton';
import { Modal, Form, Spinner, Alert, Row, Col, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AllocationModal from './AllocationModal'
import { paymentApi } from '../utils/paymentApi'
import { toArray, toOpt, fmt, PAYMENT_TYPES, PAYMENT_METHODS } from '../utils/helper'

const today = () => new Date().toISOString().slice(0, 10)

const emptyForm = () => ({
  payment_type: 'VENDOR',
  payment_method: 'EFT',
  bank_account: '',
  payment_date: today(),
  payee_name: '',
  ap_account: '',
  ait_account: '',
  withheld_ait: '',
  cost_center: '',
  cheque: '',
  amount: '',
  narration: '',
})

/**
 * Create a payment. Vendor payments derive their supplier + allocations from the
 * open-payable picker (AllocationModal); other types take a free-text payee + a
 * debit account and a manual amount. Approval happens later via the signatory engine.
 */
const PaymentModal = ({ show, companyId, bankAccounts = [], onHide, onSaved, showAlert }) => {
  const [form, setForm] = useState(emptyForm())
  const [accounts, setAccounts] = useState([])
  const [costCenters, setCostCenters] = useState([])
  const [cheques, setCheques] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [supplier, setSupplier] = useState(null) // { id, name }
  const [allocations, setAllocations] = useState([]) // [{ purchase_payable, allocated_amount }]
  const [showAlloc, setShowAlloc] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const isVendor = form.payment_type === 'VENDOR'
  const isCheque = form.payment_method === 'CHEQUE'

  useEffect(() => {
    if (!show) return
    setForm(emptyForm()); setSupplier(null); setAllocations([]); setError('')
    if (!companyId) return
    Promise.all([
      paymentApi.lookups.accounts(companyId).catch(() => []),
      paymentApi.lookups.costCenters(companyId).catch(() => []),
      paymentApi.lookups.cheques(companyId).catch(() => []),
      paymentApi.lookups.suppliers(companyId).catch(() => []),
    ]).then(([acc, cc, chq, sup]) => {
      setAccounts(toArray(acc?.results ?? acc?.data ?? acc))
      setCostCenters(toArray(cc?.results ?? cc?.data ?? cc))
      setCheques(toArray(chq?.results ?? chq?.data ?? chq))
      setSuppliers(toArray(sup?.results ?? sup?.data ?? sup))
    })
  }, [show, companyId])

  const allocTotal = useMemo(
    () => allocations.reduce((s, a) => s + (parseFloat(a.allocated_amount) || 0), 0),
    [allocations],
  )

  const bankOptions = useMemo(
    () => toOpt(bankAccounts, (a) => String(a.id), (a) => `${a.account_number || a.account_name || a.id}${a.bank_name ? ` — ${a.bank_name}` : ''}`),
    [bankAccounts],
  )
  const accountOptions = useMemo(
    () => toOpt(accounts, (a) => String(a.id), (a) => `${a.code ? `${a.code} · ` : ''}${a.name || a.account_name || a.id}`),
    [accounts],
  )
  const costCenterOptions = useMemo(
    () => toOpt(costCenters, (c) => String(c.id), (c) => c.name || c.code || c.id),
    [costCenters],
  )
  const chequeOptions = useMemo(
    () => toOpt(cheques, (c) => String(c.id), (c) => `${c.cheque_number}${c.amount ? ` — ${fmt(c.amount)}` : ''}`),
    [cheques],
  )
  const supplierOptions = useMemo(
    () => toOpt(suppliers, (s) => String(s.id), (s) => s.supplier_name || s.name || s.id),
    [suppliers],
  )

  const set = (field) => (e) => setForm((f) => ({
 ...f,
[field]: e.target.value 
}))

  const onSupplierChange = (e) => {
    const id = e.target.value
    const name = supplierOptions.find((o) => String(o.value) === String(id))?.label
    setSupplier(id ? {
 id,
name 
} : null)
    setAllocations([]) // payables are supplier-specific; reset when the supplier changes
  }

  const effectiveAmount = isVendor ? allocTotal : (parseFloat(form.amount) || 0)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.bank_account) return setError('Bank account is required.')
    if (isVendor && allocations.length === 0) return setError('Select at least one open payable to pay.')
    if (effectiveAmount <= 0) return setError('Payment amount must be greater than zero.')
    if (isCheque && !form.cheque) return setError('Select a cheque for a cheque payment.')

    const payload = {
      payment_type: form.payment_type,
      payment_method: form.payment_method,
      bank_account: form.bank_account,
      payment_date: form.payment_date,
      narration: form.narration,
      cost_center: form.cost_center || null,
      withheld_ait: form.withheld_ait || 0,
      ait_account: form.ait_account || null,
      cheque: isCheque ? form.cheque : null,
      amount: effectiveAmount,
    }
    if (isVendor) {
      payload.supplier = supplier?.id
      payload.allocations = allocations
    } else {
      payload.payee_name = form.payee_name
      payload.ap_account = form.ap_account || null
    }

    try {
      setBusy(true)
      const created = await paymentApi.payments.create(payload)
      showAlert('Payment created', 'success')
      onSaved?.(created?.data ?? created)
    } catch (err) {
      setError(err.message || 'Failed to create payment')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
        <Form onSubmit={submit}>
          <Modal.Header closeButton>
            <Modal.Title>New Payment</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {error && <Alert variant="danger">{error}</Alert>}

            <Row className="g-3">
              <Col md={4}>
                <Form.Label>Payment Type</Form.Label>
                <Form.Select value={form.payment_type} onChange={set('payment_type')}>
                  {PAYMENT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </Form.Select>
              </Col>
              <Col md={4}>
                <Form.Label>Method</Form.Label>
                <Form.Select value={form.payment_method} onChange={set('payment_method')}>
                  {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                </Form.Select>
              </Col>
              <Col md={4}>
                <Form.Label>Payment Date</Form.Label>
                <Form.Control type="date" value={form.payment_date} onChange={set('payment_date')} />
              </Col>

              <Col md={6}>
                <Form.Label>Bank Account</Form.Label>
                <Form.Select value={form.bank_account} onChange={set('bank_account')}>
                  <option value="">Select bank account…</option>
                  {bankOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </Form.Select>
              </Col>
              {isCheque && (
                <Col md={6}>
                  <Form.Label>Cheque</Form.Label>
                  <Form.Select value={form.cheque} onChange={set('cheque')}>
                    <option value="">Select an issued cheque…</option>
                    {chequeOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </Form.Select>
                </Col>
              )}

              {isVendor ? (
                <>
                  <Col md={6}>
                    <Form.Label>Supplier</Form.Label>
                    <Form.Select value={supplier?.id || ''} onChange={onSupplierChange}>
                      <option value="">Select a supplier…</option>
                      {supplierOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </Form.Select>
                  </Col>
                  <Col xs={12}>
                    <div className="border rounded p-3 bg-light-subtle">
                      <div className="d-flex justify-content-between align-items-center">
                        <div>
                          <div className="small text-muted">Open payables</div>
                          {allocations.length ? (
                            <div className="fw-semibold"><Badge bg="info">{allocations.length} payable(s)</Badge> · {fmt(allocTotal)}</div>
                          ) : (
                            <div className="text-muted">{supplier ? 'No payables selected yet' : 'Select a supplier first'}</div>
                          )}
                        </div>
                        <Button variant="soft-primary" type="button" disabled={!supplier} onClick={() => setShowAlloc(true)}>
                          <IconifyIcon icon="solar:bill-list-broken" className="" />
                          {allocations.length ? 'Edit selection' : 'Select payables'}
                        </Button>
                      </div>
                    </div>
                  </Col>
                </>
              ) : (
                <>
                  <Col md={6}>
                    <Form.Label>Payee Name</Form.Label>
                    <Form.Control value={form.payee_name} onChange={set('payee_name')} placeholder="e.g. NBR / Utility provider" />
                  </Col>
                  <Col md={6}>
                    <Form.Label>Debit (AP / Expense) Account</Form.Label>
                    <Form.Select value={form.ap_account} onChange={set('ap_account')}>
                      <option value="">Resolve from config…</option>
                      {accountOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </Form.Select>
                  </Col>
                  <Col md={4}>
                    <Form.Label>Amount</Form.Label>
                    <Form.Control type="number" step="0.001" min="0" value={form.amount} onChange={set('amount')} placeholder="0.000" />
                  </Col>
                </>
              )}

              <Col md={4}>
                <Form.Label>Withheld AIT</Form.Label>
                <Form.Control type="number" step="0.001" min="0" value={form.withheld_ait} onChange={set('withheld_ait')} placeholder="0.000" />
              </Col>
              <Col md={4}>
                <Form.Label>AIT Account</Form.Label>
                <Form.Select value={form.ait_account} onChange={set('ait_account')}>
                  <option value="">Resolve from config…</option>
                  {accountOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </Form.Select>
              </Col>
              <Col md={4}>
                <Form.Label>Cost Center</Form.Label>
                <Form.Select value={form.cost_center} onChange={set('cost_center')}>
                  <option value="">—</option>
                  {costCenterOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </Form.Select>
              </Col>
              <Col xs={12}>
                <Form.Label>Narration</Form.Label>
                <Form.Control as="textarea" rows={2} value={form.narration} onChange={set('narration')} />
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer className="justify-content-between">
            <span className="fw-semibold">Total: {fmt(effectiveAmount)}</span>
            <div className="d-flex gap-2">
              <Button variant="secondary" type="button" onClick={onHide} disabled={busy}>Cancel</Button>
              <Button variant="primary" type="submit" disabled={busy}>
                {busy ? <><Spinner animation="border" size="sm" className="" />Saving…</> : <><IconifyIcon icon="solar:diskette-broken" className="" />Create</>}
              </Button>
            </div>
          </Modal.Footer>
        </Form>
      </Modal>

      <AllocationModal
        show={showAlloc}
        companyId={companyId}
        supplierId={supplier?.id}
        supplierName={supplier?.name}
        initialAllocations={allocations}
        onHide={() => setShowAlloc(false)}
        onApply={({ supplierId, supplierName, allocations: allocs }) => {
          setSupplier({
 id: supplierId,
name: supplierName 
})
          setAllocations(allocs)
          setShowAlloc(false)
        }}
      />
    </>
  )
}

export default PaymentModal
