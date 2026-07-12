'use client'

import React, { useState, useEffect } from 'react'
import { Form, Modal, Row, Col, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'

const CreateBatchModal = ({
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
    batch_number: '',
    manufacture_date: '',
    expiry_date: '',
    is_active: true,
  })

  useEffect(() => {
    if (show) {
      setFormData({
        item: fixedItemId || initialFilters?.item_id || '',
        batch_number: '',
        manufacture_date: '',
        expiry_date: '',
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
    if (!formData.item || !formData.batch_number.trim()) {
      return
    }

    if (formData.manufacture_date && new Date(formData.manufacture_date) > new Date()) {
      showToast('Manufacture date cannot be in the future.', 'warning')
      return
    }

    if (formData.manufacture_date && formData.expiry_date) {
      if (new Date(formData.expiry_date) < new Date(formData.manufacture_date)) {
        showToast('Expiry date cannot be earlier than manufacture date.', 'warning')
        return
      }
    }

    onSubmit({
      item: formData.item,
      batch_number: formData.batch_number.trim(),
      manufacture_date: formData.manufacture_date || null,
      expiry_date: formData.expiry_date || null,
      is_active: formData.is_active,
    })
  }

  const isFormValid = formData.item && formData.batch_number.trim()

  return (
    <Modal show={show} onHide={onHide} centered size="md">
      <Modal.Header closeButton>
        <Modal.Title>Create Batch</Modal.Title>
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
                  Batch Number <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="text"
                  value={formData.batch_number}
                  onChange={(e) => handleChange('batch_number', e.target.value)}
                  placeholder="Enter batch number"
                  required
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Manufacture Date</Form.Label>
                <Form.Control
                  type="date"
                  value={formData.manufacture_date}
                  onChange={(e) => handleChange('manufacture_date', e.target.value)}
                  max={new Date().toISOString().split('T')[0]}
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Expiry Date</Form.Label>
                <Form.Control
                  type="date"
                  value={formData.expiry_date}
                  onChange={(e) => handleChange('expiry_date', e.target.value)}
                />
              </Form.Group>
            </Col>

            <Col md={12}>
              <Form.Check
                type="checkbox"
                id="batch-active-checkbox"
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
            <span>Create Batch</span>
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreateBatchModal
