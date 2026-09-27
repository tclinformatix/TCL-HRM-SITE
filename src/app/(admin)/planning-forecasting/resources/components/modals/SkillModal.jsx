'use client'

import { useState, useEffect } from 'react'
import { Modal, Form, Row, Col } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import { showToast } from '@/utils/toast'
import { skillApi } from '../../utils/resourceApi'

export default function SkillModal({ show, onHide, companyId, record, onSuccess }) {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setForm({
        name: record?.name || '',
        code: record?.code || '',
        category: record?.category || '',
        description: record?.description || '',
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
      if (isEdit) {
        const body = {
          name: form.name.trim(),
          category: form.category || null,
          description: form.description || null,
          is_active: !!form.is_active,
        }
        await skillApi.update(record.id, body)
      } else {
        const body = {
          company: companyId,
          name: form.name.trim(),
          code: form.code || undefined,
          category: form.category || null,
          description: form.description || null,
          is_active: !!form.is_active,
        }
        await skillApi.create(body)
      }
      showToast(`Skill ${isEdit ? 'updated' : 'created'}.`, 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save skill.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          {isEdit ? 'Edit Skill' : 'Create Skill'}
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
              <Form.Control value={form.code ?? ''} onChange={(e) => set('code', e.target.value)} placeholder="Optional" disabled={isEdit} />
            </Col>
            <Col md={8}>
              <Form.Label>Category</Form.Label>
              <Form.Control value={form.category ?? ''} onChange={(e) => set('category', e.target.value)} placeholder="e.g. Civil" />
            </Col>
            <Col md={4} className="d-flex align-items-end pb-2">
              <Form.Check type="switch" id="sk-active" label="Active" checked={!!form.is_active} onChange={(e) => set('is_active', e.target.checked)} />
            </Col>
            <Col md={12}>
              <Form.Label>Description</Form.Label>
              <Form.Control as="textarea" rows={2} value={form.description ?? ''} onChange={(e) => set('description', e.target.value)} />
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
