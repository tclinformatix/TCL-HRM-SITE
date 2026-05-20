'use client'

import { useEffect, useMemo, useState } from 'react'
import { Alert, Button, Col, Form, InputGroup, Modal, Row, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import { assetMeterReadingApi } from '../../asset-meter-reading/utils/assetMeterReadingApi'
import { assetFuelLogApi } from '../../asset-fuel-log/utils/assetFuelLogApi'

const EMPTY_FORM = {
  asset: '',
  asset_meter_reading: '',
  asset_fuel_reading: '',
  work_date: '',
  start_time: '',
  end_time: '',
  start_meter: '',
  end_meter: '',
  project: '',
  cost_center: '',
  operator: '',
  work_description: '',
  remarks: '',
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

const formatTimeToHMS = (timeStr) => {
  if (!timeStr) return ''
  if (timeStr.length === 5) return `${timeStr}:00`
  return timeStr
}

const calculateLiveRunHours = (startTime, endTime) => {
  if (!startTime || !endTime) return null
  try {
    const [startH, startM, startS = 0] = startTime.split(':').map(Number)
    const [endH, endM, endS = 0] = endTime.split(':').map(Number)
    
    let startMin = startH * 60 + startM + startS / 60
    let endMin = endH * 60 + endM + endS / 60
    
    if (endMin <= startMin) {
      // Treat as next day (add 24 hours)
      endMin += 24 * 60
    }
    
    const diffMinutes = endMin - startMin
    const totalSeconds = Math.round(diffMinutes * 60)
    const hours = Math.floor(totalSeconds / 3600)
    const minutes = Math.floor((totalSeconds % 3600) / 60)
    const seconds = totalSeconds % 60
    
    const pad = (num) => String(num).padStart(2, '0')
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
  } catch (e) {
    return null
  }
}

const AssetWorkLogModal = ({
  show,
  company = '',
  assetOptions = [],
  projectOptions = [],
  costCenterOptions = [],
  operatorOptions = [],
  log = null, // if passed, we are editing
  formData,
  setFormData,
  onHide,
  onSave,
  submitting,
  error,
  onTriggerCreateMeterReading,
  onTriggerCreateFuelLog,
  refreshTrigger = 0, // to force reload options after child creations
}) => {
  const [clientValidationError, setClientValidationError] = useState('')

  // Option states loaded dynamically per chosen asset
  const [meterReadings, setMeterReadings] = useState([])
  const [fuelReadings, setFuelReadings] = useState([])
  const [loadingOptions, setLoadingOptions] = useState(false)

  const isEdit = Boolean(log)

  // Load dropdown lists when asset changes or refresh triggers
  const selectedAsset = formData?.asset
  useEffect(() => {
    if (!show || !company || !selectedAsset) {
      setMeterReadings([])
      setFuelReadings([])
      return
    }

    ;(async () => {
      setLoadingOptions(true)
      try {
        // Fetch up to 100 recent meter logs for the selected asset
        const metersData = await assetMeterReadingApi.get(company, 100, 1, { asset_id: selectedAsset })
        setMeterReadings(metersData.results || [])

        // Fetch up to 100 recent fuel logs for the selected asset
        const fuelsData = await assetFuelLogApi.get(company, 100, 1, { asset_id: selectedAsset })
        setFuelReadings(fuelsData.results || [])
      } catch (err) {
        console.error('Failed to load asset specifics', err)
      } finally {
        setLoadingOptions(false)
      }
    })()
  }, [show, company, selectedAsset, refreshTrigger])

  useEffect(() => {
    if (!show) return
    if (log) {
      setFormData({
        asset: String(log.asset || ''),
        asset_meter_reading: String(log.asset_meter_reading || ''),
        asset_fuel_reading: String(log.asset_fuel_reading || ''),
        work_date: log.work_date || '',
        start_time: log.start_time || '',
        end_time: log.end_time || '',
        start_meter: String(log.start_meter || ''),
        end_meter: String(log.end_meter || ''),
        project: log.project ? String(log.project) : '',
        cost_center: log.cost_center ? String(log.cost_center) : '',
        operator: log.operator ? String(log.operator) : '',
        work_description: log.work_description || '',
        remarks: log.remarks || '',
      })
    }
    setClientValidationError('')
  }, [show, log])

  const modalErrorMessage = useMemo(() => toAlertErrorMessage(error), [error])

  const assetDisplayLabel = useMemo(() => {
    if (!log) return ''
    const assetObj = assetOptions.find((item) => String(item.value) === String(log.asset))
    const code = log.asset_code || assetObj?.asset_code || ''
    const name = assetObj?.name || ''
    if (code && name) return `${name} (${code})`
    return code || name || `Asset ID: ${log.asset}`
  }, [log, assetOptions])

  const liveRunHours = useMemo(() => {
    return calculateLiveRunHours(formData.start_time, formData.end_time)
  }, [formData.start_time, formData.end_time])

  const meterWarning = useMemo(() => {
    if (formData.start_meter !== '' && formData.end_meter !== '') {
      const startNum = Number(formData.start_meter)
      const endNum = Number(formData.end_meter)
      if (!isNaN(startNum) && !isNaN(endNum) && endNum < startNum) {
        return 'Warning: End Meter is less than Start Meter.'
      }
    }
    return null
  }, [formData.start_meter, formData.end_meter])

  const isSubmitDisabled = useMemo(() => {
    if (submitting) return true
    if (!isEdit && !formData.asset) return true
    if (!formData.asset_meter_reading || !formData.asset_fuel_reading || !formData.work_date) return true
    return false
  }, [formData.asset, formData.asset_meter_reading, formData.asset_fuel_reading, formData.work_date, submitting, isEdit])

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  // Pre-select recently created reading
  useEffect(() => {
    if (meterReadings.length > 0 && !formData.asset_meter_reading && !isEdit) {
      setFormData((prev) => ({ ...prev, asset_meter_reading: String(meterReadings[0].id) }))
    }
  }, [meterReadings, formData.asset_meter_reading, isEdit])

  // Pre-select recently created fuel log
  useEffect(() => {
    if (fuelReadings.length > 0 && !formData.asset_fuel_reading && !isEdit) {
      setFormData((prev) => ({ ...prev, asset_fuel_reading: String(fuelReadings[0].id) }))
    }
  }, [fuelReadings, formData.asset_fuel_reading, isEdit])

  const handleSubmit = (e) => {
    e.preventDefault()
    setClientValidationError('')

    if (!isEdit && !formData.asset) {
      setClientValidationError('Asset is required.')
      return
    }

    if (!formData.asset_meter_reading) {
      setClientValidationError('Asset Meter Reading is required. Create one first if none exists.')
      return
    }

    if (!formData.asset_fuel_reading) {
      setClientValidationError('Asset Fuel Reading is required. Create one first if none exists.')
      return
    }

    if (!formData.work_date) {
      setClientValidationError('Work Date is required.')
      return
    }

    if (!formData.start_time) {
      setClientValidationError('Start Time is required.')
      return
    }

    if (!formData.end_time) {
      setClientValidationError('End Time is required.')
      return
    }

    const startNum = Number(formData.start_meter)
    if (isNaN(startNum) || formData.start_meter === '') {
      setClientValidationError('A valid numeric Start Meter value is required.')
      return
    }

    const endNum = Number(formData.end_meter)
    if (isNaN(endNum) || formData.end_meter === '') {
      setClientValidationError('A valid numeric End Meter value is required.')
      return
    }

    if (!formData.work_description.trim()) {
      setClientValidationError('Work Description is required.')
      return
    }

    const payload = {
      asset_meter_reading: Number(formData.asset_meter_reading),
      asset_fuel_reading: Number(formData.asset_fuel_reading),
      work_date: formData.work_date,
      start_time: formatTimeToHMS(formData.start_time),
      end_time: formatTimeToHMS(formData.end_time),
      start_meter: startNum,
      end_meter: endNum,
      project: formData.project ? String(formData.project) : null,
      cost_center: formData.cost_center ? String(formData.cost_center) : null,
      operator: formData.operator ? String(formData.operator) : null,
      work_description: formData.work_description.trim(),
      remarks: formData.remarks.trim(),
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
          {isEdit ? 'Edit Work Log' : 'Create Work Log'}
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
                />
              )}
            </Col>

            {/* Meter Reading Option */}
            <Col md={6}>
              <Form.Group>
                <Form.Label className="d-flex align-items-center justify-content-between">
                  <span>
                    Asset Meter Reading <span className="text-danger">*</span>
                  </span>
                  {!isEdit && selectedAsset && (
                    <Button
                      variant="link"
                      className="p-0 fs-12 text-primary text-decoration-none fw-semibold"
                      onClick={() => onTriggerCreateMeterReading(selectedAsset)}
                    >
                      <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                      Add New
                    </Button>
                  )}
                </Form.Label>
                <InputGroup>
                  <Form.Select
                    value={formData.asset_meter_reading}
                    onChange={(e) => handleChange('asset_meter_reading', e.target.value)}
                    required
                    disabled={loadingOptions || !selectedAsset}
                  >
                    <option value="">
                      {loadingOptions
                        ? 'Loading readings...'
                        : !selectedAsset
                        ? 'Select asset first...'
                        : meterReadings.length === 0
                        ? 'No readings found. Create one!'
                        : 'Select meter reading...'}
                    </option>
                    {meterReadings.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.reading_value} ({item.meter_type}) -{' '}
                        {new Date(item.reading_at || '').toLocaleDateString('en-GB')}
                      </option>
                    ))}
                  </Form.Select>
                  {loadingOptions && (
                    <InputGroup.Text>
                      <Spinner animation="border" size="sm" />
                    </InputGroup.Text>
                  )}
                </InputGroup>
              </Form.Group>
            </Col>

            {/* Fuel Reading Option */}
            <Col md={6}>
              <Form.Group>
                <Form.Label className="d-flex align-items-center justify-content-between">
                  <span>
                    Asset Fuel Reading <span className="text-danger">*</span>
                  </span>
                  {!isEdit && selectedAsset && (
                    <Button
                      variant="link"
                      className="p-0 fs-12 text-primary text-decoration-none fw-semibold"
                      onClick={() => onTriggerCreateFuelLog(selectedAsset)}
                    >
                      <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                      Add New
                    </Button>
                  )}
                </Form.Label>
                <InputGroup>
                  <Form.Select
                    value={formData.asset_fuel_reading}
                    onChange={(e) => handleChange('asset_fuel_reading', e.target.value)}
                    required
                    disabled={loadingOptions || !selectedAsset}
                  >
                    <option value="">
                      {loadingOptions
                        ? 'Loading logs...'
                        : !selectedAsset
                        ? 'Select asset first...'
                        : fuelReadings.length === 0
                        ? 'No fuel logs found. Create one!'
                        : 'Select fuel log...'}
                    </option>
                    {fuelReadings.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.quantity} {item.unit} - {item.fuel_date}
                      </option>
                    ))}
                  </Form.Select>
                  {loadingOptions && (
                    <InputGroup.Text>
                      <Spinner animation="border" size="sm" />
                    </InputGroup.Text>
                  )}
                </InputGroup>
              </Form.Group>
            </Col>

            {/* Work Date */}
            <Col md={4}>
              <Form.Group>
                <Form.Label>
                  Work Date <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="date"
                  max={new Date().toISOString().split('T')[0]}
                  value={formData.work_date}
                  onChange={(e) => handleChange('work_date', e.target.value)}
                  required
                />
              </Form.Group>
            </Col>

            {/* Start Time */}
            <Col md={4}>
              <Form.Group>
                <Form.Label>
                  Start Time <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="time"
                  step="1"
                  value={formData.start_time}
                  onChange={(e) => handleChange('start_time', e.target.value)}
                  required
                />
              </Form.Group>
            </Col>

            {/* End Time */}
            <Col md={4}>
              <Form.Group>
                <Form.Label>
                  End Time <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="time"
                  step="1"
                  value={formData.end_time}
                  onChange={(e) => handleChange('end_time', e.target.value)}
                  required
                />
              </Form.Group>
            </Col>

            {liveRunHours !== null && (
              <Col md={12} className="mt-1">
                <div className="alert alert-info py-1 px-2 mb-0 d-flex align-items-center justify-content-between rounded-1 fs-12">
                  <span className="d-flex align-items-center gap-1 text-info fw-semibold">
                    <IconifyIcon icon="solar:info-circle-broken" className="fs-14" />
                    Preview Run Hours (Computed)
                  </span>
                  <span className="font-monospace fw-bold text-info fs-13">
                    {liveRunHours}
                  </span>
                </div>
              </Col>
            )}

            {/* Start Meter */}
            <Col md={6}>
              <Form.Group>
                <Form.Label>
                  Start Meter <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="number"
                  step="0.001"
                  value={formData.start_meter}
                  onChange={(e) => handleChange('start_meter', e.target.value)}
                  placeholder="e.g. 12"
                  required
                />
              </Form.Group>
            </Col>

            {/* End Meter */}
            <Col md={6}>
              <Form.Group>
                <Form.Label>
                  End Meter <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="number"
                  step="0.001"
                  value={formData.end_meter}
                  onChange={(e) => handleChange('end_meter', e.target.value)}
                  placeholder="e.g. 50"
                  required
                />
              </Form.Group>
            </Col>

            {meterWarning && (
              <Col md={12} className="mt-1">
                <div className="alert alert-warning py-1 px-2 mb-0 d-flex align-items-center gap-1 rounded-1 fs-12 text-warning fw-semibold">
                  <IconifyIcon icon="solar:danger-triangle-broken" className="fs-14" />
                  {meterWarning}
                </div>
              </Col>
            )}

            {/* Project Selection */}
            <Col md={4}>
              <UniversalSearchableDropdown
                label="Project"
                options={projectOptions}
                value={formData.project}
                onChange={(e) => handleChange('project', e.target.value)}
                placeholder="Select project..."
                showIcon={false}
              />
            </Col>

            {/* Cost Center Selection */}
            <Col md={4}>
              <UniversalSearchableDropdown
                label="Cost Center"
                options={costCenterOptions}
                value={formData.cost_center}
                onChange={(e) => handleChange('cost_center', e.target.value)}
                placeholder="Select cost center..."
                showIcon={false}
              />
            </Col>

            {/* Operator Selection */}
            <Col md={4}>
              <UniversalSearchableDropdown
                label="Operator"
                options={operatorOptions}
                value={formData.operator}
                onChange={(e) => handleChange('operator', e.target.value)}
                placeholder="Select operator..."
                showIcon={false}
              />
            </Col>

            {/* Work Description */}
            <Col md={12}>
              <Form.Group>
                <Form.Label>
                  Work Description <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={formData.work_description}
                  onChange={(e) => handleChange('work_description', e.target.value)}
                  placeholder="Enter work descriptions..."
                  required
                />
              </Form.Group>
            </Col>

            {/* Remarks */}
            <Col md={12}>
              <Form.Group>
                <Form.Label>Remarks</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={formData.remarks}
                  onChange={(e) => handleChange('remarks', e.target.value)}
                  placeholder="Enter remarks..."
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
            {submitting ? (
              <>
                <Spinner animation="border" size="sm" className="me-1" />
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

export default AssetWorkLogModal
