import React from 'react'
import { Col, Form } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const ControlsTolerancesSection = ({
  isEditing,
  formData,
  config,
  onFormChange,
}) => {
  return (
    <>
      <Col md={12} className="mt-4">
        <div className="d-flex align-items-center gap-2 border-bottom pb-2 mb-3">
          <IconifyIcon icon="solar:shield-warning-broken" className="text-primary fs-20" />
          <h6 className="text-primary mb-0 fw-bold">Controls & Tolerances</h6>
        </div>
      </Col>

      <Col md={4}>
        <Form.Group>
          <Form.Label className="text-muted fs-12 mb-1">
            Price Tolerance Percentage <span className="text-danger">*</span>
          </Form.Label>
          {isEditing ? (
            <Form.Control
              type="number"
              step="0.001"
              min="0"
              max="100"
              value={formData.price_tolerance_percentage}
              onChange={(e) => onFormChange('price_tolerance_percentage', e.target.value)}
              required
            />
          ) : (
            <div className="fw-semibold text-dark fs-13 py-1 font-monospace">
              {config?.price_tolerance_percentage != null
                ? `${Number(config.price_tolerance_percentage).toFixed(3)} %`
                : '—'}
            </div>
          )}
        </Form.Group>
      </Col>
    </>
  )
}

export default ControlsTolerancesSection
