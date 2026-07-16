'use client'

import { useEffect, useState } from 'react'
import { Button, Col, Form, Modal, Row } from 'react-bootstrap'
import LookupSelect from '../../../../components/LookupSelect'
import { showToast } from '@/utils/toast'
import { materialToScApi, lookupApi } from '../../../../utils/constructionApi'

const CreateMaterialModal = ({ show, onHide, companyId, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) setForm({ issue_date: new Date().toISOString().slice(0, 10) })
  }, [show])

  const set = (k, v) => setForm((f) => ({
 ...f,
[k]: v 
}))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.package || !form.issue_value) {
      showToast('Package and issue value are required.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      await materialToScApi.create({
        company: companyId,
        package: form.package,
        work_order: form.work_order || null,
        subcontractor: form.subcontractor || null,
        material_issue_ref: form.material_issue_ref || null,
        item_ref: form.item_ref || null,
        issued_qty: form.issued_qty ? Number(form.issued_qty) : null,
        issue_value: Number(form.issue_value),
        issue_date: form.issue_date || null,
      })
      showToast('Material issue recorded.', 'success')
      onSaved()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to record.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Issue Material to Subcontractor</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>
                Package <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control value={form.package || ''} onChange={(e) => set('package', e.target.value)} placeholder="package id" />
            </Col>
            <Col md={6}>
              <Form.Label>Work Order</Form.Label>
              <Form.Control
                value={form.work_order || ''}
                onChange={(e) => set('work_order', e.target.value)}
                placeholder="work order id (optional)"
              />
            </Col>
            <Col md={6}>
              <LookupSelect
                label="Subcontractor"
                fetcher={companyId ? () => lookupApi.subcontractors(companyId) : null}
                fetchKey={`sc-${companyId}-${show}`}
                value={form.subcontractor}
                onChange={(v) => set('subcontractor', v)}
                placeholder="Select subcontractor (optional)"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Item Ref</Form.Label>
              <Form.Control value={form.item_ref || ''} onChange={(e) => set('item_ref', e.target.value)} />
            </Col>
            <Col md={3}>
              <Form.Label>Issued Qty</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.issued_qty || ''}
                onChange={(e) => set('issued_qty', e.target.value)}
              />
            </Col>
            <Col md={3}>
              <Form.Label>
                Issue Value <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.issue_value || ''}
                onChange={(e) => set('issue_value', e.target.value)}
              />
            </Col>
            <Col md={6}>
              <Form.Label>Issue Date</Form.Label>
              <Form.Control type="date" value={form.issue_date || ''} onChange={(e) => set('issue_date', e.target.value)} />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? 'Saving…' : 'Record'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreateMaterialModal
