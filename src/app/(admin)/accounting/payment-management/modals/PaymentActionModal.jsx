'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useState, useEffect } from 'react'
import Button from '@/components/ui/AppButton';
import { Modal, Form, Spinner, Alert } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { paymentApi } from '../utils/paymentApi'
import { fmt } from '../utils/helper'

/**
 * Lifecycle transitions that need extra input:
 *   cancel  → reason
 *   reverse → reversal_date + reason
 * `action` = { payment, key, needs, label } | null
 */
const PaymentActionModal = ({ action, onHide, onDone, showAlert }) => {
  const [reason, setReason] = useState('')
  const [reversalDate, setReversalDate] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (action) {
      setReason('')
      setReversalDate(action.payment?.payment_date || new Date().toISOString().slice(0, 10))
      setError('')
    }
  }, [action])

  if (!action) return null
  const { payment, key, needs, label } = action

  const submit = async (ev) => {
    ev.preventDefault()
    try {
      setBusy(true); setError('')
      if (key === 'cancel') {
        await paymentApi.payments.cancel(payment.id, reason)
      } else if (key === 'reverse') {
        await paymentApi.payments.reverse(payment.id, { reversal_date: reversalDate, reason })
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
        <Modal.Title>{label} payment {payment.payment_no}</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          {error && <Alert variant="danger">{error}</Alert>}
          <p className="text-muted small">Amount {fmt(payment.amount)} · {payment.status_display || payment.status}</p>

          {needs === 'reverse' && (
            <Form.Group className="mb-2">
              <Form.Label>Reversal Date</Form.Label>
              <UniversalDatePicker type="date" value={reversalDate} onChange={(e) => setReversalDate(e.target.value)} />
              <Form.Text className="text-muted">Posts a mirror entry and unwinds the AP settlement.</Form.Text>
            </Form.Group>
          )}

          <Form.Group className="mb-2">
            <Form.Label>Reason{needs === 'reverse' ? ' (optional)' : ''}</Form.Label>
            <Form.Control as="textarea" rows={2} value={reason} onChange={(e) => setReason(e.target.value)}
              placeholder={`Why are you ${label.toLowerCase()}ing this payment?`} />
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

export default PaymentActionModal
