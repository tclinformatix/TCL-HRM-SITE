'use client'

import { useEffect, useState } from 'react'
import { Modal, Form, Row, Col, Button, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { categoryApi } from '../../../utils/structureApi'

const CategoryModal = ({ show, onHide, companyId, record = null, categoryOptions = [], onSuccess = () => {} }) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!show) return
    setForm({
      name: record?.name || '',
      code: record?.code || '',
      parent_category: record?.parent_category ? String(record.parent_category) : '',
      description: record?.description || '',
    })
  }, [show, record])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name?.trim()) return showToast('Name is required.', 'danger')
    setSubmitting(true)
    try {
      const body = {
        name: form.name.trim(),
        code: form.code || null,
        parent_category: form.parent_category || null,
        description: form.description || '',
      }
      const res = isEdit ? await categoryApi.update(record.id, body) : await categoryApi.create({ company: companyId, ...body })
      showToast(`Category ${isEdit ? 'updated' : 'created'}.`, 'success')
      onSuccess(res?.data || res)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save category.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-18 fw-semibold text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:widget-broken" />
          {isEdit ? 'Edit Category' : 'Create Category'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          <div className="mb-3">
            <Form.Label>Name <span className="text-danger">*</span></Form.Label>
            <Form.Control value={form.name || ''} onChange={(e) => set('name', e.target.value)} autoFocus />
          </div>
          <Row className="g-3">
            <Col md={6}><Form.Label>Code</Form.Label><Form.Control value={form.code || ''} onChange={(e) => set('code', e.target.value)} placeholder="Optional" /></Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={categoryOptions}
                value={form.parent_category || ''}
                label="Parent Category"
                onChange={(e) => set('parent_category', e.target.value)}
                placeholder="None (top-level)"
                showIcon={false}
              />
            </Col>
          </Row>
          <div className="mt-3">
            <Form.Label>Description</Form.Label>
            <Form.Control as="textarea" rows={2} value={form.description || ''} onChange={(e) => set('description', e.target.value)} />
          </div>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : isEdit ? 'Save Changes' : 'Create Category'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CategoryModal
