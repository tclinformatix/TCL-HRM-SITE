import { useEffect, useState } from 'react'
import { Button, Col, Form, Modal, Row, Spinner } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { meetingApi } from '../../utils/stakeholderApi'

const MEETING_TYPE = ['kickoff', 'status', 'review', 'steering', 'retrospective', 'adhoc'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))
const MEETING_STATUS = ['scheduled', 'held', 'cancelled'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))

const MeetingModal = ({ show, onHide, projectCode, companyId, record, onSuccess }) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!show) return
    setForm({
      title: record?.title || '',
      meeting_type: record?.meeting_type || 'status',
      scheduled_at: record?.scheduled_at ? record.scheduled_at.slice(0, 16) : '',
      duration_min: record?.duration_min ?? 60,
      status: record?.status || 'scheduled',
      agenda: record?.agenda || '',
      minutes: record?.minutes || ''
    })
  }, [show, record])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.title?.trim()) return showToast('Title is required.', 'danger')
    setSubmitting(true)
    try {
      const body = {
        title: form.title.trim(),
        meeting_type: form.meeting_type,
        scheduled_at: form.scheduled_at || null,
        duration_min: form.duration_min === '' ? null : Number(form.duration_min),
        status: form.status,
        agenda: form.agenda,
        minutes: form.minutes
      }
      if (isEdit) {
        await meetingApi.update(record.id, body)
      } else {
        await meetingApi.create({ company: companyId, level: 'project', project: projectCode, ...body })
      }
      showToast(`Meeting ${isEdit ? 'updated' : 'created'}.`, 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save meeting.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="lg">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          {isEdit ? 'Edit Meeting' : 'New Meeting'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={8}>
              <Form.Label>Title <span className="text-danger">*</span></Form.Label>
              <Form.Control value={form.title} onChange={(e) => set('title', e.target.value)} autoFocus />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown options={MEETING_TYPE} value={form.meeting_type} label="Type" onChange={(e) => set('meeting_type', e.target.value)} showIcon={false} hidePlaceholderOption />
            </Col>
            <Col md={5}>
              <Form.Label>Scheduled at</Form.Label>
              <Form.Control type="datetime-local" value={form.scheduled_at} onChange={(e) => set('scheduled_at', e.target.value)} />
            </Col>
            <Col md={3}>
              <Form.Label>Duration (min)</Form.Label>
              <Form.Control type="number" value={form.duration_min} onChange={(e) => set('duration_min', e.target.value)} />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown options={MEETING_STATUS} value={form.status} label="Status" onChange={(e) => set('status', e.target.value)} showIcon={false} hidePlaceholderOption />
            </Col>
            <Col md={12}>
              <Form.Label>Agenda</Form.Label>
              <Form.Control as="textarea" rows={2} value={form.agenda} onChange={(e) => set('agenda', e.target.value)} />
            </Col>
            <Col md={12}>
              <Form.Label>Minutes</Form.Label>
              <Form.Control as="textarea" rows={2} value={form.minutes} onChange={(e) => set('minutes', e.target.value)} />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : isEdit ? 'Save' : 'Create'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default MeetingModal
