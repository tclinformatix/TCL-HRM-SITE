'use client'

import { useEffect, useState } from 'react'
import { Button, Col, Form, Modal, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import LookupSelect from '../../../../components/LookupSelect'
import { showToast } from '@/utils/toast'
import { workOrderApi, lookupApi } from '../../../../utils/constructionApi'

const CreateWorkOrderModal = ({ show, onHide, companyId, projectOptions, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) setForm({ issued_to_type: 'subcontractor' })
  }, [show])

  const set = (k, v) => setForm((f) => ({
 ...f,
[k]: v 
}))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.project || !form.value) {
      showToast('Project and value are required.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      await workOrderApi.create({
        company: companyId,
        project: form.project,
        package: form.package || null,
        issued_to_type: form.issued_to_type,
        subcontractor: form.subcontractor || null,
        team: form.team || null,
        scope_description: form.scope_description || '',
        schedule_task: form.schedule_task || null,
        start_date: form.start_date || null,
        due_date: form.due_date || null,
        value: Number(form.value),
      })
      showToast('Work order created.', 'success')
      onSaved()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to create work order.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">New Work Order</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>
                Project <span className="text-danger">*</span>
              </Form.Label>
              <UniversalSearchableDropdown
                options={projectOptions}
                value={form.project || ''}
                onChange={(e) => set('project', e.target.value)}
                placeholder="Select project"
                showIcon={false}
              />
            </Col>
            <Col md={3}>
              <Form.Label>
                Value <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.value || ''}
                onChange={(e) => set('value', e.target.value)}
              />
            </Col>
            <Col md={3}>
              <Form.Label>Issued To</Form.Label>
              <Form.Select value={form.issued_to_type} onChange={(e) => set('issued_to_type', e.target.value)}>
                <option value="subcontractor">Subcontractor</option>
                <option value="own_team">Own Team</option>
              </Form.Select>
            </Col>
            <Col md={6}>
              <Form.Label>Package</Form.Label>
              <Form.Control
                value={form.package || ''}
                onChange={(e) => set('package', e.target.value)}
                placeholder="package id (optional)"
              />
            </Col>
            <Col md={6}>
              {form.issued_to_type === 'own_team' ? (
                <>
                  <Form.Label>Team</Form.Label>
                  <Form.Control value={form.team || ''} onChange={(e) => set('team', e.target.value)} placeholder="team id" />
                </>
              ) : (
                <LookupSelect
                  label="Subcontractor"
                  fetcher={companyId ? () => lookupApi.subcontractors(companyId) : null}
                  fetchKey={`sc-${companyId}-${show}-${form.issued_to_type}`}
                  value={form.subcontractor}
                  onChange={(v) => set('subcontractor', v)}
                  placeholder="Select subcontractor"
                />
              )}
            </Col>
            <Col md={6}>
              <Form.Label>Start Date</Form.Label>
              <Form.Control
                type="date"
                value={form.start_date || ''}
                onChange={(e) => set('start_date', e.target.value)}
              />
            </Col>
            <Col md={6}>
              <Form.Label>Due Date</Form.Label>
              <Form.Control type="date" value={form.due_date || ''} onChange={(e) => set('due_date', e.target.value)} />
            </Col>
            <Col md={12}>
              <Form.Label>Scope Description</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={form.scope_description || ''}
                onChange={(e) => set('scope_description', e.target.value)}
              />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? 'Saving…' : 'Create'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreateWorkOrderModal
