'use client'

import { useEffect, useState } from 'react'
import { Button, Col, Form, Modal, Row } from 'react-bootstrap'
import { showToast } from '@/utils/toast'
import GLPreviewPanel from '@/components/planning/GLPreviewPanel'
import LookupSelect from '../../../../components/LookupSelect'
import { raBillApi, lookupApi } from '../../../../utils/constructionApi'

const n = (v) => Number(v) || 0

const PayRaModal = ({ show, onHide, companyId, ra, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show && ra) {
      setForm({
        amount: ra.net_payable_amount,
        payment_date: new Date().toISOString().slice(0, 10),
      })
    }
  }, [show, ra])

  const submit = async (e) => {
    e.preventDefault()
    if (!form.bank_account || !form.payment_date) {
      showToast('Bank account and payment date are required.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      await raBillApi.pay(ra.id, {
        bank_account: form.bank_account,
        payment_date: form.payment_date,
        amount: form.amount ? Number(form.amount) : null,
      })
      showToast('Payment posted — RA bill paid.', 'success')
      onSaved()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to pay.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Pay RA Bill</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <GLPreviewPanel
            lines={[
              {
 account: 'Accounts Payable',
debit: n(form.amount) 
},
              {
 account: 'Bank',
credit: n(form.amount) 
},
            ]}
            title="GL Preview — payment"
            note="Creates a real Payment (Dr AP / Cr Bank)."
          />
          <Row className="g-3">
            <Col md={12}>
              <LookupSelect
                label="Bank Account"
                required
                fetcher={companyId ? () => lookupApi.bankAccounts(companyId) : null}
                fetchKey={`bank-${companyId}-${show}`}
                value={form.bank_account}
                onChange={(v) => setForm((f) => ({
 ...f,
bank_account: v 
}))}
                placeholder="Select bank account"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Amount</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.amount || ''}
                onChange={(e) => setForm((f) => ({
 ...f,
amount: e.target.value 
}))}
              />
            </Col>
            <Col md={6}>
              <Form.Label>Payment Date <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="date"
                value={form.payment_date || ''}
                onChange={(e) => setForm((f) => ({
 ...f,
payment_date: e.target.value 
}))}
              />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="success" type="submit" disabled={submitting}>
            {submitting ? 'Paying…' : 'Pay'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default PayRaModal
