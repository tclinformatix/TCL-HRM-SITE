import { useState, useEffect, useMemo } from 'react'
import { Modal, Button, Form, Row, Col, Spinner, Alert } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { chequeApi } from '../utils/chequeApi'
import { toArray, flattenAccounts } from '../utils/helper'

const emptyForm = (bankAccount = '') => ({
  bank_account: bankAccount || '',
  cheque_book: '',
  cheque_number: '',
  account: '',
  journal_type: '',
  cost_center: '',
  project: '',
  subsidiary_entity: '',
  amount: '',
  cheque_date: '',
  received_or_issued_date: '',
  clearing_date: '',
  payee_name: '',
  drawer_name: '',
  is_post_dated: false,
  remarks: '',
})

/** Create or edit an issued (outgoing) / received (incoming) cheque. Pass `cheque`
 *  (full detail) to edit; editing is only allowed for unposted cheques. */
const ChequeModal = ({ show, direction, cheque = null, companyId, bankAccounts = [], defaultBankAccount = '', onHide, onSaved, showAlert }) => {
  const isEdit = !!cheque
  const issued = (cheque?.direction ?? direction) === 'ISSUED'
  const [form, setForm] = useState(emptyForm(defaultBankAccount))
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const [lookups, setLookups] = useState({ accounts: [], journals: [], costCenters: [], projects: [], subsidiaries: [] })
  const [books, setBooks] = useState([])
  const [loadingLookups, setLoadingLookups] = useState(false)

  useEffect(() => {
    if (!show) return
    if (isEdit && cheque) {
      setForm({
        bank_account: cheque.bank_account || '',
        cheque_book: cheque.cheque_book || '',
        cheque_number: cheque.cheque_number || '',
        account: cheque.account || '',
        journal_type: cheque.journal_type || '',
        cost_center: cheque.cost_center || '',
        project: cheque.project || '',
        subsidiary_entity: cheque.subsidiary_entity || '',
        amount: cheque.amount ?? '',
        cheque_date: cheque.cheque_date || '',
        received_or_issued_date: cheque.received_or_issued_date || '',
        clearing_date: cheque.clearing_date || '',
        payee_name: cheque.payee_name || '',
        drawer_name: cheque.drawer_name || '',
        is_post_dated: cheque.is_post_dated ?? false,
        remarks: cheque.remarks || '',
      })
    } else {
      setForm(emptyForm(defaultBankAccount))
    }
    setErrors({}); setError('')
    if (!companyId) return
    ;(async () => {
      try {
        setLoadingLookups(true)
        const [jr, cc, pr, sub] = await Promise.all([
          chequeApi.lookups.journals(companyId).catch(() => []),
          chequeApi.lookups.costCenters(companyId).catch(() => ({ data: [] })),
          chequeApi.lookups.projects().catch(() => []),
          chequeApi.lookups.subsidiaryEntities(companyId).catch(() => ({ results: [] })),
        ])
        setLookups((p) => ({
          ...p,
          journals: toArray(jr?.results ?? jr?.data ?? jr),
          costCenters: toArray(cc?.data ?? cc?.results ?? cc),
          projects: toArray(pr?.results ?? pr?.data ?? pr),
          subsidiaries: toArray(sub?.results ?? sub?.data ?? sub),
        }))
      } catch (e) {
        showAlert?.(e.message || 'Failed to load form data', 'danger')
      } finally {
        setLoadingLookups(false)
      }
    })()
  }, [show, companyId, cheque]) // eslint-disable-line react-hooks/exhaustive-deps

  // Load bank-account-specific data (accounts & cheque books) from the utils endpoint
  useEffect(() => {
    if (!show || !form.bank_account) {
      setBooks([])
      setLookups((p) => ({ ...p, accounts: [] }))
      return
    }
    ;(async () => {
      try {
        setLoadingLookups(true)
        const res = await chequeApi.lookups.chequeUtils({
          company_id: companyId,
          create: true,
          bank_account_pk: form.bank_account,
        })
        setBooks(toArray(res?.cheque_books).filter((b) => b.status === 'ACTIVE'))
        setLookups((p) => ({
          ...p,
          accounts: flattenAccounts(res?.accounts).filter((a) => a.is_active !== false && !a.is_header),
        }))
      } catch (e) {
        showAlert?.(e.message || 'Failed to load bank account details', 'danger')
      } finally {
        setLoadingLookups(false)
      }
    })()
  }, [show, companyId, form.bank_account])

  const change = (field, value) => {
    setForm((p) => ({ ...p, [field]: value }))
    if (errors[field]) setErrors((p) => { const n = { ...p }; delete n[field]; return n })
  }

  const validate = () => {
    const e = {}
    if (!form.bank_account) e.bank_account = 'Required'
    if (!form.account) e.account = 'Required'
    if (!form.journal_type) e.journal_type = 'Required'
    if (!form.cost_center) e.cost_center = 'Required'
    if (!form.project) e.project = 'Required'
    if (!form.cheque_number && !form.cheque_book) e.cheque_number = 'Enter a number or pick a cheque book'
    if (form.amount === '' || Number(form.amount) <= 0) e.amount = 'Enter a positive amount'
    if (!form.cheque_date) e.cheque_date = 'Required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const submit = async (ev) => {
    ev.preventDefault()
    if (!validate()) return
    const payload = {
      company: companyId,
      bank_account: form.bank_account,
      cheque_book: form.cheque_book || null,
      cheque_number: form.cheque_number || undefined,
      account: form.account,
      journal_type: form.journal_type,
      cost_center: form.cost_center,
      project: form.project,
      subsidiary_entity: form.subsidiary_entity || null,
      amount: Number(form.amount),
      cheque_date: form.cheque_date,
      received_or_issued_date: form.received_or_issued_date || form.cheque_date,
      clearing_date: form.clearing_date || form.cheque_date,
      payee_name: issued ? form.payee_name : '',
      drawer_name: issued ? '' : form.drawer_name,
      is_post_dated: form.is_post_dated,
      remarks: form.remarks,
    }
    try {
      setSubmitting(true); setError('')
      if (isEdit) {
        await chequeApi.cheques.update(cheque.id, payload)
        showAlert?.('Cheque updated', 'success')
      } else if (issued) {
        await chequeApi.cheques.createIssued(payload)
        showAlert?.('Issued cheque created', 'success')
      } else {
        await chequeApi.cheques.createReceived(payload)
        showAlert?.('Received cheque created', 'success')
      }
      onSaved?.()
    } catch (e) {
      setError(e.message)
    } finally {
      setSubmitting(false)
    }
  }

  const accountOptions = useMemo(() => lookups.accounts, [lookups.accounts])

  return (
    <Modal show={show} onHide={onHide} size="lg" centered>
      <Modal.Header closeButton>
        <Modal.Title>
          <IconifyIcon icon={issued ? 'solar:arrow-right-up-broken' : 'solar:arrow-left-down-broken'} className="me-2" />
          {isEdit ? 'Edit' : 'New'} {issued ? 'Issued' : 'Received'} Cheque
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          {error && <Alert variant="danger"><IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />{error}</Alert>}
          {loadingLookups && <div className="text-muted small mb-2"><Spinner animation="border" size="sm" className="me-1" />Loading form data…</div>}

          <Row>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Bank Account <span className="text-danger">*</span></Form.Label>
                <Form.Select value={form.bank_account} onChange={(e) => change('bank_account', e.target.value)} isInvalid={!!errors.bank_account}>
                  <option value="">-- Select --</option>
                  {bankAccounts.map((a) => <option key={a.id} value={a.id}>{a.account_number || a.account_name || a.id}{a.bank_name ? ` — ${a.bank_name}` : ''}</option>)}
                </Form.Select>
                <Form.Control.Feedback type="invalid">{errors.bank_account}</Form.Control.Feedback>
              </Form.Group>
            </Col>
            {issued && (
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Cheque Book</Form.Label>
                  <Form.Select value={form.cheque_book} onChange={(e) => change('cheque_book', e.target.value)}>
                    <option value="">-- Manual number --</option>
                    {books.map((b) => <option key={b.id} value={b.id}>{b.cheque_book_no} ({b.available_count} left)</option>)}
                  </Form.Select>
                  <Form.Text className="text-muted">Picking a book auto-draws the next available leaf.</Form.Text>
                </Form.Group>
              </Col>
            )}
          </Row>

          <Row>
            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label>Cheque Number {!form.cheque_book && <span className="text-danger">*</span>}</Form.Label>
                <Form.Control value={form.cheque_number} onChange={(e) => change('cheque_number', e.target.value)} isInvalid={!!errors.cheque_number} placeholder="e.g., 000123" />
                <Form.Control.Feedback type="invalid">{errors.cheque_number}</Form.Control.Feedback>
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label>Amount <span className="text-danger">*</span></Form.Label>
                <Form.Control type="number" step="0.01" min="0" value={form.amount} onChange={(e) => change('amount', e.target.value)} isInvalid={!!errors.amount} />
                <Form.Control.Feedback type="invalid">{errors.amount}</Form.Control.Feedback>
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label>{issued ? 'Payee Name' : 'Drawer Name'}</Form.Label>
                <Form.Control
                  value={issued ? form.payee_name : form.drawer_name}
                  onChange={(e) => change(issued ? 'payee_name' : 'drawer_name', e.target.value)}
                  placeholder={issued ? 'Pay to…' : 'Received from…'}
                />
              </Form.Group>
            </Col>
          </Row>

          <Row>
            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label>Cheque Date <span className="text-danger">*</span></Form.Label>
                <Form.Control type="date" value={form.cheque_date} onChange={(e) => change('cheque_date', e.target.value)} isInvalid={!!errors.cheque_date} />
                <Form.Control.Feedback type="invalid">{errors.cheque_date}</Form.Control.Feedback>
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label>{issued ? 'Issued Date' : 'Received Date'}</Form.Label>
                <Form.Control type="date" value={form.received_or_issued_date} onChange={(e) => change('received_or_issued_date', e.target.value)} />
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label>Clearing Date</Form.Label>
                <Form.Control type="date" value={form.clearing_date} onChange={(e) => change('clearing_date', e.target.value)} />
              </Form.Group>
            </Col>
          </Row>

          <Row>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Account Head <span className="text-danger">*</span></Form.Label>
                <Form.Select value={form.account} onChange={(e) => change('account', e.target.value)} isInvalid={!!errors.account}>
                  <option value="">-- Select GL account --</option>
                  {accountOptions.map((a) => <option key={a.id} value={a.id}>{a.code ? `${a.code} — ` : ''}{a.name}</option>)}
                </Form.Select>
                <Form.Control.Feedback type="invalid">{errors.account}</Form.Control.Feedback>
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Journal <span className="text-danger">*</span></Form.Label>
                <Form.Select value={form.journal_type} onChange={(e) => change('journal_type', e.target.value)} isInvalid={!!errors.journal_type}>
                  <option value="">-- Select journal --</option>
                  {lookups.journals.map((j) => <option key={j.id} value={j.id}>{j.code ? `${j.code} — ` : ''}{j.name}</option>)}
                </Form.Select>
                <Form.Control.Feedback type="invalid">{errors.journal_type}</Form.Control.Feedback>
              </Form.Group>
            </Col>
          </Row>

          <Row>
            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label>Cost Center <span className="text-danger">*</span></Form.Label>
                <Form.Select value={form.cost_center} onChange={(e) => change('cost_center', e.target.value)} isInvalid={!!errors.cost_center}>
                  <option value="">-- Select --</option>
                  {lookups.costCenters.map((c) => <option key={c.id} value={c.id}>{c.cost_center_name}</option>)}
                </Form.Select>
                <Form.Control.Feedback type="invalid">{errors.cost_center}</Form.Control.Feedback>
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label>Project <span className="text-danger">*</span></Form.Label>
                <Form.Select value={form.project} onChange={(e) => change('project', e.target.value)} isInvalid={!!errors.project}>
                  <option value="">-- Select --</option>
                  {lookups.projects.map((p) => <option key={p.id} value={p.id}>{p.project_name || p.name || p.id}</option>)}
                </Form.Select>
                <Form.Control.Feedback type="invalid">{errors.project}</Form.Control.Feedback>
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label>Subsidiary (subledger)</Form.Label>
                <Form.Select value={form.subsidiary_entity} onChange={(e) => change('subsidiary_entity', e.target.value)}>
                  <option value="">-- None --</option>
                  {lookups.subsidiaries.map((s) => <option key={s.id} value={s.id}>{s.display_name || s.code || s.id}</option>)}
                </Form.Select>
              </Form.Group>
            </Col>
          </Row>

          <Row className="align-items-center">
            <Col md={8}>
              <Form.Group className="mb-3">
                <Form.Label>Remarks</Form.Label>
                <Form.Control as="textarea" rows={1} value={form.remarks} onChange={(e) => change('remarks', e.target.value)} />
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Check type="switch" id="cheque-pdc-switch" className="mt-2"
                label="Post-dated cheque (PDC)" checked={form.is_post_dated} onChange={(e) => change('is_post_dated', e.target.checked)} />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? <><Spinner animation="border" size="sm" className="me-1" />Saving…</> : <><IconifyIcon icon="solar:check-circle-broken" className="me-1" />{isEdit ? 'Update' : 'Create'}</>}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default ChequeModal
