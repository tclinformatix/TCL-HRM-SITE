'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useState, useEffect } from 'react'
import Button from '@/components/ui/AppButton';
import { Modal, Form, Spinner, Alert } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { vendorBillApi } from '../utils/vendorBillApi'
import { fmt } from '../utils/helper'

/**
 * Lifecycle transitions that need input:
 *   reject  → rejection_reason
 *   reverse → reversal_date + reason
 * `action` = { bill, key, needs, label } | null
 */
const VendorBillActionModal = ({ action, onHide, onDone, showAlert }) => {
  const [reason, setReason] = useState('')
  const [reversalDate, setReversalDate] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (action) {
      setReason('')
      setReversalDate(action.bill?.supplier_invoice_date || new Date().toISOString().slice(0, 10))
      setError('')
    }
  }, [action])

  if (!action) return null
  const { bill, key, needs, label } = action
  const reasonRequired = needs === 'reject'

  const submit = async (ev) => {
    ev.preventDefault()
    if (reasonRequired && !reason.trim()) { setError('A reason is required to reject.'); return }
    try {
      setBusy(true); setError('')
      if (key === 'reject') {
        await vendorBillApi.bills.reject(bill.id, {
 rejection_reason: reason,
reason 
})
      } else if (key === 'reverse') {
        await vendorBillApi.bills.reverse(bill.id, {
 reversal_date: reversalDate,
reason 
})
      } else if (key === 'submitApproval') {
        // Guard against the former silent no-op if this key is ever routed here.
        await vendorBillApi.bills.submitApproval(bill.id)
      }
      showAlert?.(`${label} done`, 'success')
      onDone?.()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal show={!!action} onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title>{label} · {bill.bill_no}</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          {error && <Alert variant="danger">{error}</Alert>}
          <p className="text-muted small">Payable {fmt(bill.total_payable)} · {bill.status_display || bill.status}</p>

          {needs === 'reverse' && (
            <Form.Group className="mb-2">
              <Form.Label>Reversal Date</Form.Label>
              <UniversalDatePicker type="date" value={reversalDate} onChange={(e) => setReversalDate(e.target.value)} />
              <Form.Text className="text-muted">Posts a mirror entry and unwinds the AP booking.</Form.Text>
            </Form.Group>
          )}

          <Form.Group className="mb-2">
            <Form.Label>Reason{reasonRequired ? '' : ' (optional)'}</Form.Label>
            <Form.Control as="textarea" rows={2} value={reason} onChange={(e) => setReason(e.target.value)}
              placeholder={`Why are you ${label.toLowerCase()}ing this bill?`} />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onHide} disabled={busy}>Close</Button>
          <Button variant="primary" type="submit" disabled={busy}>
            {busy ? <><Spinner animation="border" size="sm" className="" />Working…</> : <><IconifyIcon icon="solar:check-circle-broken" className="" />Confirm {label}</>}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default VendorBillActionModal
