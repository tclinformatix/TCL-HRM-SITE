'use client'

import { useEffect, useMemo, useState } from 'react'
import { Col, Form, Modal, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'

const EMPTY_FORM = {
  asset: '',
  meter_type: 'HOUR_METER',
  reading_value: '',
  source_note: '',
}



const AssetMeterReadingModal = ({
  show,
  companyName = '',
  assetOptions = [],
  assetDropdown = {},
  meterTypeOptions = [],
  reading = null, // if passed, we are editing
  defaultAssetId = '',
  onHide,
  onSave,
  submitting,
}) => {
  const [formData, setFormData] = useState(EMPTY_FORM)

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
  }, [show, reading, defaultAssetId])

  const assetDisplayLabel = useMemo(() => {
    if (!reading) return ''
    const assetObj = assetOptions.find((item) => String(item.value) === String(reading.asset))
    return assetObj?.label || reading.asset_code || `Asset ID: ${reading.asset}`
  }, [reading, assetOptions])

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()

    if (!isEdit && !formData.asset) {
      showToast('Asset is required.', 'danger')
      return
    }

    if (!formData.meter_type) {
      showToast('Meter Type is required.', 'danger')
      return
    }

    const readingNum = Number(formData.reading_value)
    if (isNaN(readingNum) || formData.reading_value === '') {
      showToast('A valid numeric Reading Value is required.', 'danger')
      return
    }

    if (readingNum < 0) {
      showToast('Reading Value cannot be negative.', 'danger')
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
                  {...assetDropdown}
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
          <AppButton variant="secondary" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton variant="primary" type="submit" disabled={submitting}>
            {submitting ? (
              <>
                <IconifyIcon icon="solar:refresh-broken" className="spinner-border spinner-border-sm" />
                Saving...
              </>
            ) : (
              'Save'
            )}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default AssetMeterReadingModal
