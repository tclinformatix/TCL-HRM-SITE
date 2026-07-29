'use client'

import { Col, Form, Modal, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import SmartTableSection from '@/components/table/SmartTableSection'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { DATA_TYPES } from '../../vendors/utils/helper'

const VendorTypeAttributesModal = ({
  show = false,
  onHide = () => {},
  vendorType,
  company = '',
  columns = [],
  actions = [],
  form,
  setForm,
  onSubmit = () => {},
  submitting = false,
}) => {
  const isSelectLike = ['SELECT', 'MULTISELECT'].includes(form.data_type)

  return (
    <Modal show={show} onHide={onHide} size="lg" centered>
      <Modal.Header closeButton>
        <Modal.Title className="fs-16">Attributes — {vendorType?.name}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <SmartTableSection
          data={vendorType?.attributes || []}
          columns={columns}
          actions={actions}
          company={company}
          showSerial={false}
          hideSubHeader
          emptyText="No attributes yet."
        />

        <Form onSubmit={onSubmit} className="border-top pt-3">
          <Row className="g-2 align-items-end">
            <Col md={3}>
              <Form.Label className="fs-12">
                Key <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                className="font-monospace"
                value={form.key}
                onChange={(event) => setForm((current) => ({ ...current, key: event.target.value }))}
                placeholder="trade_license"
                required
              />
            </Col>
            <Col md={3}>
              <Form.Label className="fs-12">
                Label <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                value={form.label}
                onChange={(event) => setForm((current) => ({ ...current, label: event.target.value }))}
                required
              />
            </Col>
            <Col md={2}>
              <Form.Label className="fs-12">Type</Form.Label>
              <Form.Select
                value={form.data_type}
                onChange={(event) => setForm((current) => ({ ...current, data_type: event.target.value }))}
              >
                {DATA_TYPES.map((dataType) => (
                  <option key={dataType.value} value={dataType.value}>
                    {dataType.label}
                  </option>
                ))}
              </Form.Select>
            </Col>
            <Col md={3}>
              <Form.Label className="fs-12">Options (comma-separated)</Form.Label>
              <Form.Control
                value={form.options}
                onChange={(event) => setForm((current) => ({ ...current, options: event.target.value }))}
                disabled={!isSelectLike}
                placeholder={isSelectLike ? 'A, B, C' : '—'}
              />
            </Col>
            <Col md={1}>
              <Form.Check
                className="mb-2"
                label="Req"
                checked={form.is_required}
                onChange={(event) => setForm((current) => ({ ...current, is_required: event.target.checked }))}
              />
            </Col>
          </Row>
          <div className="mt-2 text-end">
            <AppButton variant="primary" type="submit" icon="solar:add-circle-broken" loading={submitting}>
              Add Attribute
            </AppButton>
          </div>
        </Form>

        <div className="mt-3 d-flex align-items-center gap-1 text-muted fs-12">
          <IconifyIcon icon="solar:info-circle-broken" className="fs-14" />
          These become the fields shown when this type is selected on a vendor.
        </div>
      </Modal.Body>
      <Modal.Footer>
        <AppButton variant="light" onClick={onHide}>
          Close
        </AppButton>
      </Modal.Footer>
    </Modal>
  )
}

export default VendorTypeAttributesModal
