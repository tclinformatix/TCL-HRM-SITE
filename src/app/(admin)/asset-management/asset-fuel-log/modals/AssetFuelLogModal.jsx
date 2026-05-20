'use client'

import { useEffect, useMemo, useState } from 'react'
import { Alert, Button, Col, Form, Modal, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

const EMPTY_FORM = {
  asset: '',
  fuel_date: '',
  fuel_type: 'GASOLINE_PETROL',
  quantity: '',
  unit: 'LTR',
  rate_per_unit: '',
  supplier: '',
  slip_no: '',
  notes: '',
}

const toAlertErrorMessage = (value) => {
  if (!value) return ''

  if (typeof value === 'string') {
    const raw = value.trim()
    if (!raw) return ''

    if ((raw.startsWith('{') && raw.endsWith('}')) || (raw.startsWith('[') && raw.endsWith(']'))) {
      try {
        return toAlertErrorMessage(JSON.parse(raw))
      } catch {
        return raw
      }
    }

    return raw
  }

  if (typeof value === 'object') {
    if (typeof value.error === 'string' && value.error.trim()) return value.error
    if (typeof value.detail === 'string' && value.detail.trim()) return value.detail

    if (Array.isArray(value.non_field_errors) && value.non_field_errors.length > 0) {
      return String(value.non_field_errors[0])
    }

    const firstArrayEntry = Object.entries(value).find(([, entryValue]) => Array.isArray(entryValue) && entryValue.length > 0)
    if (firstArrayEntry) {
      const [field, messages] = firstArrayEntry
      return `${field}: ${messages[0]}`
    }

    return JSON.stringify(value)
  }

  return String(value)
}

const AssetFuelLogModal = ({
  show,
  assetOptions = [],
  fuelTypeOptions = [],
  fuelUnitOptions = [],
  supplierOptions = [],
  log = null, // if passed, we are editing
  defaultAssetId = '',
  onHide,
  onSave,
  submitting,
  error,
}) => {
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [clientValidationError, setClientValidationError] = useState('')

  const isEdit = Boolean(log)

  useEffect(() => {
    if (!show) return
    if (log) {
      setFormData({
        asset: String(log.asset || ''),
        fuel_date: log.fuel_date || '',
        fuel_type: log.fuel_type || 'GASOLINE_PETROL',
        quantity: String(log.quantity || ''),
        unit: log.unit || 'LTR',
        rate_per_unit: String(log.rate_per_unit || ''),
        supplier: log.supplier || '',
        slip_no: log.slip_no || '',
        notes: log.notes || '',
      })
    } else {
      setFormData({
        ...EMPTY_FORM,
        asset: defaultAssetId ? String(defaultAssetId) : '',
      })
    }
    setClientValidationError('')
  }, [show, log, defaultAssetId])

  const modalErrorMessage = useMemo(() => toAlertErrorMessage(error), [error])

  const assetDisplayLabel = useMemo(() => {
    if (!log) return ''
    const assetObj = assetOptions.find((item) => String(item.value) === String(log.asset))
    const code = log.asset_code || assetObj?.asset_code || ''
    const name = assetObj?.name || ''
    if (code && name) return `${name} (${code})`
    return code || name || `Asset ID: ${log.asset}`
  }, [log, assetOptions])

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setClientValidationError('')

    if (!isEdit && !formData.asset) {
      setClientValidationError('Asset is required.')
      return
    }

    if (!formData.fuel_date) {
      setClientValidationError('Fuel Date is required.')
      return
    }

    if (!formData.fuel_type) {
      setClientValidationError('Fuel Type is required.')
      return
    }

    const qtyNum = Number(formData.quantity)
    if (isNaN(qtyNum) || formData.quantity === '') {
      setClientValidationError('A valid numeric Quantity is required.')
      return
    }
    if (qtyNum <= 0) {
      setClientValidationError('Quantity must be greater than zero.')
      return
    }

    if (!formData.unit) {
      setClientValidationError('Unit is required.')
      return
    }

    const rateNum = Number(formData.rate_per_unit)
    if (isNaN(rateNum) || formData.rate_per_unit === '') {
      setClientValidationError('A valid numeric Rate Per Unit is required.')
      return
    }
    if (rateNum <= 0) {
      setClientValidationError('Rate Per Unit must be greater than zero.')
      return
    }

    if (!formData.supplier) {
      setClientValidationError('Supplier is required.')
      return
    }

    if (!formData.slip_no.trim()) {
      setClientValidationError('Slip No is required.')
      return
    }

    const payload = {
      fuel_date: formData.fuel_date,
      fuel_type: formData.fuel_type,
      quantity: qtyNum,
      unit: formData.unit,
      rate_per_unit: rateNum,
      supplier: formData.supplier,
      slip_no: formData.slip_no.trim(),
      notes: formData.notes.trim(),
    }

    if (!isEdit) {
      payload.asset = Number(formData.asset)
    }

    onSave(payload)
  }

  return (
    <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title>
          <IconifyIcon icon={isEdit ? 'solar:pen-broken' : 'solar:add-circle-broken'} className="me-2" />
          {isEdit ? 'Edit Fuel Log' : 'Create Fuel Log'}
        </Modal.Title>
      </Modal.Header>

      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          {modalErrorMessage && (
            <Alert variant="danger" className="mb-3">
              <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
              {modalErrorMessage}
            </Alert>
          )}

          {clientValidationError && (
            <Alert variant="danger" className="mb-3">
              <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
              {clientValidationError}
            </Alert>
          )}

          <Row className="g-3">
            {/* Asset Choice */}
            <Col md={12}>
              {isEdit ? (
                <Form.Group>
                  <Form.Label>Asset</Form.Label>
                  <Form.Control value={assetDisplayLabel} disabled />
                </Form.Group>
              ) : (
                <UniversalSearchableDropdown
                  label="Asset"
                  required
                  options={assetOptions}
                  value={formData.asset}
                  onChange={(e) => handleChange('asset', e.target.value)}
                  placeholder="Select asset..."
                  showIcon={false}
                  disabled={Boolean(defaultAssetId)}
                />
              )}
            </Col>

            {/* Fuel Date */}
            <Col md={6}>
              <Form.Group>
                <Form.Label>
                  Fuel Date <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="date"
                  max={new Date().toISOString().split('T')[0]}
                  value={formData.fuel_date}
                  onChange={(e) => handleChange('fuel_date', e.target.value)}
                  required
                />
              </Form.Group>
            </Col>

            {/* Fuel Type */}
            <Col md={6}>
              <UniversalSearchableDropdown
                label="Fuel Type"
                required
                options={fuelTypeOptions}
                value={formData.fuel_type}
                onChange={(e) => handleChange('fuel_type', e.target.value)}
                placeholder="Select fuel type..."
                showIcon={false}
              />
            </Col>

            {/* Quantity */}
            <Col md={4}>
              <Form.Group>
                <Form.Label>
                  Quantity <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="number"
                  step="0.001"
                  min="0.001"
                  value={formData.quantity}
                  onChange={(e) => handleChange('quantity', e.target.value)}
                  placeholder="e.g. 12"
                  required
                />
              </Form.Group>
            </Col>

            {/* Fuel Unit */}
            <Col md={4}>
              <UniversalSearchableDropdown
                label="Unit"
                required
                options={fuelUnitOptions}
                value={formData.unit}
                onChange={(e) => handleChange('unit', e.target.value)}
                placeholder="Select unit..."
                showIcon={false}
              />
            </Col>

            {/* Rate Per Unit */}
            <Col md={4}>
              <Form.Group>
                <Form.Label>
                  Rate Per Unit <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="number"
                  step="0.001"
                  min="0.001"
                  value={formData.rate_per_unit}
                  onChange={(e) => handleChange('rate_per_unit', e.target.value)}
                  placeholder="e.g. 2.54"
                  required
                />
              </Form.Group>
            </Col>

            {/* Supplier Choice */}
            <Col md={6}>
              <UniversalSearchableDropdown
                label="Supplier"
                required
                options={supplierOptions}
                value={formData.supplier}
                onChange={(e) => handleChange('supplier', e.target.value)}
                placeholder="Select supplier..."
                showIcon={false}
              />
            </Col>

            {/* Slip No */}
            <Col md={6}>
              <Form.Group>
                <Form.Label>
                  Slip No <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="text"
                  value={formData.slip_no}
                  onChange={(e) => handleChange('slip_no', e.target.value)}
                  placeholder="e.g. 123"
                  required
                />
              </Form.Group>
            </Col>

            {/* Notes */}
            <Col md={12}>
              <Form.Group>
                <Form.Label>Notes</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  value={formData.notes}
                  onChange={(e) => handleChange('notes', e.target.value)}
                  placeholder="Enter remarks or extra details..."
                />
              </Form.Group>
            </Col>
          </Row>
        </Modal.Body>

        <Modal.Footer>
          <Button variant="secondary" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? (
              <>
                <IconifyIcon icon="solar:refresh-broken" className="spinner-border spinner-border-sm me-1" />
                Saving...
              </>
            ) : (
              'Save'
            )}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default AssetFuelLogModal
