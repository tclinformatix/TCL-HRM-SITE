'use client'

import { Col, Form, Modal, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'

const VendorTypeModal = ({
  show = false,
  onHide = () => {},
  onSubmit = () => {},
  form,
  setForm,
  editing = false,
  submitting = false,
}) => (
  <Modal show={show} onHide={onHide} centered>
    <Form onSubmit={onSubmit}>
      <Modal.Header closeButton>
        <Modal.Title className="fs-16">{editing ? 'Edit Vendor Type' : 'Create Vendor Type'}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <Row className="g-3">
          <Col md={12}>
            <Form.Label>
              Code <span className="text-danger">*</span>
            </Form.Label>
            <Form.Control
              className="font-monospace"
              value={form.code}
              onChange={(event) => setForm((current) => ({ ...current, code: event.target.value.toUpperCase() }))}
              placeholder="e.g. FABRICATOR"
              required
              disabled={editing}
            />
          </Col>
          <Col md={12}>
            <Form.Label>
              Name <span className="text-danger">*</span>
            </Form.Label>
            <Form.Control
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              required
            />
          </Col>
          <Col md={12}>
            <Form.Label>Description</Form.Label>
            <Form.Control
              as="textarea"
              rows={2}
              value={form.description}
              onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
            />
          </Col>
          <Col md={12}>
            <Form.Check
              type="switch"
              label="Active"
              checked={Boolean(form.is_active)}
              onChange={(event) => setForm((current) => ({ ...current, is_active: event.target.checked }))}
            />
          </Col>
        </Row>
      </Modal.Body>
      <Modal.Footer>
        <AppButton variant="light" onClick={onHide} disabled={submitting}>
          Cancel
        </AppButton>
        <AppButton variant="primary" type="submit" loading={submitting}>
          {editing ? 'Save' : 'Create'}
        </AppButton>
      </Modal.Footer>
    </Form>
  </Modal>
)

export default VendorTypeModal
