'use client'

import React, { useState } from 'react'
import { Modal, Form } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'

export default function SyncActualsModal({ show, onHide, onConfirm, loading }) {
  const [asOf, setAsOf] = useState(() => new Date().toISOString().split('T')[0])

  const handleSubmit = (e) => {
    e.preventDefault()
    onConfirm({ as_of: asOf })
  }

  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton className="py-2">
        <Modal.Title className="fs-15 fw-semibold">Sync Actuals</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body className="py-3">
          <Form.Group>
            <Form.Label className="fs-12 text-muted mb-1">As Of Date</Form.Label>
            <Form.Control
              type="date"
              value={asOf}
              onChange={(e) => setAsOf(e.target.value)}
              required
            />
            <Form.Text className="text-muted fs-11 mt-1 d-block">
              Synchronize committed and actual cost values up to the selected date.
            </Form.Text>
          </Form.Group>
        </Modal.Body>
        <Modal.Footer className="py-1">
          <AppButton variant="outline-secondary" size="sm" onClick={onHide} disabled={loading}>
            Cancel
          </AppButton>
          <AppButton variant="primary" size="sm" type="submit" loading={loading}>
            Sync
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
