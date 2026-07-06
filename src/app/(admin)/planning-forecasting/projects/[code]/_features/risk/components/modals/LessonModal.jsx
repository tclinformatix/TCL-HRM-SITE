'use client'

import { useEffect, useState } from 'react'
import { Button, Form, Modal, Spinner } from 'react-bootstrap'
import { showToast } from '@/utils/toast'
import { lessonApi } from '../../utils/riskApi'

export default function LessonModal({
  show,
  onHide,
  projectCode,
  companyId,
  onSuccess,
}) {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) setForm({ title: '', what_happened: '', what_to_improve: '', recommendation: '' })
  }, [show])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.title?.trim()) return showToast('Title is required.', 'danger')
    setSubmitting(true)
    try {
      await lessonApi.create({
        company: companyId,
        project: projectCode,
        title: form.title.trim(),
        what_happened: form.what_happened,
        what_to_improve: form.what_to_improve,
        recommendation: form.recommendation,
      })
      showToast('Lesson captured.', 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save lesson.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="lg">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Capture Lesson</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <div className="mb-3">
            <Form.Label>Title <span className="text-danger">*</span></Form.Label>
            <Form.Control value={form.title || ''} onChange={(e) => set('title', e.target.value)} autoFocus />
          </div>
          <div className="mb-3">
            <Form.Label>What happened</Form.Label>
            <Form.Control as="textarea" rows={2} value={form.what_happened || ''} onChange={(e) => set('what_happened', e.target.value)} />
          </div>
          <div className="mb-3">
            <Form.Label>What to improve</Form.Label>
            <Form.Control as="textarea" rows={2} value={form.what_to_improve || ''} onChange={(e) => set('what_to_improve', e.target.value)} />
          </div>
          <div>
            <Form.Label>Recommendation</Form.Label>
            <Form.Control as="textarea" rows={2} value={form.recommendation || ''} onChange={(e) => set('recommendation', e.target.value)} />
          </div>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? <><Spinner size="sm" className="me-2" />Saving…</> : 'Save'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
