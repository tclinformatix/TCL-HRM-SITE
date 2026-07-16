'use client'

import { useEffect, useState } from 'react'
import { Button, Col, Form, Modal, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { equipmentLogApi } from '../../utils/siteApi'

const CreateEquipmentModal = ({ show, onHide, companyId, projectOptions, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setForm({ log_date: new Date().toISOString().slice(0, 10) })
    }
  }, [show])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.project || !form.resource) {
      showToast('Project and resource are required.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      await equipmentLogApi.create({
        company: companyId,
        project: form.project,
        resource: form.resource,
        log_date: form.log_date,
        working_hours: form.working_hours ? Number(form.working_hours) : 0,
        idle_hours: form.idle_hours ? Number(form.idle_hours) : 0,
        breakdown_hours: form.breakdown_hours ? Number(form.breakdown_hours) : 0,
        fuel_qty: form.fuel_qty ? Number(form.fuel_qty) : null,
        fuel_cost: form.fuel_cost ? Number(form.fuel_cost) : null,
        hire_cost: form.hire_cost ? Number(form.hire_cost) : null,
        operator_ref: form.operator_ref || '',
        location_ref: form.location_ref || ''
      })
      showToast('Equipment log created.', 'success')
      onSaved()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to create log.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">New Equipment Log</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>Project <span className="text-danger">*</span></Form.Label>
              <UniversalSearchableDropdown
                options={projectOptions}
                value={form.project || ''}
                onChange={(e) => set('project', e.target.value)}
                placeholder="Select project"
                showIcon={false}
              />
            </Col>
            <Col md={3}>
              <Form.Label>Resource (equip) <span className="text-danger">*</span></Form.Label>
              <Form.Control
                value={form.resource || ''}
                onChange={(e) => set('resource', e.target.value)}
                placeholder="resource id"
              />
            </Col>
            <Col md={3}>
              <Form.Label>Date</Form.Label>
              <Form.Control
                type="date"
                value={form.log_date || ''}
                onChange={(e) => set('log_date', e.target.value)}
              />
            </Col>
            <Col md={4}>
              <Form.Label>Working Hrs</Form.Label>
              <Form.Control
                type="number"
                step="0.5"
                value={form.working_hours || ''}
                onChange={(e) => set('working_hours', e.target.value)}
              />
            </Col>
            <Col md={4}>
              <Form.Label>Idle Hrs</Form.Label>
              <Form.Control
                type="number"
                step="0.5"
                value={form.idle_hours || ''}
                onChange={(e) => set('idle_hours', e.target.value)}
              />
            </Col>
            <Col md={4}>
              <Form.Label>Breakdown Hrs</Form.Label>
              <Form.Control
                type="number"
                step="0.5"
                value={form.breakdown_hours || ''}
                onChange={(e) => set('breakdown_hours', e.target.value)}
              />
            </Col>
            <Col md={4}>
              <Form.Label>Fuel Qty</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.fuel_qty || ''}
                onChange={(e) => set('fuel_qty', e.target.value)}
              />
            </Col>
            <Col md={4}>
              <Form.Label>Fuel Cost</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.fuel_cost || ''}
                onChange={(e) => set('fuel_cost', e.target.value)}
              />
            </Col>
            <Col md={4}>
              <Form.Label>Hire Cost</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.hire_cost || ''}
                onChange={(e) => set('hire_cost', e.target.value)}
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

export default CreateEquipmentModal
