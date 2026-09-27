'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useEffect, useState } from 'react'
import { Col, Form, Modal, Row } from 'react-bootstrap'
import ModalFooter from '@/components/ui/ModalFooter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { schedulesApi } from '../utils/schedulesApi'

const ScheduleModal = ({ show, onHide, projectCode, calendarOptions, programOptions, onSuccess }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!show) return
    setForm({ title: '', calendar: '', planning_start_date: '', planning_end_date: '', program: '' })
  }, [show])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.title?.trim()) return showToast('Title is required.', 'danger')
    if (!form.calendar) return showToast('A calendar is required (drives date math).', 'danger')
    // Both dates are non-null on ProjectSchedule; the form used to send null and
    // let the serializer reject it.
    if (!form.planning_start_date) return showToast('Planning Start is required.', 'danger')
    if (!form.planning_end_date) return showToast('Planning End is required.', 'danger')
    if (form.planning_end_date < form.planning_start_date) {
      return showToast('Planning End cannot fall before Planning Start.', 'danger')
    }
    setSubmitting(true)
    try {
      const res = await schedulesApi.create({
        project: projectCode,
        title: form.title.trim(),
        calendar: form.calendar,
        planning_start_date: form.planning_start_date,
        planning_end_date: form.planning_end_date,
        program: form.program || null,
      })
      showToast('Schedule created.', 'success')
      onSuccess(res?.data || res)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to create schedule.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Create Schedule</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <div className="mb-3">
            <Form.Label>Title <span className="text-danger">*</span></Form.Label>
            <Form.Control value={form.title || ''} onChange={(e) => set('title', e.target.value)} autoFocus />
          </div>
          <div className="mb-3">
            <UniversalSearchableDropdown
              options={calendarOptions}
              value={form.calendar ?? ''}
              label="Calendar"
              onChange={(e) => set('calendar', e.target.value)}
              placeholder="Select calendar"
              required
              showIcon={false}
            />
          </div>
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>Planning Start <span className="text-danger">*</span></Form.Label>
              <UniversalDatePicker type="date" value={form.planning_start_date || ''} onChange={(e) => set('planning_start_date', e.target.value)} />
            </Col>
            <Col md={6}>
              <Form.Label>Planning End <span className="text-danger">*</span></Form.Label>
              <UniversalDatePicker type="date" value={form.planning_end_date || ''} onChange={(e) => set('planning_end_date', e.target.value)} />
            </Col>
            <Col md={12}>
              <UniversalSearchableDropdown
                options={programOptions}
                value={form.program ?? ''}
                label="Program"
                onChange={(e) => set('program', e.target.value)}
                placeholder="Optional"
                showIcon={false}
              />
            </Col>
          </Row>
        </Modal.Body>
        <ModalFooter
          onCancel={onHide}
          submitLabel="Create"
          submitting={submitting}
        />
      </Form>
    </Modal>
  )
}

export default ScheduleModal
