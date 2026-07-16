'use client'

import { useEffect, useState } from 'react'
import { Button, Col, Form, Modal, Row } from 'react-bootstrap'
import LookupSelect from '../../../../components/LookupSelect'
import { showToast } from '@/utils/toast'
import { subcontractPackageApi, lookupApi } from '../../../../utils/constructionApi'

const PackageLineModal = ({ show, onHide, packageId, project, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) setForm({})
  }, [show])

  const set = (k, v) => setForm((f) => ({
 ...f,
[k]: v 
}))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.description) {
      showToast('Description is required.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      await subcontractPackageApi.addLine(packageId, {
        boq_line: form.boq_line || null,
        description: form.description,
        quantity: form.quantity ? Number(form.quantity) : null,
        sub_rate: form.sub_rate ? Number(form.sub_rate) : null,
        client_rate: form.client_rate ? Number(form.client_rate) : null,
        amount: form.amount ? Number(form.amount) : null,
        unit: form.unit || '',
      })
      showToast('Line added.', 'success')
      onSaved()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to add line.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Add Package BOQ Line</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={12}>
              <Form.Label>
                Description <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control value={form.description || ''} onChange={(e) => set('description', e.target.value)} />
            </Col>
            <Col md={12}>
              <LookupSelect
                label="Link BOQ Line (optional)"
                fetcher={project ? () => lookupApi.boqLines(project) : null}
                fetchKey={`boq-${project}-${show}`}
                value={form.boq_line}
                onChange={(v) => set('boq_line', v)}
                placeholder="Select BOQ line"
                disabledHint="No project on package"
              />
            </Col>
            <Col md={4}>
              <Form.Label>Quantity</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.quantity || ''}
                onChange={(e) => set('quantity', e.target.value)}
              />
            </Col>
            <Col md={4}>
              <Form.Label>Unit</Form.Label>
              <Form.Control value={form.unit || ''} onChange={(e) => set('unit', e.target.value)} />
            </Col>
            <Col md={4}>
              <Form.Label>Amount</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.amount || ''}
                onChange={(e) => set('amount', e.target.value)}
              />
            </Col>
            <Col md={6}>
              <Form.Label>Sub Rate</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.sub_rate || ''}
                onChange={(e) => set('sub_rate', e.target.value)}
              />
            </Col>
            <Col md={6}>
              <Form.Label>Client Rate</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.client_rate || ''}
                onChange={(e) => set('client_rate', e.target.value)}
              />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? 'Saving…' : 'Add Line'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default PackageLineModal
