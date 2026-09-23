'use client'

import { useState, useEffect } from 'react'
import { Modal, Form, Row, Col } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { teamApi } from '../../utils/resourceApi'

export default function TeamModal({
  show,
  onHide,
  companyId,
  record,
  onSuccess,
  employeeOptions,
  departmentOptions,
}) {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setForm({
        name: record?.name || '',
        code: record?.code || '',
        lead: record?.lead || '',
        department_ref: record?.department_ref || '',
        is_active: record?.is_active ?? true,
      })
    }
  }, [show, record])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.name?.trim()) return showToast('Name is required.', 'danger')
    setSubmitting(true)
    try {
      const body = {
        name: form.name.trim(),
        code: form.code || undefined,
        lead: form.lead || null,
        department_ref: form.department_ref || null,
        is_active: !!form.is_active,
      }
      if (isEdit) {
        await teamApi.update(record.id, body)
      } else {
        await teamApi.create({ company: companyId, ...body })
      }
      showToast(`Team ${isEdit ? 'updated' : 'created'}.`, 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save team.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          {isEdit ? 'Edit Team' : 'Create Team'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={8}>
              <Form.Label>Name <span className="text-danger">*</span></Form.Label>
              <Form.Control value={form.name ?? ''} onChange={(e) => set('name', e.target.value)} autoFocus />
            </Col>
            <Col md={4}>
              <Form.Label>Code</Form.Label>
              <Form.Control value={form.code ?? ''} onChange={(e) => set('code', e.target.value)} placeholder="Optional" />
            </Col>
            <Col md={6}>
              <Form.Label>Lead</Form.Label>
              <UniversalSearchableDropdown
                options={employeeOptions}
                value={form.lead ?? ''}
                onChange={(e) => set('lead', e.target.value)}
                placeholder="Select lead employee..."
                showIcon={false}
              />
            </Col>
            <Col md={6}>
              <Form.Label>Department</Form.Label>
              <UniversalSearchableDropdown
                options={departmentOptions}
                value={form.department_ref ?? ''}
                onChange={(e) => set('department_ref', e.target.value)}
                placeholder="Select department..."
                showIcon={false}
              />
            </Col>
            <Col md={12} className="d-flex align-items-end">
              <Form.Check type="switch" id="team-active" label="Active" checked={!!form.is_active} onChange={(e) => set('is_active', e.target.checked)} />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <AppButton variant="light" onClick={onHide} disabled={submitting}>Cancel</AppButton>
          <AppButton variant="primary" type="submit" loading={submitting}>{isEdit ? 'Save' : 'Create'}</AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
