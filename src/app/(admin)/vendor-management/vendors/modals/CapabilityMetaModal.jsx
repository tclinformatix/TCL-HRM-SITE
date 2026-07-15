'use client'

import { useState, useEffect } from 'react'
import { Modal, Form, Row, Col } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import { showToast } from '@/utils/toast'
import { capabilityTypeLabel } from '../utils/helper'
import { vendorApi } from '../utils/vendorApi'

/**
 * Edits the sourcing metadata of ONE capability link (price / lead time /
 * preferred / notes / ItemSupplier sync). The target itself is fixed here —
 * targets are tagged from the vendor form.
 */
const CapabilityMetaModal = ({ show, onHide, vendorId, companyId, capability, onSaved }) => {
  const [form, setForm] = useState({
    lead_time_days: '', price: '', is_preferred: false, notes: '', sync_to_item_supplier: false,
  })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!capability) return
    setForm({
      lead_time_days: capability.lead_time_days ?? '',
      price: capability.price ?? '',
      is_preferred: !!capability.is_preferred,
      notes: capability.notes ?? '',
      sync_to_item_supplier: false,
    })
  }, [capability, show])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const isItemLike = capability?.capability_type === 'ITEM' || capability?.capability_type === 'SERVICE'

  const onSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await vendorApi.vendors.updateCapability(vendorId, companyId, {
        capability_id: capability.id,
        // capability_type is required by the write serializer's target check
        capability_type: capability.capability_type,
        lead_time_days: form.lead_time_days === '' ? null : form.lead_time_days,
        price: form.price === '' ? null : form.price,
        is_preferred: form.is_preferred,
        notes: form.notes,
        sync_to_item_supplier: form.sync_to_item_supplier,
      })
      showToast('Capability updated', 'success')
      onSaved?.()
    } catch (err) {
      showToast(err.message || 'Update failed', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered>
      <Form onSubmit={onSubmit}>
        <Modal.Header closeButton>
          <Modal.Title className="fs-16">
            {capabilityTypeLabel(capability?.capability_type)} —{' '}
            {capability?.target_label || capability?.custom_label}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>Lead time (days)</Form.Label>
              <Form.Control
                type="number" min={0}
                value={form.lead_time_days}
                onChange={(e) => set('lead_time_days', e.target.value)}
              />
            </Col>
            <Col md={6}>
              <Form.Label>Price</Form.Label>
              <Form.Control
                type="number" step="0.001"
                value={form.price}
                onChange={(e) => set('price', e.target.value)}
              />
            </Col>
            <Col md={12}>
              <Form.Label>Notes</Form.Label>
              <Form.Control
                as="textarea" rows={2}
                value={form.notes}
                onChange={(e) => set('notes', e.target.value)}
              />
            </Col>
            <Col md={12}>
              <Form.Check
                type="switch"
                label="Preferred supplier for this target"
                checked={form.is_preferred}
                onChange={(e) => set('is_preferred', e.target.checked)}
              />
            </Col>
            {isItemLike && (
              <Col md={12}>
                <Form.Check
                  type="switch"
                  label="Also sync to the item's supplier link (Item ↔ Supplier)"
                  checked={form.sync_to_item_supplier}
                  onChange={(e) => set('sync_to_item_supplier', e.target.checked)}
                />
              </Col>
            )}
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <AppButton variant="light" onClick={onHide} disabled={submitting}>Cancel</AppButton>
          <AppButton variant="primary" type="submit" loading={submitting}>Save</AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CapabilityMetaModal
