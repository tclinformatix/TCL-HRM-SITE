
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import { useState, useEffect } from 'react'
import { Modal, Form, Row, Col, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { cashApi } from '../utils/cashApi'

const empty = { bank_account: '', amount: '', reason: '', release_date: '' }

/** Tag part of a bank account's balance as restricted (reduces available cash). */
const RestrictCashModal = ({ show, bankAccounts = [], onHide, onSaved, showAlert }) => {
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => { if (show) { setForm(empty); setErrors({}); } }, [show])

  const change = (f, v) => {
    setForm((p) => ({ ...p, [f]: v }))
    if (errors[f]) setErrors((p) => { const n = { ...p }; delete n[f]; return n })
  }

  const submit = async (e) => {
    e.preventDefault()
    const er = {}
    if (!form.bank_account) er.bank_account = 'Required'
    if (form.amount === '' || Number(form.amount) <= 0) er.amount = 'Enter a positive amount'
    setErrors(er)
    if (Object.keys(er).length) return
    try {
      setSubmitting(true)
      await cashApi.restrict({ ...form, amount: Number(form.amount), release_date: form.release_date || null })
      showAlert?.('Restricted cash tag created', 'success')
      onSaved?.()
    } catch (err) {
      showAlert?.(err.message, 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title><IconifyIcon icon="solar:lock-keyhole-broken" className="me-2" />Restrict Cash</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Form.Group className="mb-3">
            <UniversalSearchableDropdown
              label="Bank Account"
              required
              options={bankAccounts.map((a) => ({
                value: String(a.id),
                label: `${a.account_number || a.id}${a.bank_name ? ` — ${a.bank_name}` : ''}`
              }))}
              value={form.bank_account}
              onChange={(e) => change('bank_account', e.target.value)}
              placeholder="Select Bank Account"
              isInvalid={!!errors.bank_account}
              icon="solar:card-2-broken"
            />
            {errors.bank_account && <div className="text-danger small mt-1">{errors.bank_account}</div>}
          </Form.Group>
          <Row>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Amount <span className="text-danger">*</span></Form.Label>
                <Form.Control type="number" step="0.01" min="0" value={form.amount} onChange={(e) => change('amount', e.target.value)} isInvalid={!!errors.amount} />
                <Form.Control.Feedback type="invalid">{errors.amount}</Form.Control.Feedback>
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Release date</Form.Label>
                <UniversalDatePicker type="date" value={form.release_date} onChange={(e) => change('release_date', e.target.value)} />
              </Form.Group>
            </Col>
          </Row>
          <Form.Group>
            <Form.Label>Reason</Form.Label>
            <Form.Control as="textarea" rows={2} value={form.reason} onChange={(e) => change('reason', e.target.value)} placeholder="e.g., lien / escrow / fixed deposit hold" />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <AppButton variant="secondary" onClick={onHide} disabled={submitting}>Cancel</AppButton>
          <AppButton variant="primary" type="submit" disabled={submitting}>
            {submitting ? <><Spinner animation="border" size="sm" className="" />Saving…</> : 'Restrict'}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default RestrictCashModal
