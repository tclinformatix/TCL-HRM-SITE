
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import { useState, useEffect } from 'react'
import { Modal, Form, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { chequeApi } from '../utils/chequeApi'
import { BOUNCE_REASONS, fmt } from '../utils/helper'
import { showToast } from '@/utils/toast'
import AppButton from '@/components/ui/AppButton'

/**
 * One modal for the cheque transitions that need extra input:
 *   clear  → clear_date
 *   bounce → reason + note + fee_amount
 *   stop / cancel → reason
 * `action` = { cheque, key, needs, label } | null
 */
const ChequeActionModal = ({ action, onHide, onDone, showAlert }) => {
  const [clearDate, setClearDate] = useState('')
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')
  const [bounceReason, setBounceReason] = useState('INSUFFICIENT_FUNDS')
  const [feeAmount, setFeeAmount] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (action) {
      setClearDate(new Date().toISOString().slice(0, 10))
      setReason(''); setNote(''); setBounceReason('INSUFFICIENT_FUNDS'); setFeeAmount('')
    }
  }, [action])

  if (!action) return null
  const { cheque, key, needs, label } = action

  const submit = async (ev) => {
    ev.preventDefault()
    try {
      setBusy(true)
      if (needs === 'clear') {
        await chequeApi.cheques.clear(cheque.id, clearDate)
      } else if (needs === 'bounce') {
        await chequeApi.cheques.bounce(cheque.id, { reason: bounceReason, note, fee_amount: feeAmount ? Number(feeAmount) : 0 })
      } else if (key === 'stop') {
        await chequeApi.cheques.stop(cheque.id, reason)
      } else if (key === 'cancel') {
        await chequeApi.cheques.cancel(cheque.id, reason)
      }
      showAlert?.(`${label} done`, 'success')
      onDone?.()
    } catch (e) {
      showToast(e.message || 'An error occurred', 'danger')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal show={!!action} onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title>{label} cheque #{cheque.cheque_number}</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <p className="text-muted small">Amount {fmt(cheque.amount)} · {cheque.status_display || cheque.status}</p>

          {needs === 'clear' && (
            <Form.Group className="mb-2">
              <Form.Label>Clearing Date</Form.Label>
              <UniversalDatePicker type="date" value={clearDate} onChange={(e) => setClearDate(e.target.value)} />
              <Form.Text className="text-muted">Posts the stage-2 clearing entry to the bank GL.</Form.Text>
            </Form.Group>
          )}

          {needs === 'bounce' && (
            <>
              <Form.Group className="mb-2">
                <UniversalSearchableDropdown
                  label="Reason"
                  options={BOUNCE_REASONS}
                  value={bounceReason}
                  onChange={(e) => setBounceReason(e.target.value)}
                  placeholder="Select Reason..."
                  showIcon={false}
                />
              </Form.Group>
              <Form.Group className="mb-2">
                <Form.Label>Bank charge / fee (optional)</Form.Label>
                <Form.Control type="number" step="0.01" min="0" value={feeAmount} onChange={(e) => setFeeAmount(e.target.value)} placeholder="0.00" />
              </Form.Group>
              <Form.Group className="mb-2">
                <Form.Label>Note</Form.Label>
                <Form.Control as="textarea" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
              </Form.Group>
            </>
          )}

          {needs === 'reason' && (
            <Form.Group className="mb-2">
              <Form.Label>Reason</Form.Label>
              <Form.Control as="textarea" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={`Why are you ${label.toLowerCase()}ing this cheque?`} />
            </Form.Group>
          )}
        </Modal.Body>
        <Modal.Footer>
          <AppButton variant="outline-secondary" onClick={onHide} disabled={busy}>Cancel</AppButton>
          <AppButton variant="primary" type="submit" disabled={busy}>
            {busy ? <><Spinner animation="border" size="sm" className="" />Working…</> : <><IconifyIcon icon="solar:check-circle-broken" className="" />Confirm {label}</>}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default ChequeActionModal
