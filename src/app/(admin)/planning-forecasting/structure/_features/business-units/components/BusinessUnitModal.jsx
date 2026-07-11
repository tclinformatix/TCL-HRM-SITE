'use client'

import { useEffect, useState } from 'react'
import { Modal, Form, Row, Col, Button, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { showToast } from '@/utils/toast'
import { businessUnitApi } from '../../../utils/structureApi'

const BusinessUnitModal = ({ show, onHide, companyId, record = null, onSuccess = () => {} }) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!show) return
    setForm({
      name: record?.name || '',
      code: record?.code || '',
      is_active: record?.is_active ?? true,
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
        is_active: !!form.is_active,
      }
      const res = isEdit ? await businessUnitApi.update(record.id, body) : await businessUnitApi.create({ company: companyId, ...body })
      showToast(`Business Unit ${isEdit ? 'updated' : 'created'}.`, 'success')
      onSuccess(res?.data || res)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save business unit.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-18 fw-semibold text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:buildings-3-broken" />
          {isEdit ? 'Edit Business Unit' : 'Create Business Unit'}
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
            <Col md={6} className="d-flex align-items-end pb-1">
              <Form.Check type="switch" id="bu-active" label="Active" checked={!!form.is_active} onChange={(e) => set('is_active', e.target.checked)} />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : isEdit ? 'Save Changes' : 'Create Business Unit'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default BusinessUnitModal
