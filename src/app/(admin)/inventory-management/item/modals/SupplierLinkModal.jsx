'use client'

import React, { useState, useEffect } from 'react'
import { Form, Modal, Row, Col, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const SupplierLinkModal = ({
  show,
  onHide,
  onSubmit,
  supplierOptions = [],
  editingRecord = null, // if present, we are in Edit Mode
  submitting = false,
}) => {
  const [formData, setFormData] = useState({
    supplier: '',
    supplier_sku: '',
    last_purchase_price: '',
    lead_time_days: '',
    is_preferred: false,
  })

  useEffect(() => {
    if (show) {
      if (editingRecord) {
        setFormData({
          supplier: editingRecord.supplier || '',
          supplier_sku: editingRecord.supplier_sku || '',
          last_purchase_price: editingRecord.last_purchase_price || '',
          lead_time_days: editingRecord.lead_time_days || '',
          is_preferred: editingRecord.is_preferred || false,
        })
      } else {
        setFormData({
          supplier: '',
          supplier_sku: '',
          last_purchase_price: '',
          lead_time_days: '',
          is_preferred: false,
        })
      }
    }
  }, [show, editingRecord])

  const handleChange = (key, value) => {
    setFormData((prev) => ({
 ...prev,
[key]: value 
}))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!editingRecord && !formData.supplier) return

    const payload = {
      supplier_sku: formData.supplier_sku.trim() || null,
      last_purchase_price: formData.last_purchase_price ? String(formData.last_purchase_price) : null,
      lead_time_days: formData.lead_time_days ? Number(formData.lead_time_days) : null,
      is_preferred: formData.is_preferred,
    }

    if (editingRecord) {
      payload.link_id = editingRecord.id
    } else {
      payload.supplier = formData.supplier
    }

    onSubmit(payload)
  }

  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title>{editingRecord ? 'Edit Linked Supplier' : 'Add Linked Supplier'}</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={12}>
              {editingRecord ? (
                <Form.Group>
                  <Form.Label>Supplier</Form.Label>
                  <Form.Control type="text" value={editingRecord.supplier_name || ''} disabled className="bg-light fw-semibold" />
                </Form.Group>
              ) : (
                <UniversalSearchableDropdown
                  label="Supplier"
                  required
                  options={supplierOptions}
                  value={formData.supplier}
                  onChange={(e) => handleChange('supplier', e.target.value)}
                  placeholder="Select a supplier..."
                  showIcon={false}
                />
              )}
            </Col>

            <Col md={12}>
              <Form.Group>
                <Form.Label>Supplier SKU</Form.Label>
                <Form.Control
                  type="text"
                  value={formData.supplier_sku}
                  onChange={(e) => handleChange('supplier_sku', e.target.value)}
                  placeholder="e.g. SUP-SKU-001"
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Last Purchase Price</Form.Label>
                <Form.Control
                  type="number"
                  step="0.0001"
                  value={formData.last_purchase_price}
                  onChange={(e) => handleChange('last_purchase_price', e.target.value)}
                  placeholder="e.g. 150.00"
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Lead Time (Days)</Form.Label>
                <Form.Control
                  type="number"
                  step="1"
                  value={formData.lead_time_days}
                  onChange={(e) => handleChange('lead_time_days', e.target.value)}
                  placeholder="e.g. 7"
                />
              </Form.Group>
            </Col>

            <Col md={12} className="pt-2">
              <Form.Group>
                <Form.Check
                  type="switch"
                  id="supplier-preferred-switch"
                  label="Is Preferred Supplier"
                  checked={formData.is_preferred}
                  onChange={(e) => handleChange('is_preferred', e.target.checked)}
                />
              </Form.Group>
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <AppButton variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton variant="primary" type="submit" disabled={submitting || (!editingRecord && !formData.supplier)}>
            {submitting ? <Spinner animation="border" size="sm" className="me-1" /> : null}
            {editingRecord ? 'Save Changes' : 'Link Supplier'}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default SupplierLinkModal
