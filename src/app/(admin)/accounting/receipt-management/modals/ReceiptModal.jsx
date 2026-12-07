'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Modal, Form, Spinner, Alert, Row, Col, Table, Badge } from 'react-bootstrap';
import {
  AppButton as Button,
  IconifyIcon,
  UniversalDatePicker,
  UniversalSearchableDropdown,
  useCompanySolver,
} from '@/core';
import { receiptApi } from '../utils/receiptApi';
import {
  RECEIPT_METHODS,
  RECEIPT_TYPES,
  fmt,
  receiptFormSchema,
  toArray,
  toOpt,
} from '../utils/helper';

const today = () => new Date().toISOString().slice(0, 10)

const emptyForm = () => ({
  receipt_type: 'CUSTOMER',
  receipt_method: 'EFT',
  bank_account: '',
  receipt_date: today(),
  payer_subsidiary_entity: '',
  payer_name: '',
  ar_account: '',
  incoming_cheque: '',
  cost_center: '',
  fx_rate: '1',
  amount: '',
  narration: '',
})

/**
 * Create a receipt (AR collection). The full amount credits the AR control /
 * advance / deposit account resolved from Treasury config; optional reference-based
 * allocations tag which receivable(s) the receipt settles. Approval happens later
 * via the maker-checker flow on the detail page.
 */
const ReceiptModal = ({
  show,
  companyId: propCompanyId,
  companies: propCompanies,
  bankAccounts = [],
  onHide,
  onSaved,
  onSubmit,
  showAlert,
}) => {
  const { companyId: solvedCompanyId } = useCompanySolver({
    utilsApi: () => receiptApi.lookups.companies(),
    companies: propCompanies,
    companyId: propCompanyId,
    autoSelectSingle: true,
    enabled: show,
  });
  const companyId = propCompanyId || solvedCompanyId;
  const [form, setForm] = useState(emptyForm())
  const [bankAccountsList, setBankAccountsList] = useState(bankAccounts || [])
  const [cheques, setCheques] = useState([])
  const [entities, setEntities] = useState([])
  const [allocations, setAllocations] = useState([]) // [{ reference, allocated_amount }]
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const isCheque = form.receipt_method === 'CHEQUE'

  useEffect(() => {
    if (bankAccounts?.length) {
      setBankAccountsList(bankAccounts)
    }
  }, [bankAccounts])

  useEffect(() => {
    if (!show) return
    setForm(emptyForm())
    setAllocations([])
    setError('')
    if (!companyId) return
    Promise.all([
      receiptApi.lookups.cheques(companyId).catch(() => []),
      receiptApi.lookups.subsidiaryEntities(companyId).catch(() => []),
      receiptApi.lookups.bankAccounts(companyId).catch(() => []),
    ]).then(([chq, ent, banks]) => {
      setCheques(toArray(chq?.results ?? chq?.data ?? chq))
      setEntities(toArray(ent?.results ?? ent?.data ?? ent))
      if (banks) setBankAccountsList(toArray(banks?.results ?? banks?.data ?? banks))
    })
  }, [show, companyId])

  const allocTotal = useMemo(
    () => allocations.reduce((s, a) => s + (parseFloat(a.allocated_amount) || 0), 0),
    [allocations],
  )

  const bankOptions = useMemo(
    () => toOpt(bankAccountsList, (a) => String(a.id), (a) => `${a.account_number || a.account_name || a.id}${a.bank_name ? ` — ${a.bank_name}` : ''}`),
    [bankAccountsList],
  )
  // Company-scoped, searchable lists loaded when the dropdown opens (same lookups as the payment form).
  const fetchAccounts = useCallback((search) => receiptApi.lookups.accounts(companyId, search), [companyId])
  const fetchCostCenters = useCallback((search) => receiptApi.lookups.costCenters(companyId, search), [companyId])
  const chequeOptions = useMemo(
    () => toOpt(cheques, (c) => String(c.id), (c) => `${c.cheque_number}${c.amount ? ` — ${fmt(c.amount)}` : ''}`),
    [cheques],
  )
  const entityOptions = useMemo(
    () => toOpt(entities, (e) => String(e.id), (e) => `${e.code ? `${e.code} · ` : ''}${e.display_name || e.name || e.id}`),
    [entities],
  )

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const addAllocRow = () => setAllocations((a) => [...a, { reference: '', allocated_amount: '' }])
  const removeAllocRow = (i) => setAllocations((a) => a.filter((_, idx) => idx !== i))
  const setAllocField = (i, field, value) =>
    setAllocations((a) => a.map((row, idx) => (idx === i ? { ...row, [field]: value } : row)))

  const amount = parseFloat(form.amount) || 0

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const cleanAllocations = allocations
      .filter((a) => (parseFloat(a.allocated_amount) || 0) > 0)
      .map((a) => ({
        reference: a.reference,
        allocated_amount: parseFloat(a.allocated_amount) || 0,
      }));
    const parsed = receiptFormSchema.safeParse({
      receipt_type: form.receipt_type,
      receipt_method: form.receipt_method,
      bank_account: form.bank_account,
      receipt_date: form.receipt_date,
      incoming_cheque: form.incoming_cheque,
      amount: form.amount,
      allocations: cleanAllocations,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Check the highlighted fields.');
      return;
    }

    const payload = {
      receipt_type: form.receipt_type,
      receipt_method: form.receipt_method,
      bank_account: form.bank_account,
      receipt_date: form.receipt_date,
      payer_subsidiary_entity: form.payer_subsidiary_entity || null,
      payer_name: form.payer_name,
      ar_account: form.ar_account || null,
      incoming_cheque: isCheque ? form.incoming_cheque : null,
      cost_center: form.cost_center || null,
      fx_rate: form.fx_rate || 1,
      amount,
      narration: form.narration,
      allocations: cleanAllocations,
    };

    try {
      setBusy(true);
      if (typeof onSubmit === 'function') {
        await onSubmit(payload);
      } else {
        const created = await receiptApi.receipts.create(payload);
        showAlert?.('Receipt created', 'success');
        onSaved?.(created?.data ?? created);
      }
    } catch (err) {
      setError(err.message || 'Failed to create receipt');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
      <Form onSubmit={submit}>
        <Modal.Header closeButton>
          <Modal.Title>New Receipt</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {error && <Alert variant="danger">{error}</Alert>}

          <Row className="g-3">
            <Col md={4}>
              <Form.Label>Receipt Type</Form.Label>
              <Form.Select value={form.receipt_type} onChange={set('receipt_type')}>
                {RECEIPT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </Form.Select>
            </Col>
            <Col md={4}>
              <Form.Label>Method</Form.Label>
              <Form.Select value={form.receipt_method} onChange={set('receipt_method')}>
                {RECEIPT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
              </Form.Select>
            </Col>
            <Col md={4}>
              <Form.Label>Receipt Date</Form.Label>
              <UniversalDatePicker type="date" value={form.receipt_date} onChange={set('receipt_date')} />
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
                <Form.Label>Incoming Cheque</Form.Label>
                <Form.Select value={form.incoming_cheque} onChange={set('incoming_cheque')}>
                  <option value="">Select a received cheque…</option>
                  {chequeOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </Form.Select>
              </Col>
            )}

            <Col md={6}>
              <Form.Label>Payer (Customer)</Form.Label>
              <Form.Select value={form.payer_subsidiary_entity} onChange={set('payer_subsidiary_entity')}>
                <option value="">Select a customer / entity…</option>
                {entityOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </Form.Select>
            </Col>
            <Col md={6}>
              <Form.Label>Payer Name (free text)</Form.Label>
              <Form.Control value={form.payer_name} onChange={set('payer_name')} placeholder="e.g. ABC Ltd." />
            </Col>

            <Col md={4}>
              <Form.Label>Amount</Form.Label>
              <Form.Control type="number" step="0.001" min="0" value={form.amount} onChange={set('amount')} placeholder="0.000" />
            </Col>
            <Col md={4}>
              <Form.Label>FX Rate</Form.Label>
              <Form.Control type="number" step="0.000001" min="0" value={form.fx_rate} onChange={set('fx_rate')} />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown
                label="Credit (AR / Liability) Account" name="ar_account"
                value={form.ar_account}
                valueKey="id" labelKey="label"
                fetchOptions={fetchAccounts}
                onChange={(e) => setForm((f) => ({ ...f, ar_account: e.target.value }))}
                disabled={!companyId} placeholder="Resolve from config…" showIcon={false}
              />
            </Col>

            <Col md={4}>
              <UniversalSearchableDropdown
                label="Cost Center" name="cost_center"
                value={form.cost_center}
                valueKey="id" labelKey="label"
                fetchOptions={fetchCostCenters}
                onChange={(e) => setForm((f) => ({ ...f, cost_center: e.target.value }))}
                disabled={!companyId} placeholder="—" showIcon={false}
              />
            </Col>
            <Col xs={12}>
              <Form.Label>Narration</Form.Label>
              <Form.Control as="textarea" rows={2} value={form.narration} onChange={set('narration')} />
            </Col>

            {/* Optional reference-based AR allocations */}
            <Col xs={12}>
              <div className="border rounded p-3 bg-light-subtle">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <div>
                    <div className="small text-muted">Allocations (optional)</div>
                    {allocations.length ? (
                      <div className="fw-semibold"><Badge bg="info">{allocations.length} row(s)</Badge> · {fmt(allocTotal)} of {fmt(amount)}</div>
                    ) : (
                      <div className="text-muted">Tag which receivable(s) this receipt settles</div>
                    )}
                  </div>
                  <Button variant="soft-primary" type="button" size="sm" onClick={addAllocRow}>
                    <IconifyIcon icon="solar:add-circle-broken" className="" /> Add allocation
                  </Button>
                </div>
                {allocations.length > 0 && (
                  <Table size="sm" className="align-middle mb-0">
                    <thead>
                      <tr><th>Reference (invoice / IPC no.)</th><th style={{ width: 160 }} className="text-end">Amount</th><th style={{ width: 40 }} /></tr>
                    </thead>
                    <tbody>
                      {allocations.map((a, i) => (
                        <tr key={i}>
                          <td>
                            <Form.Control size="sm" value={a.reference}
                              onChange={(e) => setAllocField(i, 'reference', e.target.value)}
                              placeholder="e.g. IPC-003" />
                          </td>
                          <td className="text-end">
                            <Form.Control size="sm" type="number" step="0.001" min="0" style={{ maxWidth: 140 }} className="ms-auto"
                              value={a.allocated_amount}
                              onChange={(e) => setAllocField(i, 'allocated_amount', e.target.value)}
                              placeholder="0.000" />
                          </td>
                          <td className="text-end">
                            <Button variant="soft-danger" size="sm" type="button" onClick={() => removeAllocRow(i)}>
                              <IconifyIcon icon="solar:trash-bin-trash-broken" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                )}
              </div>
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="justify-content-between">
          <span className="fw-semibold">Total: {fmt(amount)}</span>
          <div className="d-flex gap-2">
            <Button variant="secondary" type="button" onClick={onHide} disabled={busy}>Cancel</Button>
            <Button variant="primary" type="submit" disabled={busy}>
              {busy ? <><Spinner animation="border" size="sm" className="" />Saving…</> : <><IconifyIcon icon="solar:diskette-broken" className="" />Create</>}
            </Button>
          </div>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default ReceiptModal
