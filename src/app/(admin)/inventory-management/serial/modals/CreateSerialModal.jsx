'use client'

import React, { useState, useEffect } from 'react'
import { Form, Modal, Row, Col, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const CreateSerialModal = ({
  show,
  onHide,
  onSubmit,
  itemOptions = [],
  fixedItemId = null,
  submitting = false,
  initialFilters = {},
}) => {
  const [formData, setFormData] = useState({
    item: '',
    serial_no: '',
    is_active: true,
  })

  useEffect(() => {
    if (show) {
      setFormData({
        item: fixedItemId || initialFilters?.item_id || '',
        serial_no: '',
        is_active: true,
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, fixedItemId])

  const handleChange = (key, value) => {
    setFormData((prev) => ({
 ...prev,
[key]: value 
}))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!formData.serial_no.trim() || !formData.item) {
      return
    }

    const payload = {
      item: formData.item,
      serial_no: formData.serial_no.trim(),
      is_active: formData.is_active,
    }
    onSubmit(payload)
  }

  const isFormValid = formData.serial_no.trim() && formData.item

  return (
    <Modal show={show} onHide={onHide} centered size="md">
      <Modal.Header closeButton>
        <Modal.Title>Create Serial Number</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          <Row className="g-3">
            {!fixedItemId && (
              <Col md={12}>
                <UniversalSearchableDropdown
                  label="Item"
                  required
                  options={itemOptions}
                  value={formData.item}
                  onChange={(e) => handleChange('item', e.target.value)}
                  placeholder="Select Item"
                  showIcon={false}
                />
              </Col>
            )}

            <Col md={12}>
              <Form.Group>
                <Form.Label>
                  Serial Number <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="text"
                  value={formData.serial_no}
                  onChange={(e) => handleChange('serial_no', e.target.value)}
                  placeholder="Enter unique serial number"
                  required
                />
              </Form.Group>
            </Col>

            <Col md={12}>
              <Form.Check
                type="checkbox"
                id="serial-active-checkbox"
                label="Is Active"
                checked={formData.is_active}
                onChange={(e) => handleChange('is_active', e.target.checked)}
              />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <AppButton variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton
            variant="primary"
            type="submit"
            className="d-inline-flex align-items-center gap-1"
            disabled={submitting || !isFormValid}>
            {submitting && <Spinner animation="border" size="sm" />}
            <span>Create Serial</span>
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreateSerialModal
