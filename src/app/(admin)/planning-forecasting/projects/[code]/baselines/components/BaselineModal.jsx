'use client'

import { useState, useEffect } from 'react'
import { Modal, Form, Button } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import { showToast } from '@/utils/toast'
import { scopeApi } from '../../_features/scope/utils/scopeApi'

export default function BaselineModal({ show, onHide, projectCode, onSuccess }) {
  const [title, setTitle] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setTitle('')
    }
  }, [show])

  const handleSave = async (e) => {
    e.preventDefault()
    if (!title.trim()) return showToast('Title is required.', 'danger')
    setSubmitting(true)
    try {
      const res = await scopeApi.createBaseline({ project: projectCode, title: title.trim() })
      showToast('Baseline created successfully.', 'success')
      onSuccess(res?.data || res)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to create baseline.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">New Scope Baseline</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSave}>
        <Modal.Body>
          <Form.Group>
            <Form.Label>
              Baseline Title <span className="text-danger">*</span>
            </Form.Label>
            <Form.Control
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Initial Tender Baseline"
              autoFocus
            />
          </Form.Group>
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
