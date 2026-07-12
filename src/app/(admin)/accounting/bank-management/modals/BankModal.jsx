'use client'

import { useState, useEffect } from 'react'
import { Modal, Form, Row, Col, Alert } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { BANK_STATUS_OPTIONS } from '../utils/helper'

const EMPTY = {
  name: '',
short_name: '',
swift_code: '',
  country: '',
address: '',
contact_information: '',
status: 'ACTIVE',
}

/**
 * Create / edit a Bank. `company` (UUID id) is injected by the parent and sent
 * on create; the backend resolves the acting employee from the JWT.
 */
const BankModal = ({ show, mode = 'create', bank, companyId, onHide, onSave, submitting, error }) => {
  const [form, setForm] = useState(EMPTY)

  useEffect(() => {
    if (show) setForm(mode === 'edit' && bank ? {
 ...EMPTY,
...bank 
} : EMPTY)
  }, [show, mode, bank])

  const set = (k, v) => setForm((f) => ({
 ...f,
[k]: v 
}))

  const submit = (e) => {
    e.preventDefault()
    const payload = { ...form }
    if (mode === 'create') payload.company = companyId
    onSave(payload)
  }

  return (
    <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
      <Form onSubmit={submit}>
        <Modal.Header closeButton>
          <Modal.Title className="d-flex align-items-center gap-2 fs-5">
            <IconifyIcon icon="solar:buildings-2-broken" /> {mode === 'edit' ? 'Edit Bank' : 'Add Bank'}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {error && <Alert variant="danger" className="py-2">{error}</Alert>}
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>Bank Name <span className="text-danger">*</span></Form.Label>
              <Form.Control value={form.name} onChange={(e) => set('name', e.target.value)} required maxLength={200} />
            </Col>
            <Col md={6}>
              <Form.Label>Short Name <span className="text-danger">*</span></Form.Label>
              <Form.Control value={form.short_name} onChange={(e) => set('short_name', e.target.value)} required maxLength={100} />
            </Col>
            <Col md={6}>
              <Form.Label>SWIFT Code</Form.Label>
              <Form.Control value={form.swift_code} onChange={(e) => set('swift_code', e.target.value)} maxLength={20} />
            </Col>
            <Col md={6}>
              <Form.Label>Country</Form.Label>
              <Form.Control value={form.country} onChange={(e) => set('country', e.target.value)} maxLength={80} />
            </Col>
            <Col md={6}>
              <Form.Label>Status</Form.Label>
              <Form.Select value={form.status} onChange={(e) => set('status', e.target.value)}>
                {BANK_STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </Form.Select>
            </Col>
            <Col md={6}>
              <Form.Label>Contact Information</Form.Label>
              <Form.Control value={form.contact_information} onChange={(e) => set('contact_information', e.target.value)} />
            </Col>
            <Col md={12}>
              <Form.Label>Address</Form.Label>
              <Form.Control as="textarea" rows={2} value={form.address} onChange={(e) => set('address', e.target.value)} />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <AppButton variant="light" onClick={onHide} disabled={submitting} className="d-inline-flex align-items-center gap-1">
            <IconifyIcon icon="solar:close-circle-broken" className="fs-16" /> Cancel
          </AppButton>
          <AppButton type="submit" variant="primary" disabled={submitting || !form.name || !form.short_name} className="d-inline-flex align-items-center gap-1">
            <IconifyIcon icon="solar:diskette-broken" className="fs-16" /> {submitting ? 'Saving…' : mode === 'edit' ? 'Save Changes' : 'Create Bank'}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default BankModal
