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

  // 6. Live Service Date Warning calculation
  const serviceDateWarning = useMemo(() => {
    if (!formData.last_service_date) return ''
    try {
      const selectedDate = new Date(formData.last_service_date)
      const today = new Date()
      selectedDate.setHours(0, 0, 0, 0)
      today.setHours(0, 0, 0, 0)
      if (selectedDate > today) {
        return 'Service date in future.'
      }
    } catch {}
    return ''
  }, [formData.last_service_date])

  const handleSubmit = (e) => {
    e.preventDefault()
    setClientValidationError('')

    // 5. Asset is required
    if (!isEdit && !formData.asset) {
      setClientValidationError('Asset is required.')
      return
    }

    // 4. Name: Non-empty, max 150 chars
    if (!formData.name.trim() || formData.name.trim().length > 150) {
      setClientValidationError('Plan name is required and must be ≤ 150 characters.')
      return
    }

    // 1. Interval XOR: Either interval_days OR interval_hours, not both, not neither
    const hasDays = formData.interval_days !== '' && formData.interval_days !== null && formData.interval_days !== undefined
    const hasHours = formData.interval_hours !== '' && formData.interval_hours !== null && formData.interval_hours !== undefined
    if ((hasDays && hasHours) || (!hasDays && !hasHours)) {
      setClientValidationError('Provide either interval days or interval hours, but not both.')
      return
    }

    // 2. interval_days: Positive integer > 0 (if provided)
    if (hasDays) {
      const daysVal = Number(formData.interval_days)
      if (isNaN(daysVal) || daysVal <= 0 || !Number.isInteger(daysVal)) {
        setClientValidationError('Must be greater than 0.')
        return
      }
    }

    // 3. interval_hours: Decimal > 0 (if provided)
    if (hasHours) {
      const hoursVal = Number(formData.interval_hours)
      if (isNaN(hoursVal) || hoursVal <= 0) {
        setClientValidationError('Must be greater than 0.')
        return
      }
    }

    // 6. last_service_date validation
    if (formData.last_service_date) {
      const selectedDate = new Date(formData.last_service_date)
      if (isNaN(selectedDate.getTime())) {
        setClientValidationError('Invalid date format.')
        return
      }
    }

    // 7. last_service_hour_meter: Valid decimal >= 0 (if provided)
    if (formData.last_service_hour_meter !== '' && formData.last_service_hour_meter !== null && formData.last_service_hour_meter !== undefined) {
      const meterVal = Number(formData.last_service_hour_meter)
      if (isNaN(meterVal) || meterVal < 0) {
        setClientValidationError('Must be a valid number ≥ 0.')
        return
      }
    }

    const payload = {
      name: formData.name.trim(),
      interval_days: hasDays ? parseInt(formData.interval_days, 10) : null,
      interval_hours: hasHours ? parseFloat(formData.interval_hours) : null,
      last_service_date: formData.last_service_date || null,
      last_service_hour_meter: formData.last_service_hour_meter !== '' ? parseFloat(formData.last_service_hour_meter) : null,
      active: Boolean(formData.active),
    }

    if (!isEdit) {
      payload.asset = Number(formData.asset)
    }

    onSave(payload)
  }

  const isSubmitDisabled = useMemo(() => {
    return Boolean(submitting)
  }, [submitting])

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
                  maxLength={160}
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
                  disabled={formData.interval_hours !== '' && formData.interval_hours !== null && formData.interval_hours !== undefined}
                />
              </Form.Group>
            </Col>

            {/* Interval Hours */}
            <Col md={6}>
              <Form.Group>
                <Form.Label>Interval (Hours)</Form.Label>
                <Form.Control
                  type="number"
                  step="0.01"
                  value={formData.interval_hours}
                  onChange={(e) => handleChange('interval_hours', e.target.value)}
                  placeholder="e.g. 250.00"
                  disabled={formData.interval_days !== '' && formData.interval_days !== null && formData.interval_days !== undefined}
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
                {serviceDateWarning && (
                  <div className="text-warning fs-12 mt-1 fw-medium d-flex align-items-center">
                    <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                    {serviceDateWarning}
                  </div>
                )}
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
