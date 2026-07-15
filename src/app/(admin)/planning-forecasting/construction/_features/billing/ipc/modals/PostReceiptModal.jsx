'use client'

import { useEffect, useState } from 'react'
import { Button, Col, Form, Modal, Row } from 'react-bootstrap'
import { showToast } from '@/utils/toast'
import GLPreviewPanel from '@/components/planning/GLPreviewPanel'
import LookupSelect from '../../../../components/LookupSelect'
import { ipcApi, lookupApi } from '../../../../utils/constructionApi'

const n = (v) => Number(v) || 0

const PostReceiptModal = ({ show, onHide, companyId, ipc, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show && ipc) {
      setForm({
        amount: ipc.net_certified_amount,
        receipt_date: new Date().toISOString().slice(0, 10),
      })
    }
  }, [show, ipc])

  const submit = async (e) => {
    e.preventDefault()
    if (!form.bank_account || !form.receipt_date) {
      showToast('Bank account and receipt date are required.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      await ipcApi.postReceipt(ipc.id, {
        bank_account: form.bank_account,
        receipt_date: form.receipt_date,
        amount: form.amount ? Number(form.amount) : null,
      })
      showToast('Receipt posted — IPC received.', 'success')
      onSaved()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to post receipt.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Post Client Receipt</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <GLPreviewPanel
            lines={[
              {
 account: 'Bank',
debit: n(form.amount) 
},
              {
 account: 'Accounts Receivable',
credit: n(form.amount) 
},
            ]}
            title="GL Preview — receipt"
            note="Creates a real Receipt (Dr Bank / Cr AR)."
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
              <Form.Label>Receipt Date <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="date"
                value={form.receipt_date || ''}
                onChange={(e) => setForm((f) => ({
 ...f,
receipt_date: e.target.value 
}))}
              />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="success" type="submit" disabled={submitting}>
            {submitting ? 'Posting…' : 'Post Receipt'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default PostReceiptModal
