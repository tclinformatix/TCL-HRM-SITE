'use client'

import React, { useState, useEffect } from 'react'
import { Form, Modal, Row, Col, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'

const CreateQcModal = ({
  show,
  onHide,
  onSubmit,
  grnOptions = [],
  submitting = false,
  initialGrnId = '',
}) => {
  const [grnId, setGrnId] = useState('')

  // Sync initial values and reset when modal shows
  useEffect(() => {
    if (show) {
      setGrnId(initialGrnId || '')
    }
  }, [show, initialGrnId])

  const handleSubmit = (e) => {
    e.preventDefault()

    if (!grnId) {
      showToast('Please select a Goods Receipt Note (GRN).', 'warning')
      return
    }

    onSubmit(grnId)
  }

  return (
    <Modal show={show} onHide={onHide} centered size="md">
      <Modal.Header closeButton className="border-bottom py-2.5">
        <Modal.Title className="fs-16 fw-semibold text-dark">Create QC Inspection</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body className="p-3">
          <Row className="g-3">
            <Col md={12}>
              <UniversalSearchableDropdown
                label="Goods Receipt Note (GRN)"
                required
                options={grnOptions}
                value={grnId}
                onChange={(e) => setGrnId(e.target.value)}
                placeholder="Select GRN"
                showIcon={false}
              />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="border-top py-2.5">
          <AppButton variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton
            variant="primary"
            type="submit"
            className="d-inline-flex align-items-center gap-1"
            disabled={submitting || !grnId}>
            {submitting && <Spinner animation="border" size="sm" />}
            <span>Create Inspection</span>
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreateQcModal
