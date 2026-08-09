
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import { useState, useEffect } from 'react'
import { Modal, Form, Row, Col, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useOpt from '@/hooks/useOpt'
import { chequeApi } from '../utils/chequeApi'
import { showToast } from '@/utils/toast'
import AppButton from '@/components/ui/AppButton'

const empty = (bankAccount = '') => ({
  bank_account: bankAccount || '',
  slip_number: '',
  deposit_date: new Date().toISOString().slice(0, 10),
  remarks: '',
})

const DepositSlipModal = ({ show, companyId, bankAccounts = [], defaultBankAccount = '', onHide, onSaved, showAlert }) => {
  const [form, setForm] = useState(empty(defaultBankAccount))
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const bankAccountOptions = useOpt(
    bankAccounts,
    'id',
    (a) => `${a.account_number || a.id}${a.bank_name ? ` — ${a.bank_name}` : ''}`
  )

  useEffect(() => {
    if (show) { setForm(empty(defaultBankAccount)); setErrors({}) }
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
      setSubmitting(true)
      await chequeApi.slips.create({ company: companyId, ...form })
      showAlert?.('Deposit slip created', 'success')
      onSaved?.()
    } catch (e) {
      showToast(e.message || 'An error occurred', 'danger')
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
          <Form.Group className="mb-3">
            <UniversalSearchableDropdown
              label="Bank Account"
              required
              options={bankAccountOptions}
              value={form.bank_account}
              onChange={(e) => change('bank_account', e.target.value)}
              isInvalid={!!errors.bank_account}
              placeholder="Select bank account..."
              showIcon={false}
            />
            {errors.bank_account && (
              <div className="text-danger small mt-1">{errors.bank_account}</div>
            )}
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
                <UniversalDatePicker type="date" value={form.deposit_date} onChange={(e) => change('deposit_date', e.target.value)} isInvalid={!!errors.deposit_date} />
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
          <AppButton variant="outline-secondary" onClick={onHide} disabled={submitting}>Cancel</AppButton>
          <AppButton variant="primary" type="submit" disabled={submitting}>
            {submitting ? <><Spinner animation="border" size="sm" className="" />Saving…</> : 'Create'}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default DepositSlipModal
