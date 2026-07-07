import { useEffect, useState } from 'react'
import { Col, Form, Modal, Row, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { meetingApi } from '../../utils/stakeholderApi'

const MeetingModal = ({
  show,
  onHide,
  projectCode,
  record,
  onSuccess,
  meetingTypeOptions = [],
  meetingStatusOptions = [],
  levelOptions = [],
  portfolioOptions = [],
  programOptions = [],
  employeeOptions = []
}) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!show) return
    setForm({
      level: record?.level || 'project',
      portfolio: record?.portfolio || '',
      program: record?.program || '',
      title: record?.title || '',
      meeting_type: record?.meeting_type || 'status',
      scheduled_at: record?.scheduled_at ? record.scheduled_at.slice(0, 16) : '',
      duration_min: record?.duration_min ?? 60,
      location: record?.location || '',
      link: record?.link || '',
      organizer: record?.organizer || '',
      agenda: record?.agenda || '',
      minutes: record?.minutes || '',
      status: record?.status || 'scheduled'
    })
  }, [show, record])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.title?.trim()) return showToast('Title is required.', 'danger')
    if (form.level === 'portfolio' && !form.portfolio) {
      return showToast('Portfolio is required when level is Portfolio.', 'danger')
    }
    if (form.level === 'program' && !form.program) {
      return showToast('Program is required when level is Program.', 'danger')
    }

    setSubmitting(true)
    try {
      const body = {
        level: form.level || 'project',
        portfolio: (form.level === 'portfolio' ? form.portfolio : null) || null,
        program: (form.level === 'program' ? form.program : null) || null,
        project: projectCode,
        title: form.title.trim(),
        meeting_type: form.meeting_type,
        scheduled_at: form.scheduled_at || null,
        duration_min: form.duration_min === '' ? null : Number(form.duration_min),
        location: form.location || '',
        link: form.link || '',
        organizer: form.organizer || null,
        agenda: form.agenda || '',
        minutes: form.minutes || '',
        status: form.status
      }

      if (isEdit) {
        await meetingApi.update(record.id, body)
      } else {
        await meetingApi.create(body)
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
              <UniversalSearchableDropdown
                options={levelOptions}
                value={form.level}
                label="Level"
                onChange={(e) => set('level', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>

            {form.level === 'portfolio' && (
              <Col md={6}>
                <UniversalSearchableDropdown
                  options={portfolioOptions}
                  value={form.portfolio}
                  label="Portfolio *"
                  placeholder="Select Portfolio"
                  onChange={(e) => set('portfolio', e.target.value)}
                  showIcon={false}
                />
              </Col>
            )}

            {form.level === 'program' && (
              <Col md={6}>
                <UniversalSearchableDropdown
                  options={programOptions}
                  value={form.program}
                  label="Program *"
                  placeholder="Select Program"
                  onChange={(e) => set('program', e.target.value)}
                  showIcon={false}
                />
              </Col>
            )}

            <Col md={(form.level === 'portfolio' || form.level === 'program') ? 6 : 12}>
              <UniversalSearchableDropdown
                options={employeeOptions}
                value={form.organizer}
                label="Organizer"
                placeholder="Select Organizer"
                onChange={(e) => set('organizer', e.target.value)}
                showIcon={false}
              />
            </Col>

            <Col md={4}>
              <UniversalSearchableDropdown
                options={meetingTypeOptions}
                value={form.meeting_type}
                label="Type"
                onChange={(e) => set('meeting_type', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown
                options={meetingStatusOptions}
                value={form.status}
                label="Status"
                onChange={(e) => set('status', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={4}>
              <Form.Label>Duration (min)</Form.Label>
              <Form.Control type="number" value={form.duration_min} onChange={(e) => set('duration_min', e.target.value)} />
            </Col>

            <Col md={6}>
              <Form.Label>Scheduled at</Form.Label>
              <Form.Control type="datetime-local" value={form.scheduled_at} onChange={(e) => set('scheduled_at', e.target.value)} />
            </Col>
            <Col md={6}>
              <Form.Label>Location</Form.Label>
              <Form.Control value={form.location} onChange={(e) => set('location', e.target.value)} />
            </Col>

            <Col md={12}>
              <Form.Label>Link</Form.Label>
              <Form.Control value={form.link} onChange={(e) => set('link', e.target.value)} placeholder="https://" />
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
          <AppButton variant="light" onClick={onHide} disabled={submitting}>Cancel</AppButton>
          <AppButton variant="primary" type="submit" loading={submitting}>
            {isEdit ? 'Save' : 'Create'}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default MeetingModal
