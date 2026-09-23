'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useEffect, useState } from 'react'
import { Col, Form, Modal, Row } from 'react-bootstrap'
import ModalFooter from '@/components/ui/ModalFooter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { milestoneApi } from '../utils/schedulesApi'

const MilestoneModal = ({ show, onHide, scheduleId, record, taskOptions, milestoneTypeOptions, onSuccess }) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!show) return
    setForm({
      name: record?.name || '',
      milestone_type: record?.milestone_type || 'internal',
      task: record?.task ? String(record.task) : '',
      target_date: record?.target_date || '',
      is_contractual: record?.is_contractual ?? false,
      requires_sign_off: record?.requires_sign_off ?? false,
      penalty_clause: record?.penalty_clause || '',
    })
  }, [show, record])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.name?.trim()) return showToast('Name is required.', 'danger')
    // Milestone.target_date is NOT NULL -- a milestone with no date is not a
    // milestone, and the server rejects it with a field error nobody can act on.
    if (!form.target_date) return showToast('Target date is required.', 'danger')
    setSubmitting(true)
    try {
      const body = {
        name: form.name.trim(),
        milestone_type: form.milestone_type,
        task: form.task || null,
        target_date: form.target_date,
        is_contractual: !!form.is_contractual,
        requires_sign_off: !!form.requires_sign_off,
        penalty_clause: form.penalty_clause,
      }
      if (isEdit) {
        await milestoneApi.update(record.id, body)
      } else {
        await milestoneApi.create({ schedule: scheduleId, ...body })
      }
      showToast(`Milestone ${isEdit ? 'updated' : 'added'}.`, 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save milestone.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">{isEdit ? 'Edit Milestone' : 'Add Milestone'}</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={8}>
              <Form.Label>Name <span className="text-danger">*</span></Form.Label>
              <Form.Control value={form.name || ''} onChange={(e) => set('name', e.target.value)} autoFocus />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown
                options={milestoneTypeOptions}
                value={form.milestone_type ?? ''}
                label="Type"
                onChange={(e) => set('milestone_type', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={taskOptions}
                value={form.task ?? ''}
                label="Linked Task"
                onChange={(e) => set('task', e.target.value)}
                placeholder="Optional"
                showIcon={false}
              />
            </Col>
            <Col md={6}>
              <Form.Label>Target Date <span className="text-danger">*</span></Form.Label>
              <UniversalDatePicker type="date" value={form.target_date || ''} onChange={(e) => set('target_date', e.target.value)} />
            </Col>
          </Row>
          <div className="d-flex gap-3 mt-3">
            <Form.Check
              type="switch"
              id="ms-contractual"
              label="Contractual"
              checked={form.is_contractual || false}
              onChange={(e) => set('is_contractual', e.target.checked)}
            />
            <Form.Check
              type="switch"
              id="ms-signoff"
              label="Requires sign-off"
              checked={form.requires_sign_off || false}
              onChange={(e) => set('requires_sign_off', e.target.checked)}
            />
          </div>
        </Modal.Body>
        <ModalFooter
          onCancel={onHide}
          submitLabel={isEdit ? 'Save' : 'Add'}
          submitting={submitting}
        />
      </Form>
    </Modal>
  )
}

export default MilestoneModal
