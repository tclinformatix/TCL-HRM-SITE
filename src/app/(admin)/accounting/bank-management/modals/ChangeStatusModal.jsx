'use client'

import { useState, useEffect } from 'react'
import { Modal, Form, Alert } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { ACCOUNT_STATUS_OPTIONS } from '../utils/helper'

/**
 * Change a bank account's status (ACTIVE / DORMANT / FROZEN / CLOSED) with an
 * optional note. The transition + history are recorded server-side.
 */
const ChangeStatusModal = ({ show, account, onHide, onConfirm, submitting, error }) => {
  const [status, setStatus] = useState('')
  const [note, setNote] = useState('')

  useEffect(() => {
    if (show) {
      setStatus(account?.status || '')
      setNote('')
    }
  }, [show, account])

  const submit = (e) => {
    e.preventDefault()
    onConfirm({
 status,
note 
})
  }

  return (
    <Modal show={show} onHide={onHide} centered>
      <Form onSubmit={submit}>
        <Modal.Header closeButton>
          <Modal.Title className="d-flex align-items-center gap-2 fs-5">
            <IconifyIcon icon="solar:shield-keyhole-broken" /> Change Account Status
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {error && <Alert variant="danger" className="py-2">{error}</Alert>}
          <p className="text-muted small mb-3">
            {account?.account_name || account?.account_number} — current status <strong>{account?.status}</strong>
          </p>
          <Form.Label>New Status <span className="text-danger">*</span></Form.Label>
          <Form.Select value={status} onChange={(e) => setStatus(e.target.value)} required className="mb-3">
            <option value="">Select status…</option>
            {ACCOUNT_STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </Form.Select>
          <Form.Label>Note</Form.Label>
          <Form.Control as="textarea" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Reason for the status change (optional)" />
        </Modal.Body>
        <Modal.Footer>
          <AppButton variant="light" onClick={onHide} disabled={submitting} className="d-inline-flex align-items-center gap-1">
            <IconifyIcon icon="solar:close-circle-broken" className="fs-16" /> Cancel
          </AppButton>
          <AppButton type="submit" variant="primary" disabled={submitting || !status || status === account?.status} className="d-inline-flex align-items-center gap-1">
            <IconifyIcon icon="solar:diskette-broken" className="fs-16" /> {submitting ? 'Updating…' : 'Update Status'}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default ChangeStatusModal
