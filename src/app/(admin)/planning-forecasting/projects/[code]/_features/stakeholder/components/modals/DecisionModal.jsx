import { useEffect, useState } from 'react'
import { Button, Col, Form, Modal, Row, Spinner } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { decisionApi } from '../../utils/stakeholderApi'

const DECISION_TYPE = ['scope', 'schedule', 'budget', 'resource', 'risk', 'technical', 'other'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))

const DecisionModal = ({ show, onHide, projectCode, companyId, record, onSuccess }) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!show) return
    setForm({
      title: record?.title || '',
      decision_type: record?.decision_type || 'other',
      description: record?.description || '',
      rationale: record?.rationale || '',
      decision_date: record?.decision_date || '',
      impact: record?.impact || ''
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
        decision_type: form.decision_type,
        description: form.description,
        rationale: form.rationale,
        decision_date: form.decision_date || null,
        impact: form.impact
      }
      if (isEdit) {
        await decisionApi.update(record.id, body)
      } else {
        await decisionApi.create({ company: companyId, level: 'project', project: projectCode, ...body })
      }
      showToast(`Decision ${isEdit ? 'updated' : 'created'}.`, 'success')
      onSuccess()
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
        <Modal.Body>
          <Row className="g-3">
            <Col md={8}>
              <Form.Label>Title <span className="text-danger">*</span></Form.Label>
              <Form.Control value={form.title} onChange={(e) => set('title', e.target.value)} autoFocus />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown options={DECISION_TYPE} value={form.decision_type} label="Type" onChange={(e) => set('decision_type', e.target.value)} showIcon={false} hidePlaceholderOption />
            </Col>
            <Col md={6}>
              <Form.Label>Decision Date</Form.Label>
              <Form.Control type="date" value={form.decision_date} onChange={(e) => set('decision_date', e.target.value)} />
            </Col>
            <Col md={12}>
              <Form.Label>Description</Form.Label>
              <Form.Control as="textarea" rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} />
            </Col>
            <Col md={12}>
              <Form.Label>Rationale</Form.Label>
              <Form.Control as="textarea" rows={2} value={form.rationale} onChange={(e) => set('rationale', e.target.value)} />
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

export default DecisionModal
