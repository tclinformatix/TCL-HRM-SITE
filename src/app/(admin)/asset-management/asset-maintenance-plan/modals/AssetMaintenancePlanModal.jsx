'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useEffect, useMemo, useState } from 'react'
import { Col, Form, Modal, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'

const EMPTY_FORM = {
  asset: '',
  name: '',
  interval_days: '',
  interval_hours: '',
  last_service_date: '',
  last_service_hour_meter: '',
  active: true,
}

const AssetMaintenancePlanModal = ({
  show,
  assetOptions = [],
  assetDropdown = {},
  log = null, // if passed, we are editing
  defaultAssetId = '',
  onHide,
  onSave,
  submitting,
}) => {
  const [formData, setFormData] = useState(EMPTY_FORM)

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
        last_service_hour_meter:
          log.last_service_hour_meter !== null && log.last_service_hour_meter !== undefined ? String(log.last_service_hour_meter) : '',
        active: log.active ?? true,
      })
    } else {
      setFormData({
        ...EMPTY_FORM,
        asset: defaultAssetId ? String(defaultAssetId) : '',
      })
    }
  }, [show, log, defaultAssetId])

  const assetDisplayLabel = useMemo(() => {
    if (!log) return ''
    const assetObj = assetOptions.find((item) => String(item.value) === String(log.asset))
    return assetObj?.label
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
    } catch {}
    return ''
  }, [formData.last_service_date])

  const handleSubmit = (e) => {
    e.preventDefault()

    // 5. Asset is required
    if (!isEdit && !formData.asset) {
      showToast('Asset is required.', 'danger')
      return
    }

    // 4. Name: Non-empty, max 150 chars
    if (!formData.name.trim() || formData.name.trim().length > 150) {
      showToast('Plan name is required and must be ≤ 150 characters.', 'danger')
      return
    }

    // 1. Interval XOR: Either interval_days OR interval_hours, not both, not neither
    const hasDays = formData.interval_days !== '' && formData.interval_days !== null && formData.interval_days !== undefined
    const hasHours = formData.interval_hours !== '' && formData.interval_hours !== null && formData.interval_hours !== undefined
    if ((hasDays && hasHours) || (!hasDays && !hasHours)) {
      showToast('Provide either interval days or interval hours, but not both.', 'danger')
      return
    }

    // 2. interval_days: Positive integer > 0 (if provided)
    if (hasDays) {
      const daysVal = Number(formData.interval_days)
      if (isNaN(daysVal) || daysVal <= 0 || !Number.isInteger(daysVal)) {
        showToast('Must be greater than 0.', 'danger')
        return
      }
    }

    // 3. interval_hours: Decimal > 0 (if provided)
    if (hasHours) {
      const hoursVal = Number(formData.interval_hours)
      if (isNaN(hoursVal) || hoursVal <= 0) {
        showToast('Must be greater than 0.', 'danger')
        return
      }
    }

    // 6. last_service_date validation
    if (formData.last_service_date) {
      const selectedDate = new Date(formData.last_service_date)
      if (isNaN(selectedDate.getTime())) {
        showToast('Invalid date format.', 'danger')
        return
      }
    }

    // 7. last_service_hour_meter: Valid decimal >= 0 (if provided)
    if (formData.last_service_hour_meter !== '' && formData.last_service_hour_meter !== null && formData.last_service_hour_meter !== undefined) {
      const meterVal = Number(formData.last_service_hour_meter)
      if (isNaN(meterVal) || meterVal < 0) {
        showToast('Must be a valid number ≥ 0.', 'danger')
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
          <Row className="g-3">
            {/* Asset Selection */}
            <Col md={12}>
              {isEdit || defaultAssetId ? (
                <Form.Group>
                  <Form.Label>Asset</Form.Label>
                  <Form.Control
                    value={isEdit ? assetDisplayLabel : assetOptions.find((a) => String(a.value) === String(defaultAssetId))?.label || defaultAssetId}
                    disabled
                  />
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
                <UniversalDatePicker type="date" value={formData.last_service_date} onChange={(e) => handleChange('last_service_date', e.target.value)} />
                {serviceDateWarning && (
                  <div className="text-warning fs-12 mt-1 fw-medium d-flex align-items-center">
                    <IconifyIcon icon="solar:info-circle-broken" className="" />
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
          <AppButton variant="secondary" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton variant="primary" type="submit" disabled={isSubmitDisabled}>
            {submitting ? 'Saving...' : 'Save'}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default AssetMaintenancePlanModal
