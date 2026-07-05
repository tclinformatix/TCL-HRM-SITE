'use client'

import { useState, useEffect, useMemo } from 'react'
import { Modal, Form, Row, Col, Button } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { scopeApi } from '../../../utils/scopeApi'

export default function CreateCRModal({ show, onHide, projectCode, changeTypeOptions, onSuccess }) {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  // Fetch baseline options for this project
  const [baselines, setBaselines] = useState([])
  const [loadingBaselines, setLoadingBaselines] = useState(false)

  useEffect(() => {
    if (show) {
      setForm({
        title: '',
        scope_baseline: '',
        change_type: changeTypeOptions[0]?.value || 'modification',
        impact_schedule_days: '',
        impact_cost: '',
        description: '',
        justification: '',
      })

      // Load baselines
      setLoadingBaselines(true)
      scopeApi.listBaselines(projectCode)
        .then((res) => {
          const list = res?.results || []
          setBaselines(list)
          if (list.length > 0) {
            // Pre-select current frozen/active or first baseline
            const activeBl = list.find((b) => b.is_current) || list[0]
            setForm((f) => ({ ...f, scope_baseline: activeBl.id }))
          }
        })
        .catch((err) => showToast(err.message || 'Failed to load baselines.', 'danger'))
        .finally(() => setLoadingBaselines(false))
    }
  }, [show, projectCode, changeTypeOptions])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.title?.trim()) return showToast('Title is required.', 'danger')
    if (!form.scope_baseline) return showToast('Scope baseline is required.', 'danger')

    setSubmitting(true)
    try {
      const payload = {
        project: projectCode,
        scope_baseline: form.scope_baseline,
        title: form.title.trim(),
        change_type: form.change_type,
        impact_schedule_days: form.impact_schedule_days === '' ? null : Number(form.impact_schedule_days),
        impact_cost: form.impact_cost === '' ? null : Number(form.impact_cost),
        description: form.description,
        justification: form.justification,
      }

      await scopeApi.createCR(payload)
      showToast('Change request created successfully.', 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to create CR.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const baselineOptions = useMemo(
    () => baselines.map((b) => ({
      value: b.id,
      label: `${b.version_code || 'No Code'} (${b.status}${b.is_current ? ' - Current' : ''})`,
    })),
    [baselines]
  )

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Create Change Request</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={12}>
              <Form.Label>
                Title <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control value={form.title} onChange={(e) => set('title', e.target.value)} autoFocus />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={baselineOptions}
                value={form.scope_baseline}
                label="Scope Baseline *"
                onChange={(e) => set('scope_baseline', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
                placeholder={loadingBaselines ? 'Loading baselines...' : 'Select baseline'}
              />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={changeTypeOptions}
                value={form.change_type}
                label="Change Type"
                onChange={(e) => set('change_type', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={6}>
              <Form.Label>Impact (schedule days)</Form.Label>
              <Form.Control
                type="number"
                value={form.impact_schedule_days}
                onChange={(e) => set('impact_schedule_days', e.target.value)}
              />
            </Col>
            <Col md={6}>
              <Form.Label>Impact (cost)</Form.Label>
              <Form.Control
                type="number"
                value={form.impact_cost}
                onChange={(e) => set('impact_cost', e.target.value)}
              />
            </Col>
            <Col md={12}>
              <Form.Label>Description</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
              />
            </Col>
            <Col md={12}>
              <Form.Label>Justification</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={form.justification}
                onChange={(e) => set('justification', e.target.value)}
              />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <AppButton variant="primary" type="submit" loading={submitting}>
            Create
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
