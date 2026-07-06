'use client'

import { useEffect, useState } from 'react'
import { Button, Col, Form, Modal, Row, Spinner } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { riskApi } from '../../utils/riskApi'

export default function RiskModal({
  show,
  onHide,
  projectCode,
  companyId,
  record,
  onSuccess,
  threatTypeOptions,
  responseStrategyOptions,
  riskStatusOptions,
  probabilityLevelOptions,
  impactLevelOptions,
  riskCategoryOptions,
  employeeOptions,
  projectScheduleOptions,
  scheduleTaskOptions,
  setScheduleId,
}) {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!show) return
    const scheduleVal = record?.project_schedule ? String(record.project_schedule) : ''
    setScheduleId(scheduleVal)
    setForm({
      title: record?.title || '',
      risk_type: record?.risk_type || 'threat',
      description: record?.description || '',
      probability_level: String(record?.probability_level || 3),
      impact_level: String(record?.impact_level || 3),
      status: record?.status || 'identified',
      response_strategy: record?.response_strategy || '',
      schedule_impact_days: record?.schedule_impact_days ?? '',
      cost_impact_amount: record?.cost_impact_amount ?? '',
      category: record?.category ? String(record.category) : '',
      owner: record?.owner ? String(record.owner) : '',
      project_schedule: scheduleVal,
      schedule_task: record?.schedule_task ? String(record.schedule_task) : '',
    })
  }, [show, record, setScheduleId])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const handleScheduleChange = (e) => {
    const val = e.target.value
    setScheduleId(val)
    setForm((f) => ({
      ...f,
      project_schedule: val,
      schedule_task: '',
    }))
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!form.title?.trim()) return showToast('Title is required.', 'danger')
    setSubmitting(true)
    try {
      const body = {
        title: form.title.trim(),
        risk_type: form.risk_type,
        description: form.description,
        probability_level: Number(form.probability_level),
        impact_level: Number(form.impact_level),
        status: form.status,
        response_strategy: form.response_strategy || null,
        schedule_impact_days: form.schedule_impact_days === '' ? null : Number(form.schedule_impact_days),
        cost_impact_amount: form.cost_impact_amount === '' ? null : Number(form.cost_impact_amount),
        category: form.category || null,
        owner: form.owner || null,
        project_schedule: form.project_schedule || null,
        schedule_task: form.schedule_task || null,
      }
      if (isEdit) await riskApi.update(record.id, body)
      else await riskApi.create({ company: companyId, level: 'project', project: projectCode, ...body })
      showToast(`Risk ${isEdit ? 'updated' : 'created'}.`, 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save risk.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="lg">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          {isEdit ? 'Edit Risk' : 'New Risk'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={8}>
              <Form.Label>Title <span className="text-danger">*</span></Form.Label>
              <Form.Control value={form.title || ''} onChange={(e) => set('title', e.target.value)} autoFocus />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown
                options={threatTypeOptions}
                value={form.risk_type || ''}
                label="Type"
                onChange={(e) => set('risk_type', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={12}>
              <Form.Label>Description</Form.Label>
              <Form.Control as="textarea" rows={2} value={form.description || ''} onChange={(e) => set('description', e.target.value)} />
            </Col>
            <Col md={3}>
              <UniversalSearchableDropdown
                options={probabilityLevelOptions}
                value={form.probability_level || ''}
                label="Probability"
                onChange={(e) => set('probability_level', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={3}>
              <UniversalSearchableDropdown
                options={impactLevelOptions}
                value={form.impact_level || ''}
                label="Impact"
                onChange={(e) => set('impact_level', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={responseStrategyOptions}
                value={form.response_strategy || ''}
                label="Response Strategy"
                onChange={(e) => set('response_strategy', e.target.value)}
                placeholder="None"
                showIcon={false}
              />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown
                options={riskStatusOptions}
                value={form.status || ''}
                label="Status"
                onChange={(e) => set('status', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={4}>
              <Form.Label>Schedule Impact (d)</Form.Label>
              <Form.Control type="number" value={form.schedule_impact_days ?? ''} onChange={(e) => set('schedule_impact_days', e.target.value)} />
            </Col>
            <Col md={4}>
              <Form.Label>Cost Impact</Form.Label>
              <Form.Control type="number" value={form.cost_impact_amount ?? ''} onChange={(e) => set('cost_impact_amount', e.target.value)} />
            </Col>
            
            <Col md={6}>
              <UniversalSearchableDropdown
                options={riskCategoryOptions}
                value={form.category || ''}
                label="Category"
                onChange={(e) => set('category', e.target.value)}
                placeholder="Optional"
                showIcon={false}
              />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={employeeOptions}
                value={form.owner || ''}
                label="Owner"
                onChange={(e) => set('owner', e.target.value)}
                placeholder="Optional"
                showIcon={false}
              />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={projectScheduleOptions}
                value={form.project_schedule || ''}
                label="Linked Schedule"
                onChange={handleScheduleChange}
                placeholder="Optional"
                showIcon={false}
              />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={scheduleTaskOptions}
                value={form.schedule_task || ''}
                label="Linked Task"
                onChange={(e) => set('schedule_task', e.target.value)}
                placeholder="Optional"
                showIcon={false}
                disabled={!form.project_schedule}
              />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? <><Spinner size="sm" className="me-2" />Saving…</> : isEdit ? 'Save' : 'Create'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
