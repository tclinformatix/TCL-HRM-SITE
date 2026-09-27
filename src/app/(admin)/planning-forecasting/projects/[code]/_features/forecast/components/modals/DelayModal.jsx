'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import React, { useState, useEffect } from 'react'
import { Modal, Row, Col, Form } from 'react-bootstrap'
import ModalFooter from '@/components/ui/ModalFooter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { delayEventApi } from '../../utils/forecastApi'

export default function DelayModal({ show, onHide, editingRow, scheduleId, onSuccess, delayTypeOptions, taskOptions }) {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      if (editingRow) {
        setForm({
          delay_type: editingRow.delay_type || 'weather',
          task: editingRow.task || '',
          start_date: editingRow.start_date || '',
          expected_days: editingRow.expected_days ?? '',
          actual_days: editingRow.actual_days ?? '',
          description: editingRow.description || '',
        })
      } else {
        setForm({
          delay_type: delayTypeOptions?.[0]?.value || 'weather',
          task: '',
          start_date: '',
          expected_days: '',
          actual_days: '',
          description: '',
        })
      }
    }
  }, [show, editingRow, delayTypeOptions])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    // DelayEvent.start_date is NOT NULL: the label already carried an asterisk,
    // but nothing enforced it and an empty box was sent as an explicit null.
    if (!form.start_date) return showToast('Start date is required.', 'danger')
    setSubmitting(true)
    try {
      const payload = {
        schedule: scheduleId,
        task: form.task || null,
        delay_type: form.delay_type,
        start_date: form.start_date,
        expected_days: form.expected_days === '' ? null : Number(form.expected_days),
        actual_days: form.actual_days === '' ? null : Number(form.actual_days),
        description: form.description,
      }

      if (editingRow) {
        await delayEventApi.update(editingRow.id, payload)
        showToast('Delay updated.', 'success')
      } else {
        await delayEventApi.create(payload)
        showToast('Delay logged.', 'success')
      }
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || `Failed to ${editingRow ? 'update' : 'log'} delay.`, 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          {editingRow ? 'Edit Delay Event' : 'Log Delay Event'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>Delay Type</Form.Label>
              <UniversalSearchableDropdown
                options={delayTypeOptions}
                value={form.delay_type || ''}
                onChange={(e) => set('delay_type', e.target.value)}
                placeholder="Select delay type"
                showIcon={false}
                compact={true}
                hidePlaceholderOption
              />
            </Col>
            <Col md={6}>
              <Form.Label>Task</Form.Label>
              <UniversalSearchableDropdown
                options={taskOptions}
                value={form.task || ''}
                onChange={(e) => set('task', e.target.value)}
                placeholder="Select task"
                showIcon={false}
                compact={true}
              />
            </Col>
            <Col md={6}>
              <Form.Label>Start Date <span className="text-danger">*</span></Form.Label>
              <UniversalDatePicker type="date" value={form.start_date ?? ''} onChange={(e) => set('start_date', e.target.value)} required />
            </Col>
            <Col md={6}>
              <Form.Label>Expected Days</Form.Label>
              <Form.Control type="number" value={form.expected_days ?? ''} onChange={(e) => set('expected_days', e.target.value)} />
            </Col>
            <Col md={6}>
              <Form.Label>Actual Days</Form.Label>
              <Form.Control type="number" value={form.actual_days || ''} onChange={(e) => set('actual_days', e.target.value)} placeholder="e.g. 5" />
            </Col>
            <Col md={12}>
              <Form.Label>Description</Form.Label>
              <Form.Control as="textarea" rows={2} value={form.description ?? ''} onChange={(e) => set('description', e.target.value)} />
            </Col>
          </Row>
        </Modal.Body>
        <ModalFooter
          onCancel={onHide}
          submitLabel="Save"
          submitting={submitting}
          submitIcon="solar:diskette-broken"
          cancelIcon="solar:close-circle-broken"
          cancelVariant="soft-secondary"
        />
      </Form>
    </Modal>
  )
}
