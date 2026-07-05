'use client'

import { useEffect, useState } from 'react'
import { Modal, Form, Button, Spinner } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { budgetApi } from '../../utils/budgetApi'

export default function EditBudgetModal({ show, onHide, budget, companyOptions, budgetClassOptions, onSuccess }) {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show && budget) {
      setForm({
        title: budget.title || '',
        budget_class: budget.budget_class || 'mixed',
        description: budget.description || '',
        company: budget.company || '',
      })
    }
  }, [show, budget])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.title?.trim()) return showToast('Title is required.', 'danger')
    setSubmitting(true)
    try {
      await budgetApi.update(budget.id, {
        title: form.title.trim(),
        budget_class: form.budget_class,
        description: form.description,
        company: form.company,
      })
      showToast('Budget updated successfully.', 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to update budget.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Edit Budget Details</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <div className="mb-3">
            <Form.Label>Title <span className="text-danger">*</span></Form.Label>
            <Form.Control value={form.title} onChange={(e) => set('title', e.target.value)} autoFocus />
          </div>
          <div className="mb-3">
            <UniversalSearchableDropdown options={companyOptions} value={form.company} label="Company" onChange={(e) => set('company', e.target.value)} showIcon={false} hidePlaceholderOption />
          </div>
          <div className="mb-3">
            <UniversalSearchableDropdown options={budgetClassOptions} value={form.budget_class} label="Budget Class" onChange={(e) => set('budget_class', e.target.value)} showIcon={false} hidePlaceholderOption />
          </div>
          <div>
            <Form.Label>Description</Form.Label>
            <Form.Control as="textarea" rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} />
          </div>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : 'Save Changes'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
