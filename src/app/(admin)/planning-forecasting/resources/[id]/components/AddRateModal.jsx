'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useState, useEffect } from 'react'
import { Modal, Form, Row, Col } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { ceilTo3Decimals } from '@/utils/numberFormatter'
import { resourceApi } from '../../utils/resourceApi'

import useOpt from '@/hooks/useOpt'

export default function AddRateModal({ show, onHide, resourceId, resourceRate, costBasisChoice, editingRecord = null, onSuccess }) {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const rateTypes = useOpt(resourceRate)
  const costBasisOptions = useOpt(costBasisChoice)

  useEffect(() => {
    if (show) {
      if (editingRecord) {
        setForm({
          rate_type: editingRecord.rate_type || 'standard',
          currency: editingRecord.currency || 'BDT',
          hourly_rate: editingRecord.hourly_rate != null ? editingRecord.hourly_rate : '',
          daily_rate: editingRecord.daily_rate != null ? editingRecord.daily_rate : '',
          cost_basis: editingRecord.cost_basis || 'hourly',
          effective_from: editingRecord.effective_from ? editingRecord.effective_from.split('T')[0] : '',
          effective_to: editingRecord.effective_to ? editingRecord.effective_to.split('T')[0] : ''
        })
      } else {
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
    }
  }, [show, editingRecord])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.rate_type) return showToast('Rate Type is required.', 'danger')
    if (!form.cost_basis) return showToast('Cost Basis is required.', 'danger')
    if (form.hourly_rate === undefined || form.hourly_rate === null || form.hourly_rate === '') {
      return showToast('Hourly Rate is required.', 'danger')
    }
    if (!form.effective_from) return showToast('Effective From date is required.', 'danger')

    setSubmitting(true)
    try {
      const payload = {
        rate_type: form.rate_type,
        currency: form.currency || 'BDT',
        hourly_rate: form.hourly_rate === '' ? null : ceilTo3Decimals(form.hourly_rate),
        daily_rate: form.daily_rate === '' ? null : ceilTo3Decimals(form.daily_rate),
        cost_basis: form.cost_basis,
        effective_from: form.effective_from,
        effective_to: form.effective_to || null,
        source: 'manual'
      }

      if (editingRecord) {
        await resourceApi.updateRate(resourceId, editingRecord.id, payload)
        showToast('Rate updated.', 'success')
      } else {
        await resourceApi.addRate(resourceId, payload)
        showToast('Rate added.', 'success')
      }
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || `Failed to ${editingRecord ? 'update' : 'add'} rate.`, 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">{editingRecord ? 'Edit Rate' : 'Add Rate'}</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}>
              <UniversalSearchableDropdown
                options={rateTypes}
                value={form.rate_type ?? ''}
                label="Rate Type"
                required
                onChange={(e) => set('rate_type', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={costBasisOptions}
                value={form.cost_basis ?? ''}
                label="Cost Basis"
                required
                onChange={(e) => set('cost_basis', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={4}>
              <Form.Label>Hourly Rate <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                required
                value={form.hourly_rate ?? ''}
                onChange={(e) => set('hourly_rate', e.target.value)}
              />
            </Col>
            <Col md={4}>
              <Form.Label>Daily Rate</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.daily_rate ?? ''}
                onChange={(e) => set('daily_rate', e.target.value)}
              />
            </Col>
            <Col md={4}>
              <Form.Label>Currency</Form.Label>
              <Form.Control value={form.currency ?? ''} onChange={(e) => set('currency', e.target.value)} />
            </Col>
            <Col md={6}>
              <Form.Label>Effective From <span className="text-danger">*</span></Form.Label>
              <UniversalDatePicker
                type="date"
                required
                value={form.effective_from ?? ''}
                onChange={(e) => set('effective_from', e.target.value)}
              />
            </Col>
            <Col md={6}>
              <Form.Label>Effective To</Form.Label>
              <UniversalDatePicker
                type="date"
                value={form.effective_to ?? ''}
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
            {editingRecord ? 'Save' : 'Add'}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
