'use client'

import { useEffect, useMemo, useState } from 'react'
import { Alert, Button, Col, Form, Modal, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

const EMPTY_FORM = {
  asset: '',
  name: '',
  interval_days: '',
  interval_hours: '',
  last_service_date: '',
  last_service_hour_meter: '',
  active: true,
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

const AssetMaintenancePlanModal = ({
  show,
  assetOptions = [],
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
        name: log.name || '',
        interval_days: log.interval_days !== null && log.interval_days !== undefined ? String(log.interval_days) : '',
        interval_hours: log.interval_hours !== null && log.interval_hours !== undefined ? String(log.interval_hours) : '',
        last_service_date: log.last_service_date || '',
        last_service_hour_meter: log.last_service_hour_meter !== null && log.last_service_hour_meter !== undefined ? String(log.last_service_hour_meter) : '',
        active: log.active ?? true,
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

    if (!formData.name.trim()) {
      setClientValidationError('Plan name is required.')
      return
    }

    if (!formData.interval_days && !formData.interval_hours) {
      setClientValidationError('At least one of Interval Days or Interval Hours must be specified.')
      return
    }

    const payload = {
      name: formData.name.trim(),
      interval_days: formData.interval_days ? parseInt(formData.interval_days, 10) : null,
      interval_hours: formData.interval_hours ? parseInt(formData.interval_hours, 10) : null,
      last_service_date: formData.last_service_date || null,
      last_service_hour_meter: formData.last_service_hour_meter ? parseFloat(formData.last_service_hour_meter) : null,
      active: Boolean(formData.active),
    }

    if (!isEdit) {
      payload.asset = Number(formData.asset)
    }

    onSave(payload)
  }

  const isSubmitDisabled = useMemo(() => {
    if (submitting) return true
    if (!isEdit && !formData.asset) return true
    if (!formData.name.trim()) return true
    if (!formData.interval_days && !formData.interval_hours) return true
    return false
  }, [formData.asset, formData.name, formData.interval_days, formData.interval_hours, submitting, isEdit])

  return (
    <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title>
          <IconifyIcon icon={isEdit ? 'solar:pen-broken' : 'solar:add-circle-broken'} className="me-2" />
          {isEdit ? 'Edit Maintenance Plan' : 'Create Maintenance Plan'}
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
            {/* Asset Selection */}
            <Col md={12}>
              {isEdit || defaultAssetId ? (
                <Form.Group>
                  <Form.Label>Asset</Form.Label>
                  <Form.Control
                    value={
                      isEdit
                        ? assetDisplayLabel
                        : assetOptions.find((a) => String(a.value) === String(defaultAssetId))?.label || defaultAssetId
                    }
                    disabled
                  />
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
                />
              )}
            </Col>

            {/* Plan Name */}
            <Col md={12}>
              <Form.Group>
                <Form.Label>
                  Maintenance Plan Name <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  placeholder="e.g. Komatsu Excavator Service A"
                  required
                />
              </Form.Group>
            </Col>

            {/* Interval Days */}
            <Col md={6}>
              <Form.Group>
                <Form.Label>Interval (Days)</Form.Label>
                <Form.Control
                  type="number"
                  step="1"
                  value={formData.interval_days}
                  onChange={(e) => handleChange('interval_days', e.target.value)}
                  placeholder="e.g. 30"
                />
              </Form.Group>
            </Col>

            {/* Interval Hours */}
            <Col md={6}>
              <Form.Group>
                <Form.Label>Interval (Hours)</Form.Label>
                <Form.Control
                  type="number"
                  step="1"
                  value={formData.interval_hours}
                  onChange={(e) => handleChange('interval_hours', e.target.value)}
                  placeholder="e.g. 250"
                />
              </Form.Group>
            </Col>

            {/* Last Service Date */}
            <Col md={6}>
              <Form.Group>
                <Form.Label>Last Service Date</Form.Label>
                <Form.Control
                  type="date"
                  value={formData.last_service_date}
                  onChange={(e) => handleChange('last_service_date', e.target.value)}
                />
              </Form.Group>
            </Col>

            {/* Last Service Hour Meter */}
            <Col md={6}>
              <Form.Group>
                <Form.Label>Last Service Hour Meter (hrs)</Form.Label>
                <Form.Control
                  type="number"
                  step="0.001"
                  value={formData.last_service_hour_meter}
                  onChange={(e) => handleChange('last_service_hour_meter', e.target.value)}
                  placeholder="e.g. 1500.00"
                />
              </Form.Group>
            </Col>

            {/* Active Switch */}
            <Col md={12}>
              <Form.Group>
                <Form.Check
                  type="switch"
                  id="active-plan-switch"
                  label="Active Plan"
                  checked={formData.active}
                  onChange={(e) => handleChange('active', e.target.checked)}
                />
              </Form.Group>
            </Col>
          </Row>
        </Modal.Body>

        <Modal.Footer>
          <Button variant="secondary" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={isSubmitDisabled}>
            {submitting ? 'Saving...' : 'Save'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default AssetMaintenancePlanModal
