'use client'

import { useEffect, useState } from 'react'
import { Col, Form, Modal, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import AppButton from '@/components/ui/AppButton'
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
      cause: record?.cause || '',
      effect: record?.effect || '',
      impact_areas: Array.isArray(record?.impact_areas)
        ? record.impact_areas
        : typeof record?.impact_areas === 'object' && record?.impact_areas !== null
        ? Object.keys(record.impact_areas)
        : [],
      identified_by: record?.identified_by ? String(record.identified_by) : '',
      identified_date: record?.identified_date || '',
      review_date: record?.review_date || '',
      next_review_date: record?.next_review_date || '',
      residual_probability_level: record?.residual_probability_level ? String(record.residual_probability_level) : '',
      residual_impact_level: record?.residual_impact_level ? String(record.residual_impact_level) : '',
      acceptance_justification: record?.acceptance_justification || '',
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
    if (form.response_strategy === 'accept' && !form.acceptance_justification?.trim()) {
      return showToast('Acceptance justification is required when response strategy is Accept.', 'danger')
    }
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
        cause: form.cause || null,
        effect: form.effect || null,
        impact_areas: form.impact_areas || [],
        identified_by: form.identified_by || null,
        identified_date: form.identified_date || null,
        review_date: form.review_date || null,
        next_review_date: form.next_review_date || null,
        residual_probability_level: form.residual_probability_level ? Number(form.residual_probability_level) : null,
        residual_impact_level: form.residual_impact_level ? Number(form.residual_impact_level) : null,
        acceptance_justification: form.acceptance_justification || null,
      }
      let saved = null
      if (isEdit) {
        saved = await riskApi.update(record.id, body)
      } else {
        saved = await riskApi.create({ company: companyId, level: 'project', project: projectCode, ...body })
      }
      showToast(`Risk ${isEdit ? 'updated' : 'created'}.`, 'success')
      onSuccess(saved)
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
            <Col md={6}>
              <Form.Label>Cause</Form.Label>
              <Form.Control value={form.cause || ''} onChange={(e) => set('cause', e.target.value)} placeholder="e.g. Port congestion" />
            </Col>
            <Col md={6}>
              <Form.Label>Effect</Form.Label>
              <Form.Control value={form.effect || ''} onChange={(e) => set('effect', e.target.value)} placeholder="e.g. Schedule slip on milestone" />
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
            <Col md={3}>
              <UniversalSearchableDropdown
                options={probabilityLevelOptions}
                value={form.residual_probability_level || ''}
                label="Residual Probability"
                onChange={(e) => set('residual_probability_level', e.target.value)}
                showIcon={false}
                placeholder="Optional"
              />
            </Col>
            <Col md={3}>
              <UniversalSearchableDropdown
                options={impactLevelOptions}
                value={form.residual_impact_level || ''}
                label="Residual Impact"
                onChange={(e) => set('residual_impact_level', e.target.value)}
                showIcon={false}
                placeholder="Optional"
              />
            </Col>
            <Col md={4}>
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
              <UniversalSearchableDropdown
                options={riskCategoryOptions}
                value={form.category || ''}
                label="Category"
                onChange={(e) => set('category', e.target.value)}
                placeholder="Optional"
                showIcon={false}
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
            <Col md={4}>
              <UniversalSearchableDropdown
                options={employeeOptions}
                value={form.owner || ''}
                label="Owner"
                onChange={(e) => set('owner', e.target.value)}
                placeholder="Optional"
                showIcon={false}
              />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown
                options={employeeOptions}
                value={form.identified_by || ''}
                label="Identified By"
                onChange={(e) => set('identified_by', e.target.value)}
                placeholder="Optional"
                showIcon={false}
              />
            </Col>
            <Col md={4}>
              <Form.Label>Identified Date</Form.Label>
              <Form.Control type="date" value={form.identified_date || ''} onChange={(e) => set('identified_date', e.target.value)} />
            </Col>
            <Col md={4}>
              <Form.Label>Review Date</Form.Label>
              <Form.Control type="date" value={form.review_date || ''} onChange={(e) => set('review_date', e.target.value)} />
            </Col>
            <Col md={4}>
              <Form.Label>Next Review Date</Form.Label>
              <Form.Control type="date" value={form.next_review_date || ''} onChange={(e) => set('next_review_date', e.target.value)} />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown
                options={projectScheduleOptions}
                value={form.project_schedule || ''}
                label="Linked Schedule"
                onChange={handleScheduleChange}
                placeholder="Optional"
                showIcon={false}
              />
            </Col>
            <Col md={4}>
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
            <Col md={12}>
              <Form.Label className="d-block mb-1">Impact Areas</Form.Label>
              {['schedule', 'cost', 'quality', 'safety', 'reputation'].map((area) => (
                <Form.Check
                  inline
                  key={area}
                  type="checkbox"
                  label={area.charAt(0).toUpperCase() + area.slice(1)}
                  checked={form.impact_areas?.includes(area) || false}
                  onChange={(e) => {
                    const checked = e.target.checked
                    set('impact_areas', checked
                      ? [...(form.impact_areas || []), area]
                      : (form.impact_areas || []).filter((a) => a !== area)
                    )
                  }}
                />
              ))}
            </Col>
            {form.response_strategy === 'accept' && (
              <Col md={12}>
                <Form.Label>Acceptance Justification <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={form.acceptance_justification || ''}
                  onChange={(e) => set('acceptance_justification', e.target.value)}
                  placeholder="Why is this risk accepted? (e.g. Cost of mitigation exceeds impact)"
                />
              </Col>
            )}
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
