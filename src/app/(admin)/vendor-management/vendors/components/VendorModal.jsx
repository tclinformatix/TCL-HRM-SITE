'use client'

import { useState, useEffect } from 'react'
import { Modal, Button, Form, Row, Col } from 'react-bootstrap'
import { vendorApi } from '../utils/vendorApi'

const EMPTY = {
  vendor_name: '', vendor_code: '', contact_no: '', email: '', representative: '',
  country: '', office_address: '', is_a_foreign_supplier: false, is_active: true,
  bank_name: '', branch_name: '', account_name: '', account_no: '', bank_routing_no: '',
  tin_no: '', bin_no: '',
}

const VendorModal = ({ show, onHide, companyId, vendor, showAlert, onSaved }) => {
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const isEdit = Boolean(vendor)

  useEffect(() => {
    if (vendor) {
      setForm({
        ...EMPTY,
        ...vendor,
        vendor_name: vendor.vendor_name || vendor.supplier_name || '',
      })
    } else {
      setForm(EMPTY)
    }
  }, [vendor, show])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const onSubmit = async (e) => {
    e.preventDefault()
    if (!form.vendor_name?.trim()) { showAlert('Vendor name is required', 'danger'); return }
    if (!form.office_address?.trim()) { showAlert('Office address is required', 'danger'); return }
    setSaving(true)
    try {
      const payload = { ...form }
      if (isEdit) {
        await vendorApi.vendors.update(vendor.id, companyId, payload)
        showAlert('Vendor updated', 'success')
      } else {
        await vendorApi.vendors.create(companyId, payload)
        showAlert('Vendor created', 'success')
      }
      onSaved?.()
    } catch (err) {
      showAlert(err.message || 'Save failed', 'danger')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} size="lg" centered>
      <Form onSubmit={onSubmit}>
        <Modal.Header closeButton>
          <Modal.Title>{isEdit ? 'Edit Vendor' : 'New Vendor'}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <h6 className="text-muted">Contact</h6>
          <Row className="g-2 mb-3">
            <Col md={6}>
              <Form.Label>Vendor Name *</Form.Label>
              <Form.Control value={form.vendor_name} onChange={(e) => set('vendor_name', e.target.value)} required />
            </Col>
            <Col md={3}>
              <Form.Label>Vendor Code</Form.Label>
              <Form.Control value={form.vendor_code || ''} onChange={(e) => set('vendor_code', e.target.value)} />
            </Col>
            <Col md={3}>
              <Form.Label>Country</Form.Label>
              <Form.Control value={form.country || ''} onChange={(e) => set('country', e.target.value)} />
            </Col>
            <Col md={4}>
              <Form.Label>Contact No</Form.Label>
              <Form.Control value={form.contact_no || ''} onChange={(e) => set('contact_no', e.target.value)} />
            </Col>
            <Col md={4}>
              <Form.Label>Email</Form.Label>
              <Form.Control type="email" value={form.email || ''} onChange={(e) => set('email', e.target.value)} />
            </Col>
            <Col md={4}>
              <Form.Label>Representative</Form.Label>
              <Form.Control value={form.representative || ''} onChange={(e) => set('representative', e.target.value)} />
            </Col>
            <Col md={12}>
              <Form.Label>Office Address *</Form.Label>
              <Form.Control as="textarea" rows={2} value={form.office_address} onChange={(e) => set('office_address', e.target.value)} required />
            </Col>
            <Col md={6} className="d-flex align-items-center gap-4 mt-2">
              <Form.Check type="checkbox" label="Foreign vendor" checked={!!form.is_a_foreign_supplier} onChange={(e) => set('is_a_foreign_supplier', e.target.checked)} />
              <Form.Check type="checkbox" label="Active" checked={!!form.is_active} onChange={(e) => set('is_active', e.target.checked)} />
            </Col>
          </Row>

          <h6 className="text-muted">Bank</h6>
          <Row className="g-2 mb-3">
            <Col md={4}><Form.Label>Bank Name</Form.Label><Form.Control value={form.bank_name || ''} onChange={(e) => set('bank_name', e.target.value)} /></Col>
            <Col md={4}><Form.Label>Branch</Form.Label><Form.Control value={form.branch_name || ''} onChange={(e) => set('branch_name', e.target.value)} /></Col>
            <Col md={4}><Form.Label>Account Name</Form.Label><Form.Control value={form.account_name || ''} onChange={(e) => set('account_name', e.target.value)} /></Col>
            <Col md={6}><Form.Label>Account No</Form.Label><Form.Control value={form.account_no || ''} onChange={(e) => set('account_no', e.target.value)} /></Col>
            <Col md={6}><Form.Label>Routing No</Form.Label><Form.Control value={form.bank_routing_no || ''} onChange={(e) => set('bank_routing_no', e.target.value)} /></Col>
          </Row>

          <h6 className="text-muted">Business</h6>
          <Row className="g-2">
            <Col md={6}><Form.Label>TIN No</Form.Label><Form.Control value={form.tin_no || ''} onChange={(e) => set('tin_no', e.target.value)} /></Col>
            <Col md={6}><Form.Label>BIN No</Form.Label><Form.Control value={form.bin_no || ''} onChange={(e) => set('bin_no', e.target.value)} /></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onHide} disabled={saving}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={saving}>{saving ? 'Saving…' : (isEdit ? 'Update' : 'Create')}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default VendorModal
