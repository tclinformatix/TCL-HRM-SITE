
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import { useEffect, useState } from 'react'
import { Col, Form, Modal, Row } from 'react-bootstrap'
import ModalFooter from '@/components/ui/ModalFooter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { decisionApi } from '../../utils/stakeholderApi'

const DecisionModal = ({
  show,
  onHide,
  projectCode,
  record,
  onSuccess,
  levelOptions = [],
  portfolioOptions = [],
  programOptions = [],
  employeeOptions = [],
  meetingsOptions = [],
  decisionTypeOptions = [],
  decisionStatusOptions = []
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
      decision_type: record?.decision_type || 'other',
      description: record?.description || '',
      rationale: record?.rationale || '',
      decided_by: record?.decided_by || '',
      decision_date: record?.decision_date || '',
      status: record?.status || 'proposed',
      linked_meeting: record?.linked_meeting || '',
      impact: record?.impact || ''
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
        description: form.description || '',
        rationale: form.rationale || '',
        decision_type: form.decision_type || 'other',
        decided_by: form.decided_by || null,
        decision_date: form.decision_date || null,
        status: form.status || 'proposed',
        linked_meeting: form.linked_meeting || null,
        impact: form.impact || ''
      }

      let res
      if (isEdit) {
        res = await decisionApi.update(record.id, body)
      } else {
        res = await decisionApi.create(body)
      }
      showToast(`Decision ${isEdit ? 'updated' : 'created'}.`, 'success')
      onSuccess(res)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save decision.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="lg">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          {isEdit ? 'Edit Decision' : 'New Decision'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
          <Row className="g-3">
            <Col md={8}>
              <Form.Label>Title <span className="text-danger">*</span></Form.Label>
              <Form.Control value={form.title ?? ''} onChange={(e) => set('title', e.target.value)} autoFocus />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown
                options={levelOptions}
                value={form.level ?? ''}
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

            {form.level === 'portfolio' && (
              <Col md={6}>
                <UniversalSearchableDropdown
                  options={portfolioOptions}
                  value={form.portfolio ?? ''}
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
                  value={form.program ?? ''}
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
                value={form.decided_by ?? ''}
                label="Decided By"
                placeholder="Select Employee"
                onChange={(e) => set('decided_by', e.target.value)}
                showIcon={false}
              />
            </Col>

            <Col md={4}>
              <UniversalSearchableDropdown
                options={decisionTypeOptions}
                value={form.decision_type ?? ''}
                label="Type"
                onChange={(e) => set('decision_type', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown
                options={decisionStatusOptions}
                value={form.status ?? ''}
                label="Status"
                onChange={(e) => set('status', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown
                options={meetingsOptions}
                value={form.linked_meeting ?? ''}
                label="Linked Meeting"
                placeholder="Select Meeting"
                onChange={(e) => set('linked_meeting', e.target.value)}
                showIcon={false}
              />
            </Col>

            <Col md={6}>
              <Form.Label>Decision Date</Form.Label>
              <UniversalDatePicker type="date" value={form.decision_date ?? ''} onChange={(e) => set('decision_date', e.target.value)} />
            </Col>
            <Col md={6}>
              <Form.Label>Impact</Form.Label>
              <Form.Control value={form.impact ?? ''} onChange={(e) => set('impact', e.target.value)} placeholder="e.g. Saves 3 weeks schedule" />
            </Col>

            <Col md={12}>
              <Form.Label>Description</Form.Label>
              <Form.Control as="textarea" rows={2} value={form.description ?? ''} onChange={(e) => set('description', e.target.value)} />
            </Col>
            <Col md={12}>
              <Form.Label>Rationale</Form.Label>
              <Form.Control as="textarea" rows={2} value={form.rationale ?? ''} onChange={(e) => set('rationale', e.target.value)} />
            </Col>

          </Row>
        </Modal.Body>
        <ModalFooter
          onCancel={onHide}
          submitLabel={isEdit ? 'Save' : 'Create'}
          submitting={submitting}
        />
      </Form>
    </Modal>
  )
}

export default DecisionModal
