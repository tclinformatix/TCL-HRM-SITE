
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import React, { useEffect, useState } from 'react'
import { Modal, Row, Col, Form, Button } from 'react-bootstrap'
import { contractApi, contractMilestoneApi } from '../../../utils/constructionApi'
import { showToast } from '@/utils/toast'

const MilestoneModal = ({ show, onHide, contractId, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  // The trigger list used to be hardcoded here, and two of its three values
  // ("progress", "event") are not on the model — including the default, so every
  // milestone was rejected. Read the choices from the API like every other picker.
  const [triggers, setTriggers] = useState({})

  useEffect(() => {
    if (!show) return
    setForm({ status: 'pending' })
    let cancelled = false
    contractApi.getUtils({ static: true })
      .then((res) => {
        if (cancelled) return
        const choices = res?.milestone_trigger || {}
        setTriggers(choices)
        setForm((f) => ({ ...f, trigger: f.trigger || Object.keys(choices)[0] || '' }))
      })
      .catch(() => showToast('Failed to load milestone triggers.', 'danger'))
    return () => { cancelled = true }
  }, [show])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.name) {
      showToast('Name is required.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      await contractMilestoneApi.create({
        contract: contractId,
        name: form.name,
        milestone_value: form.milestone_value ? Number(form.milestone_value) : null,
        trigger: form.trigger,
        target_pct: form.target_pct ? Number(form.target_pct) : null,
        target_date: form.target_date || null,
        status: form.status,
      })
      showToast('Milestone added.', 'success')
      onSaved()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to add milestone.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Add Contract Milestone</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={12}>
              <Form.Label>Name <span className="text-danger">*</span></Form.Label>
              <Form.Control value={form.name || ''} onChange={(e) => set('name', e.target.value)} />
            </Col>
            <Col md={6}>
              <Form.Label>Milestone Value</Form.Label>
              <Form.Control type="number" step="0.001" value={form.milestone_value || ''} onChange={(e) => set('milestone_value', e.target.value)} />
            </Col>
            <Col md={6}>
              <Form.Label>Trigger</Form.Label>
              <Form.Select value={form.trigger ?? ''} onChange={(e) => set('trigger', e.target.value)}>
                {Object.entries(triggers).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </Form.Select>
            </Col>
            <Col md={6}>
              <Form.Label>Target %</Form.Label>
              <Form.Control type="number" step="0.01" value={form.target_pct || ''} onChange={(e) => set('target_pct', e.target.value)} />
            </Col>
            <Col md={6}>
              <Form.Label>Target Date</Form.Label>
              <UniversalDatePicker type="date" value={form.target_date || ''} onChange={(e) => set('target_date', e.target.value)} />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>Add</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default MilestoneModal
