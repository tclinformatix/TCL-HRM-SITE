import { useEffect, useState } from 'react'
import { Button, Col, Form, Modal, Row, Spinner } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { stakeholderApi } from '../../utils/stakeholderApi'

const StakeholderModal = ({
  show,
  onHide,
  projectCode,
  companyId,
  record,
  onSuccess,
  kindOptions = [],
  roleOptions = [],
  influenceOptions = [],
  interestOptions = [],
  engagementOptions = [],
  sentimentOptions = [],
  employeeOptions = []
}) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!show) return
    setForm({
      stakeholder_kind: record?.stakeholder_kind || 'internal',
      employee: record?.employee || '',
      external_name: record?.external_name || '',
      external_org: record?.external_org || '',
      external_email: record?.external_email || '',
      external_phone: record?.external_phone || '',
      role: record?.role || 'other',
      influence: record?.influence || 'low',
      interest: record?.interest || 'low',
      engagement_current: record?.engagement_current || 'neutral',
      engagement_desired: record?.engagement_desired || 'supportive',
      sentiment: record?.sentiment || 'neutral',
      notes: record?.notes || ''
    })
  }, [show, record])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()

    const isInternal = form.stakeholder_kind === 'internal'
    if (isInternal && !form.employee) {
      return showToast('Employee is required for internal stakeholders.', 'danger')
    }
    if (!isInternal && !form.external_name?.trim()) {
      return showToast('Name is required for external stakeholders.', 'danger')
    }

    setSubmitting(true)
    try {
      const body = {
        level: 'project',
        project: projectCode,
        stakeholder_kind: form.stakeholder_kind,
        role: form.role,
        influence: form.influence,
        interest: form.interest,
        engagement_current: form.engagement_current,
        engagement_desired: form.engagement_desired,
        sentiment: form.sentiment,
        notes: form.notes
      }

      if (isInternal) {
        body.employee = form.employee
        body.external_name = null
        body.external_org = null
        body.external_email = null
        body.external_phone = null
      } else {
        body.employee = null
        body.external_name = form.external_name.trim()
        body.external_org = form.external_org
        body.external_email = form.external_email
        body.external_phone = form.external_phone
      }

      if (isEdit) {
        await stakeholderApi.update(record.id, body)
      } else {
        await stakeholderApi.create({ company: companyId, ...body })
      }
      showToast(`Stakeholder ${isEdit ? 'updated' : 'created'}.`, 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const isInternal = form.stakeholder_kind === 'internal'

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="lg">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          {isEdit ? 'Edit Stakeholder' : 'New Stakeholder'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={4}>
              <UniversalSearchableDropdown
                options={kindOptions}
                value={form.stakeholder_kind}
                label="Kind"
                onChange={(e) => set('stakeholder_kind', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>

            {isInternal ? (
              <Col md={8}>
                <UniversalSearchableDropdown
                  options={employeeOptions}
                  value={form.employee}
                  label="Employee *"
                  placeholder="Select Employee"
                  onChange={(e) => set('employee', e.target.value)}
                  showIcon={false}
                />
              </Col>
            ) : (
              <>
                <Col md={8}>
                  <Form.Label>Name <span className="text-danger">*</span></Form.Label>
                  <Form.Control
                    value={form.external_name}
                    onChange={(e) => set('external_name', e.target.value)}
                    autoFocus
                  />
                </Col>
                <Col md={6}>
                  <Form.Label>Organisation</Form.Label>
                  <Form.Control
                    value={form.external_org}
                    onChange={(e) => set('external_org', e.target.value)}
                  />
                </Col>
                <Col md={6}>
                  <Form.Label>Email</Form.Label>
                  <Form.Control
                    type="email"
                    value={form.external_email}
                    onChange={(e) => set('external_email', e.target.value)}
                  />
                </Col>
                <Col md={6}>
                  <Form.Label>Phone</Form.Label>
                  <Form.Control
                    value={form.external_phone}
                    onChange={(e) => set('external_phone', e.target.value)}
                  />
                </Col>
              </>
            )}

            <Col md={isInternal ? 6 : 6}>
              <UniversalSearchableDropdown
                options={roleOptions}
                value={form.role}
                label="Role"
                onChange={(e) => set('role', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={influenceOptions}
                value={form.influence}
                label="Influence"
                onChange={(e) => set('influence', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={interestOptions}
                value={form.interest}
                label="Interest"
                onChange={(e) => set('interest', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={engagementOptions}
                value={form.engagement_current}
                label="Engagement (now)"
                onChange={(e) => set('engagement_current', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={engagementOptions}
                value={form.engagement_desired}
                label="Engagement (target)"
                onChange={(e) => set('engagement_desired', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={sentimentOptions}
                value={form.sentiment}
                label="Sentiment"
                onChange={(e) => set('sentiment', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={12}>
              <Form.Label>Notes</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={form.notes}
                onChange={(e) => set('notes', e.target.value)}
              />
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

export default StakeholderModal
