'use client'

import { useEffect, useState } from 'react'
import { Modal, Form, Row, Col, Button, Spinner } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { ceilTo3Decimals } from '@/utils/numberFormatter'
import { versionApi } from '../../utils/budgetApi'

export default function VersionModal({ show, onHide, budgetId, versionTypeOptions, onSuccess }) {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setForm({
        version_type: 'revised',
        description: '',
        contingency_amount: '',
      })
    }
  }, [show])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const r = await versionApi.create({
        budget: budgetId,
        version_type: form.version_type,
        description: form.description,
        contingency_amount: form.contingency_amount === '' ? null : ceilTo3Decimals(form.contingency_amount),
      })
      showToast('Version created.', 'success')
      onSuccess(r?.data || r)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to create version.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">New Budget Version</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <div className="mb-3">
            <UniversalSearchableDropdown options={versionTypeOptions} value={form.version_type} label="Version Type" onChange={(e) => set('version_type', e.target.value)} showIcon={false} hidePlaceholderOption />
          </div>
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>Contingency</Form.Label>
              <Form.Control type="number" value={form.contingency_amount} onChange={(e) => set('contingency_amount', e.target.value)} />
            </Col>
            <Col md={12}>
              <Form.Label>Description</Form.Label>
              <Form.Control as="textarea" rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? (<><Spinner size="sm" className="me-2" />Creating…</>) : 'Create'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
