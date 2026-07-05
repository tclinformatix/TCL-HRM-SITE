'use client'

import { useEffect, useMemo, useState } from 'react'
import { Modal, Form, Row, Col, Button, Spinner } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { budgetCategoryApi } from '../../utils/budgetApi'

const COST_NATURE = [{ value: 'capex', label: 'CAPEX' }, { value: 'opex', label: 'OPEX' }]

export default function BudgetCategoryModal({ show, onHide, companyId, categories, onSuccess }) {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setForm({
        name: '',
        code: '',
        cost_nature: 'opex',
        parent: '',
      })
    }
  }, [show])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const parentOptions = useMemo(() => categories.map((c) => ({ value: String(c.id), label: c.name })), [categories])

  const submit = async (e) => {
    e.preventDefault()
    if (!form.name?.trim()) return showToast('Name is required.', 'danger')
    setSubmitting(true)
    try {
      await budgetCategoryApi.create({
        company: companyId,
        name: form.name.trim(),
        code: form.code || undefined,
        cost_nature: form.cost_nature,
        parent: form.parent || null,
      })
      showToast('Category created.', 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to create category.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Create Budget Category</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={8}>
              <Form.Label>Name <span className="text-danger">*</span></Form.Label>
              <Form.Control value={form.name} onChange={(e) => set('name', e.target.value)} autoFocus />
            </Col>
            <Col md={4}>
              <Form.Label>Code</Form.Label>
              <Form.Control value={form.code} onChange={(e) => set('code', e.target.value)} placeholder="Optional" />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown options={COST_NATURE} value={form.cost_nature} label="Cost Nature" onChange={(e) => set('cost_nature', e.target.value)} showIcon={false} hidePlaceholderOption />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown options={parentOptions} value={form.parent} label="Parent" onChange={(e) => set('parent', e.target.value)} placeholder="None" showIcon={false} />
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
