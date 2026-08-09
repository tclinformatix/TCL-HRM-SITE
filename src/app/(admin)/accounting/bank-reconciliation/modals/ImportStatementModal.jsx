
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import { useState, useEffect } from 'react'
import { Modal, Form, Row, Col, Spinner } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useOpt from '@/hooks/useOpt'
import { reconciliationApi, SOURCE_FORMATS } from '../utils/reconciliationApi'
import { showToast } from '@/utils/toast'

const empty = (bankAccount = '') => ({
  bank_account: bankAccount || '',
  statement_date: new Date().toISOString().slice(0, 10),
  period_start: '',
period_end: '',
  opening_balance: '',
closing_balance: '',
  source_format: 'CSV',
})

/** Import a bank statement file (multipart). */
const ImportStatementModal = ({ show, bankAccounts = [], defaultBankAccount = '', onHide, onSaved }) => {
  const [form, setForm] = useState(empty(defaultBankAccount))
  const [file, setFile] = useState(null)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => { if (show) { setForm(empty(defaultBankAccount)); setFile(null); setErrors({}) } }, [show, defaultBankAccount])

  const bankOptions = useOpt(bankAccounts, 'id', (a) => `${a.account_number || a.id}${a.bank_name ? ` — ${a.bank_name}` : ''}`)
  const formatOptions = useOpt(SOURCE_FORMATS)

  const change = (f, v) => {
    setForm((p) => ({ ...p, [f]: v }))
    if (errors[f]) setErrors((p) => { const n = { ...p }; delete n[f]; return n })
  }

  const submit = async (e) => {
    e.preventDefault()
    const er = {}
    if (!form.bank_account) er.bank_account = 'Required'
    if (!form.statement_date) er.statement_date = 'Required'
    if (!file) er.file = 'A statement file is required'
    setErrors(er)
    if (Object.keys(er).length) return
    try {
      setSubmitting(true)
      await reconciliationApi.statements.import(form, file)
      showToast('Statement imported', 'success')
      onSaved?.()
    } catch (err) { showToast(err.message, 'danger') } finally { setSubmitting(false) }
  }

  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title><IconifyIcon icon="solar:upload-broken" className="me-2" />Import Bank Statement</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Form.Group className="mb-3">
            <Form.Label>Bank Account <span className="text-danger">*</span></Form.Label>
            <UniversalSearchableDropdown
              options={bankOptions}
              value={form.bank_account}
              onChange={(e) => change('bank_account', e.target.value)}
              placeholder="Select Bank Account"
              isInvalid={!!errors.bank_account}
              showIcon={false}
              compact
            />
            {errors.bank_account && <div className="text-danger small mt-1">{errors.bank_account}</div>}
          </Form.Group>
          <Row>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Statement Date <span className="text-danger">*</span></Form.Label>
                <UniversalDatePicker type="date" value={form.statement_date} onChange={(e) => change('statement_date', e.target.value)} isInvalid={!!errors.statement_date} />
                <Form.Control.Feedback type="invalid">{errors.statement_date}</Form.Control.Feedback>
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Format</Form.Label>
                <UniversalSearchableDropdown
                  options={formatOptions}
                  value={form.source_format}
                  onChange={(e) => change('source_format', e.target.value)}
                  placeholder="Select Format"
                  showIcon={false}
                  compact
                />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Period Start</Form.Label>
                <UniversalDatePicker type="date" value={form.period_start} onChange={(e) => change('period_start', e.target.value)} />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Period End</Form.Label>
                <UniversalDatePicker type="date" value={form.period_end} onChange={(e) => change('period_end', e.target.value)} />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Opening Balance</Form.Label>
                <Form.Control type="number" step="0.01" value={form.opening_balance} onChange={(e) => change('opening_balance', e.target.value)} />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Closing Balance</Form.Label>
                <Form.Control type="number" step="0.01" value={form.closing_balance} onChange={(e) => change('closing_balance', e.target.value)} />
              </Form.Group>
            </Col>
          </Row>
          <Form.Group>
            <Form.Label>Statement File <span className="text-danger">*</span></Form.Label>
            <Form.Control type="file" accept=".csv,.xls,.xlsx,.ofx" onChange={(e) => setFile(e.target.files?.[0] || null)} isInvalid={!!errors.file} />
            <Form.Control.Feedback type="invalid">{errors.file}</Form.Control.Feedback>
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? <><Spinner animation="border" size="sm" className="" />Importing…</> : 'Import'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default ImportStatementModal


