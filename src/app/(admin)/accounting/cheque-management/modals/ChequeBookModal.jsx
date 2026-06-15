import { useState, useEffect } from 'react'
import { Modal, Button, Form, Row, Col, Spinner, Alert } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import useOpt from '@/hooks/useOpt'
import { chequeApi } from '../utils/chequeApi'

const empty = (bankAccount = '') => ({
  bank_account: bankAccount || '',
  cheque_book_no: '',
  cheque_book_name: '',
  prefix: '',
  first_page_number: '',
  last_page_number: '',
  description: '',
})

/** Register a cheque book (the backend generates leaves) or edit its details.
 *  When editing, the page range + bank account are locked (leaves already exist). */
const ChequeBookModal = ({ show, book = null, bankAccounts = [], defaultBankAccount = '', onHide, onSaved, showAlert }) => {
  const isEdit = !!book
  const [form, setForm] = useState(empty(defaultBankAccount))
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const bankAccountOptions = useOpt(
    bankAccounts,
    'id',
    (a) => `${a.account_number || a.account_name || a.id}${a.bank_name ? ` — ${a.bank_name}` : ''}`
  )

  useEffect(() => {
    if (!show) return
    if (isEdit && book) {
      setForm({
        bank_account: book.bank_account || '',
        cheque_book_no: book.cheque_book_no || '',
        cheque_book_name: book.cheque_book_name || '',
        prefix: book.prefix || '',
        first_page_number: book.first_page_number ?? '',
        last_page_number: book.last_page_number ?? '',
        description: book.description || '',
      })
    } else {
      setForm(empty(defaultBankAccount))
    }
    setErrors({}); setError('')
  }, [show, defaultBankAccount, book]) // eslint-disable-line react-hooks/exhaustive-deps

  const change = (f, v) => {
    setForm((p) => ({ ...p, [f]: v }))
    if (errors[f]) setErrors((p) => { const n = { ...p }; delete n[f]; return n })
  }

  const validate = () => {
    const e = {}
    if (!form.bank_account) e.bank_account = 'Required'
    if (!form.cheque_book_no.trim()) e.cheque_book_no = 'Required'
    if (form.first_page_number === '') e.first_page_number = 'Required'
    if (form.last_page_number === '') e.last_page_number = 'Required'
    if (form.first_page_number !== '' && form.last_page_number !== '' && Number(form.last_page_number) < Number(form.first_page_number)) {
      e.last_page_number = 'Last page must be ≥ first page'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const submit = async (ev) => {
    ev.preventDefault()
    if (!validate()) return
    try {
      setSubmitting(true); setError('')
      if (isEdit) {
        await chequeApi.books.update(book.id, {
          cheque_book_no: form.cheque_book_no,
          cheque_book_name: form.cheque_book_name,
          prefix: form.prefix,
          description: form.description,
        })
        showAlert?.('Cheque book updated', 'success')
      } else {
        await chequeApi.books.create({
          ...form,
          first_page_number: Number(form.first_page_number),
          last_page_number: Number(form.last_page_number),
        })
        showAlert?.('Cheque book created', 'success')
      }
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
        <Modal.Title><IconifyIcon icon="solar:notebook-broken" className="me-2" />{isEdit ? 'Edit' : 'Add'} Cheque Book</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          {error && <Alert variant="danger">{error}</Alert>}
          <Form.Group className="mb-3">
            <UniversalSearchableDropdown
              label="Bank Account"
              required
              options={bankAccountOptions}
              value={form.bank_account}
              onChange={(e) => change('bank_account', e.target.value)}
              isInvalid={!!errors.bank_account}
              disabled={isEdit}
              placeholder="Select bank account..."
              showIcon={false}
            />
            {errors.bank_account && (
              <div className="text-danger small mt-1">{errors.bank_account}</div>
            )}
          </Form.Group>
          <Row>
            <Col md={7}>
              <Form.Group className="mb-3">
                <Form.Label>Book Number <span className="text-danger">*</span></Form.Label>
                <Form.Control value={form.cheque_book_no} onChange={(e) => change('cheque_book_no', e.target.value)} isInvalid={!!errors.cheque_book_no} />
                <Form.Control.Feedback type="invalid">{errors.cheque_book_no}</Form.Control.Feedback>
              </Form.Group>
            </Col>
            <Col md={5}>
              <Form.Group className="mb-3">
                <Form.Label>Prefix</Form.Label>
                <Form.Control value={form.prefix} onChange={(e) => change('prefix', e.target.value)} placeholder="e.g., A" />
              </Form.Group>
            </Col>
          </Row>
          <Form.Group className="mb-3">
            <Form.Label>Book Name</Form.Label>
            <Form.Control value={form.cheque_book_name} onChange={(e) => change('cheque_book_name', e.target.value)} />
          </Form.Group>
          <Row>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>First Page No <span className="text-danger">*</span></Form.Label>
                <Form.Control type="number" value={form.first_page_number} onChange={(e) => change('first_page_number', e.target.value)} isInvalid={!!errors.first_page_number} disabled={isEdit} />
                <Form.Control.Feedback type="invalid">{errors.first_page_number}</Form.Control.Feedback>
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Last Page No <span className="text-danger">*</span></Form.Label>
                <Form.Control type="number" value={form.last_page_number} onChange={(e) => change('last_page_number', e.target.value)} isInvalid={!!errors.last_page_number} disabled={isEdit} />
                <Form.Control.Feedback type="invalid">{errors.last_page_number}</Form.Control.Feedback>
              </Form.Group>
            </Col>
          </Row>
          <Form.Group>
            <Form.Label>Description</Form.Label>
            <Form.Control as="textarea" rows={2} value={form.description} onChange={(e) => change('description', e.target.value)} />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? <><Spinner animation="border" size="sm" className="me-1" />Saving…</> : (isEdit ? 'Update' : 'Create')}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default ChequeBookModal
