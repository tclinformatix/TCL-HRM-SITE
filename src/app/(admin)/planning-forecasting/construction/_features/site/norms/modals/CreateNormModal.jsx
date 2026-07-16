'use client'

import { useEffect, useState } from 'react'
import { Button, Col, Form, Modal, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { productivityNormApi, lookupApi } from '../../utils/siteApi'
import LookupSelect from '../../../../components/LookupSelect'

const CreateNormModal = ({ show, onHide, companyId, projectOptions, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) setForm({ is_active: true, project: '' })
  }, [show])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.crew_definition || !form.expected_output_per_day) {
      showToast('Crew and expected output are required.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      await productivityNormApi.create({
        company: companyId,
        boq_line: form.boq_line || null,
        work_breakdown: form.work_breakdown || null,
        crew_definition: form.crew_definition,
        expected_output_per_day: Number(form.expected_output_per_day),
        unit: form.unit || '',
        is_active: !!form.is_active
      })
      showToast('Norm created.', 'success')
      onSaved()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to create norm.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">New Productivity Norm</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={12}>
              <Form.Label>Crew Definition <span className="text-danger">*</span></Form.Label>
              <Form.Control
                value={form.crew_definition || ''}
                onChange={(e) => set('crew_definition', e.target.value)}
                placeholder="e.g. 1 mason + 2 helpers"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Expected Output / Day <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.expected_output_per_day || ''}
                onChange={(e) => set('expected_output_per_day', e.target.value)}
              />
            </Col>
            <Col md={6}>
              <Form.Label>Unit</Form.Label>
              <Form.Control
                value={form.unit || ''}
                onChange={(e) => set('unit', e.target.value)}
                placeholder="e.g. m³"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Project (for BOQ)</Form.Label>
              <UniversalSearchableDropdown
                options={[{ value: '', label: '—' }, ...(projectOptions || [])]}
                value={form.project || ''}
                onChange={(e) => set('project', e.target.value)}
                placeholder="Select project"
                showIcon={false}
              />
            </Col>
            <Col md={6}>
              <LookupSelect
                label="BOQ Line (optional)"
                fetcher={form.project ? () => lookupApi.boqLines(form.project) : null}
                fetchKey={`boq-${form.project}-${show}`}
                value={form.boq_line}
                onChange={(v) => set('boq_line', v)}
                placeholder="Select BOQ line"
                disabledHint="Select a project first"
              />
            </Col>
            <Col md={12}>
              <Form.Check
                label="Active"
                checked={!!form.is_active}
                onChange={(e) => set('is_active', e.target.checked)}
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

export default CreateNormModal
