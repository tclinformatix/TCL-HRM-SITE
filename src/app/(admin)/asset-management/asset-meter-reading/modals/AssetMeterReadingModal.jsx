'use client'

import { useEffect, useMemo, useState } from 'react'
import { Alert, Button, Col, Form, Modal, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

const EMPTY_FORM = {
  asset: '',
  meter_type: 'HOUR_METER',
  reading_value: '',
  source_note: '',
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

const AssetMeterReadingModal = ({
  show,
  companyName = '',
  assetOptions = [],
  meterTypeOptions = [],
  reading = null, // if passed, we are editing
  defaultAssetId = '',
  onHide,
  onSave,
  submitting,
  error,
}) => {
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [clientValidationError, setClientValidationError] = useState('')

  const isEdit = Boolean(reading)

  useEffect(() => {
    if (!show) return
    if (reading) {
      setFormData({
        asset: String(reading.asset || ''),
        meter_type: reading.meter_type || 'HOUR_METER',
        reading_value: String(reading.reading_value || ''),
        source_note: reading.source_note || '',
      })
    } else {
      setFormData({
        ...EMPTY_FORM,
        asset: defaultAssetId ? String(defaultAssetId) : '',
      })
    }
    setClientValidationError('')
  }, [show, reading, defaultAssetId])

  const modalErrorMessage = useMemo(() => toAlertErrorMessage(error), [error])

  const assetDisplayLabel = useMemo(() => {
    if (!reading) return ''
    const assetObj = assetOptions.find((item) => String(item.value) === String(reading.asset))
    const code = reading.asset_code || assetObj?.asset_code || ''
    const name = assetObj?.name || ''
    if (code && name) return `${name} (${code})`
    return code || name || `Asset ID: ${reading.asset}`
  }, [reading, assetOptions])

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

    if (!formData.meter_type) {
      setClientValidationError('Meter Type is required.')
      return
    }

    const readingNum = Number(formData.reading_value)
    if (isNaN(readingNum) || formData.reading_value === '') {
      setClientValidationError('A valid numeric Reading Value is required.')
      return
    }

    if (readingNum < 0) {
      setClientValidationError('Reading Value cannot be negative.')
      return
    }

    const payload = {
      meter_type: formData.meter_type,
      reading_value: readingNum,
      source_note: formData.source_note.trim(),
    }

    if (!isEdit) {
      payload.asset = Number(formData.asset)
    }

    onSave(payload)
  }

  return (
    <Modal show={show} onHide={onHide} size="md" centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title>
          <IconifyIcon icon={isEdit ? 'solar:pen-broken' : 'solar:add-circle-broken'} className="me-2" />
          {isEdit ? 'Edit Meter Reading' : 'Create Meter Reading'}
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
            {/* Asset choice / display */}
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

            {/* Meter Type selection */}
            <Col md={6}>
              <UniversalSearchableDropdown
                label="Meter Type"
                required
                options={meterTypeOptions}
                value={formData.meter_type}
                onChange={(e) => handleChange('meter_type', e.target.value)}
                placeholder="Select meter type..."
                showIcon={false}
              />
            </Col>

            {/* Reading Value input */}
            <Col md={6}>
              <Form.Group>
                <Form.Label>
                  Reading Value <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="number"
                  step="0.001"
                  min="0"
                  value={formData.reading_value}
                  onChange={(e) => handleChange('reading_value', e.target.value)}
                  placeholder="e.g. 3.987 or 89"
                  required
                />
              </Form.Group>
            </Col>

            {/* Source Note textarea */}
            <Col md={12}>
              <Form.Group>
                <Form.Label>Source Note</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  value={formData.source_note}
                  onChange={(e) => handleChange('source_note', e.target.value)}
                  placeholder="Enter source notes or remarks..."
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

export default AssetMeterReadingModal
