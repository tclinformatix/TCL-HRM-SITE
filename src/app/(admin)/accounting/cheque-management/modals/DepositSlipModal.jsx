import { useState, useEffect } from 'react'
import { Modal, Button, Form, Row, Col, Spinner, Alert } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { chequeApi } from '../utils/chequeApi'

const empty = (bankAccount = '') => ({
  bank_account: bankAccount || '',
  slip_number: '',
  deposit_date: new Date().toISOString().slice(0, 10),
  remarks: '',
})

const DepositSlipModal = ({ show, companyId, bankAccounts = [], defaultBankAccount = '', onHide, onSaved, showAlert }) => {
  const [form, setForm] = useState(empty(defaultBankAccount))
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) { setForm(empty(defaultBankAccount)); setErrors({}); setError('') }
  }, [show, defaultBankAccount])

  const change = (f, v) => {
    setForm((p) => ({ ...p, [f]: v }))
    if (errors[f]) setErrors((p) => { const n = { ...p }; delete n[f]; return n })
  }

  const validate = () => {
    const e = {}
    if (!form.bank_account) e.bank_account = 'Required'
    if (!form.slip_number.trim()) e.slip_number = 'Required'
    if (!form.deposit_date) e.deposit_date = 'Required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const submit = async (ev) => {
    ev.preventDefault()
    if (!validate()) return
    try {
      setSubmitting(true); setError('')
      await chequeApi.slips.create({ company: companyId, ...form })
      showAlert?.('Deposit slip created', 'success')
      onSaved?.()
    } catch (e) {
      setError(e.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title><IconifyIcon icon="solar:bill-check-broken" className="me-2" />New Deposit Slip</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          {error && <Alert variant="danger">{error}</Alert>}
          <Form.Group className="mb-3">
            <Form.Label>Bank Account <span className="text-danger">*</span></Form.Label>
            <Form.Select value={form.bank_account} onChange={(e) => change('bank_account', e.target.value)} isInvalid={!!errors.bank_account}>
              <option value="">-- Select --</option>
              {bankAccounts.map((a) => <option key={a.id} value={a.id}>{a.account_number || a.account_name || a.id}{a.bank_name ? ` — ${a.bank_name}` : ''}</option>)}
            </Form.Select>
            <Form.Control.Feedback type="invalid">{errors.bank_account}</Form.Control.Feedback>
          </Form.Group>
          <Row>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Slip Number <span className="text-danger">*</span></Form.Label>
                <Form.Control value={form.slip_number} onChange={(e) => change('slip_number', e.target.value)} isInvalid={!!errors.slip_number} />
                <Form.Control.Feedback type="invalid">{errors.slip_number}</Form.Control.Feedback>
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Deposit Date <span className="text-danger">*</span></Form.Label>
                <Form.Control type="date" value={form.deposit_date} onChange={(e) => change('deposit_date', e.target.value)} isInvalid={!!errors.deposit_date} />
                <Form.Control.Feedback type="invalid">{errors.deposit_date}</Form.Control.Feedback>
              </Form.Group>
            </Col>
          </Row>
          <Form.Group>
            <Form.Label>Remarks</Form.Label>
            <Form.Control as="textarea" rows={2} value={form.remarks} onChange={(e) => change('remarks', e.target.value)} />
          </Form.Group>
          <Form.Text className="text-muted">After creating the slip, add received cheques to it from the “Cheques” action.</Form.Text>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? <><Spinner animation="border" size="sm" className="me-1" />Saving…</> : 'Create'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default DepositSlipModal
