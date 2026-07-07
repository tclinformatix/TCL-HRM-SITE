import { useEffect, useState } from 'react'
import { Col, Form, Modal, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { escalationApi } from '../../utils/stakeholderApi'

const EscalationModal = ({
  show,
  onHide,
  projectCode,
  record,
  onSuccess,
  levelOptions = [],
  severityOptions = [],
  employeeOptions = [],
  meetingOptions = [],
  portfolioOptions = [],
  programOptions = []
}) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [decisionLogs, setDecisionLogs] = useState([])

  useEffect(() => {
    if (!show) return

    setForm({
      level: record?.level || 'project',
      portfolio: record?.portfolio || '',
      program: record?.program || '',
      raised_by: record?.raised_by || '',
      escalated_to: record?.escalated_to || '',
      reason: record?.reason || '',
      severity: record?.severity || 'medium',
      linked_decision: record?.linked_decision || '',
      linked_meeting: record?.linked_meeting || ''
    })
  }, [show, record])

  // Fetch decision logs dynamically when linked_meeting changes
  useEffect(() => {
    if (!show || !projectCode) return

    if (!form.linked_meeting) {
      setDecisionLogs([])
      return
    }

    let active = true

    const fetchDecisions = async () => {
      try {
        const res = await escalationApi.utils(projectCode, form.linked_meeting)
        if (active) {
          setDecisionLogs(res?.decision_logs || [])
        }
      } catch (err) {
        console.error('Failed to load decision logs for meeting:', err)
      }
    }

    fetchDecisions()

    return () => {
      active = false
    }
  }, [show, projectCode, form.linked_meeting])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.reason?.trim()) return showToast('Reason is required.', 'danger')
    if (!form.escalated_to) return showToast('Escalated To is required.', 'danger')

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
        raised_by: form.raised_by || null,
        escalated_to: form.escalated_to,
        reason: form.reason.trim(),
        severity: form.severity || 'medium',
        linked_decision: form.linked_decision || null,
        linked_meeting: form.linked_meeting || null
      }

      let res
      if (isEdit) {
        res = await escalationApi.update(record.id, body)
      } else {
        res = await escalationApi.create(body)
      }

      showToast(`Escalation ${isEdit ? 'updated' : 'raised'}.`, 'success')
      onSuccess(res)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save escalation.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const decisionOptions = decisionLogs.map((d) => ({
    value: String(d.id),
    label: d.title
  }))

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="lg">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          {isEdit ? 'Edit Escalation' : 'Raise Escalation'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body style={{ maxHeight: '75vh', overflowY: 'auto' }}>
          <Row className="g-3">
            <Col md={12}>
              <Form.Label>Reason <span className="text-danger">*</span></Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                value={form.reason || ''}
                onChange={(e) => set('reason', e.target.value)}
                placeholder="Describe the escalation reason..."
                autoFocus
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                options={levelOptions}
                value={form.level}
                label="Level"
                onChange={(e) => {
                  set('level', e.target.value)
                  if (e.target.value !== 'portfolio') set('portfolio', '')
                  if (e.target.value !== 'program') set('program', '')
                }}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                options={severityOptions}
                value={form.severity}
                label="Severity"
                onChange={(e) => set('severity', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>

            {form.level === 'portfolio' && (
              <Col md={12}>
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
              <Col md={12}>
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

            <Col md={6}>
              <UniversalSearchableDropdown
                options={employeeOptions}
                value={form.raised_by}
                label="Raised By"
                placeholder="Select Employee"
                onChange={(e) => set('raised_by', e.target.value)}
                showIcon={false}
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                options={employeeOptions}
                value={form.escalated_to}
                label="Escalated To *"
                placeholder="Select Employee"
                onChange={(e) => set('escalated_to', e.target.value)}
                showIcon={false}
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                options={meetingOptions}
                value={form.linked_meeting}
                label="Linked Meeting"
                placeholder="Select Meeting"
                onChange={(e) => {
                  set('linked_meeting', e.target.value)
                  set('linked_decision', '') // reset decision when meeting changes
                }}
                showIcon={false}
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                options={decisionOptions}
                value={form.linked_decision}
                label="Linked Decision"
                placeholder={form.linked_meeting ? "Select Decision" : "Select a meeting first"}
                onChange={(e) => set('linked_decision', e.target.value)}
                showIcon={false}
                disabled={!form.linked_meeting}
              />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <AppButton variant="primary" type="submit" loading={submitting}>
            {isEdit ? 'Save' : 'Raise'}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default EscalationModal
