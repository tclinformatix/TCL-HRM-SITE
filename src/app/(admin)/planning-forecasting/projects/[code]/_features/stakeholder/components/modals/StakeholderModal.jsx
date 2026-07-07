import { useEffect, useState } from 'react'
import { Button, Col, Form, Modal, Row, Spinner } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { stakeholderApi } from '../../utils/stakeholderApi'

const KIND = [{ value: 'internal', label: 'Internal' }, { value: 'external', label: 'External' }]
const ROLE = ['sponsor', 'client', 'end_user', 'regulator', 'supplier', 'team', 'pmo', 'executive', 'other'].map((v) => ({ value: v, label: v.replace(/_/g, ' ') }))
const LMH = [{ value: 'low', label: 'Low' }, { value: 'medium', label: 'Medium' }, { value: 'high', label: 'High' }]
const ENGAGEMENT = ['unaware', 'resistant', 'neutral', 'supportive', 'leading'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))
const SENTIMENT = ['positive', 'neutral', 'negative'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))

const StakeholderModal = ({ show, onHide, projectCode, companyId, record, onSuccess }) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!show) return
    setForm({
      stakeholder_kind: record?.stakeholder_kind || 'external',
      external_name: record?.external_name || '',
      external_org: record?.external_org || '',
      role: record?.role || 'other',
      influence: record?.influence || 'medium',
      interest: record?.interest || 'medium',
      engagement_current: record?.engagement_current || 'neutral',
      engagement_desired: record?.engagement_desired || 'supportive',
      sentiment: record?.sentiment || 'neutral'
    })
  }, [show, record])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.external_name?.trim()) return showToast('Name is required.', 'danger')
    setSubmitting(true)
    try {
      const body = {
        stakeholder_kind: form.stakeholder_kind,
        external_name: form.external_name.trim(),
        external_org: form.external_org,
        role: form.role,
        influence: form.influence,
        interest: form.interest,
        engagement_current: form.engagement_current,
        engagement_desired: form.engagement_desired,
        sentiment: form.sentiment
      }
      if (isEdit) {
        await stakeholderApi.update(record.id, body)
      } else {
        await stakeholderApi.create({ company: companyId, level: 'project', project: projectCode, ...body })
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
            <Col md={8}>
              <Form.Label>Name <span className="text-danger">*</span></Form.Label>
              <Form.Control value={form.external_name} onChange={(e) => set('external_name', e.target.value)} autoFocus />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown options={KIND} value={form.stakeholder_kind} label="Kind" onChange={(e) => set('stakeholder_kind', e.target.value)} showIcon={false} hidePlaceholderOption />
            </Col>
            <Col md={6}>
              <Form.Label>Organisation</Form.Label>
              <Form.Control value={form.external_org} onChange={(e) => set('external_org', e.target.value)} />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown options={ROLE} value={form.role} label="Role" onChange={(e) => set('role', e.target.value)} showIcon={false} hidePlaceholderOption />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown options={LMH} value={form.influence} label="Influence" onChange={(e) => set('influence', e.target.value)} showIcon={false} hidePlaceholderOption />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown options={LMH} value={form.interest} label="Interest" onChange={(e) => set('interest', e.target.value)} showIcon={false} hidePlaceholderOption />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown options={ENGAGEMENT} value={form.engagement_current} label="Engagement (now)" onChange={(e) => set('engagement_current', e.target.value)} showIcon={false} hidePlaceholderOption />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown options={ENGAGEMENT} value={form.engagement_desired} label="Engagement (target)" onChange={(e) => set('engagement_desired', e.target.value)} showIcon={false} hidePlaceholderOption />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown options={SENTIMENT} value={form.sentiment} label="Sentiment" onChange={(e) => set('sentiment', e.target.value)} showIcon={false} hidePlaceholderOption />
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
