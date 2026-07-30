'use client'

import React, { useState, useEffect } from 'react'
import { Row, Col, Form } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const BulkStatusUpdateModal = ({
  show,
  onHide,
  onSubmit,
  selectedCount = 0,
  statusOptions = [],
  submitting = false,
}) => {
  const [status, setStatus] = useState('')

  useEffect(() => {
    if (show) {
      setStatus('')
    }
  }, [show])

  const handleSubmit = (e) => {
    if (e?.preventDefault) e.preventDefault()
    if (!status) return

    onSubmit(status)
  }

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Bulk Update Status"
      size="md"
      onSubmit={handleSubmit}
      submitLabel="Update Status"
      submitting={submitting}
      submitDisabled={!status || submitting}>
      <Row className="g-3">
        <Col md={12}>
          <div className="alert alert-info py-2 px-3 fs-13 mb-0">
            You have selected <strong>{selectedCount}</strong> pay period{selectedCount !== 1 ? 's' : ''} to update.
          </div>
        </Col>

        <Col md={12}>
          <Form.Group>
            <Form.Label>
              New Status <span className="text-danger">*</span>
            </Form.Label>
            <UniversalSearchableDropdown
              options={statusOptions}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              placeholder="Select Status"
              showIcon={false}
              isClearable={false}
              name="status"
            />
          </Form.Group>
        </Col>
      </Row>
    </AppModal>
  )
}

export default BulkStatusUpdateModal
