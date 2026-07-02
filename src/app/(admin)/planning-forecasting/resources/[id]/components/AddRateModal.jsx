'use client'

import { useState, useEffect } from 'react'
import { Modal, Form, Row, Col } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { ceilTo3Decimals } from '@/utils/numberFormatter'
import { resourceApi } from '../../utils/resourceApi'

const capitalize = (str) => {
  if (!str) return ''
  return str.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

const RATE_TYPES = ['standard', 'overtime', 'weekend', 'holiday', 'shift_night'].map((v) => ({
  value: v,
  label: capitalize(v)
}))

const COST_BASIS = ['hourly', 'daily', 'per_unit', 'fixed'].map((v) => ({
  value: v,
  label: capitalize(v)
}))

export default function AddRateModal({ show, onHide, resourceId, onSuccess }) {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setForm({
        rate_type: 'standard',
        currency: 'BDT',
        hourly_rate: '',
        daily_rate: '',
        cost_basis: 'hourly',
        effective_from: '',
        effective_to: ''
      })
    }
  }, [show])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await resourceApi.addRate(resourceId, {
        rate_type: form.rate_type,
        currency: form.currency || 'BDT',
        hourly_rate: form.hourly_rate === '' ? null : ceilTo3Decimals(form.hourly_rate),
        daily_rate: form.daily_rate === '' ? null : ceilTo3Decimals(form.daily_rate),
        cost_basis: form.cost_basis,
        effective_from: form.effective_from || null,
        effective_to: form.effective_to || null
      })
      showToast('Rate added.', 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to add rate.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Add Rate</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}>
              <UniversalSearchableDropdown
                options={RATE_TYPES}
                value={form.rate_type}
                label="Rate Type"
                onChange={(e) => set('rate_type', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={COST_BASIS}
                value={form.cost_basis}
                label="Cost Basis"
                onChange={(e) => set('cost_basis', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={4}>
              <Form.Label>Hourly Rate</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.hourly_rate}
                onChange={(e) => set('hourly_rate', e.target.value)}
              />
            </Col>
            <Col md={4}>
              <Form.Label>Daily Rate</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.daily_rate}
                onChange={(e) => set('daily_rate', e.target.value)}
              />
            </Col>
            <Col md={4}>
              <Form.Label>Currency</Form.Label>
              <Form.Control value={form.currency} onChange={(e) => set('currency', e.target.value)} />
            </Col>
            <Col md={6}>
              <Form.Label>Effective From</Form.Label>
              <Form.Control
                type="date"
                value={form.effective_from}
                onChange={(e) => set('effective_from', e.target.value)}
              />
            </Col>
            <Col md={6}>
              <Form.Label>Effective To</Form.Label>
              <Form.Control
                type="date"
                value={form.effective_to}
                onChange={(e) => set('effective_to', e.target.value)}
              />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <AppButton variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton variant="primary" type="submit" loading={submitting}>
            Add
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
