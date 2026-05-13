'use client'

import { useState, useEffect } from 'react'
import { Modal, Button, Form, Alert, Row, Col, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useTimedState from '@/hooks/useTimedState'
import { assetCategoryApi } from '../utils/assetCategoryApi'

// ─── Fallback map used when utils haven't loaded yet ─────────────────────────
const FALLBACK_METHODS = {
  STRAIGHT_LINE: 'Straight Line',
  REDUCING_BALANCE: 'Reducing Balance',
  FIXED_PERCENTAGE: 'Fixed Percentage on Original Cost',
  UNITS_OF_PRODUCTION: 'Units of Production',
}

const FALLBACK_CONVENTIONS = {
  FULL_MONTH: 'Full Month',
  HALF_MONTH: 'Half Month',
  DAILY_PRORATA: 'Daily Pro-Rata',
}

const EMPTY_FORM = {
  name: '',
  description: '',
  default_is_depreciable: true,
  default_depreciation_method: 'STRAIGHT_LINE',
  default_useful_life_months: 60,
  default_residual_percent: 10,
  default_depreciation_rate: '',
  default_convention: 'FULL_MONTH',
}

// ─────────────────────────────────────────────────────────────────────────────
const AssetCategoryModal = ({
  show,
  mode, // 'create' | 'edit' | 'view'
  item, // row from list (has id, name, code_prefix, depreciation_method)
  onHide,
  onSave,
  submitting,
  error,
  depreciationMethods = {}, // { STRAIGHT_LINE: 'Straight Line', … }
  conventionChoices = {}, // { FULL_MONTH: 'Full Month', … }
  company, // company id (required for create)
}) => {
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useTimedState('')

  const methods = Object.keys(depreciationMethods).length > 0 ? depreciationMethods : FALLBACK_METHODS
  const conventions = Object.keys(conventionChoices).length > 0 ? conventionChoices : FALLBACK_CONVENTIONS

  // ── Seed form on open ─────────────────────────────────────────────────────
  useEffect(() => {
    if (!show) {
      setLoadError('')
      return
    }

    if (mode === 'create') {
      setFormData(EMPTY_FORM)
      setLoadError('')
      return
    }

    if (item?.id) loadDetails(item.id)
  }, [show, mode, item]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Clear rate if method changes to one that doesn't require it ───────────
  useEffect(() => {
    if (!isRateRequired && formData.default_depreciation_rate !== '') {
      set('default_depreciation_rate', '')
    }
  }, [formData.default_depreciation_method]) // eslint-disable-line react-hooks/exhaustive-deps

  const loadDetails = async (id) => {
    setLoading(true)
    setLoadError('')
    try {
      const data = await assetCategoryApi.getById(id)
      setFormData({
        name: data.name ?? '',
        description: data.description ?? '',
        default_is_depreciable: data.default_is_depreciable ?? true,
        default_depreciation_method: data.default_depreciation_method || 'STRAIGHT_LINE',
        default_useful_life_months: data.default_useful_life_months ?? 60,
        default_residual_percent: data.default_residual_percent ?? 10,
        default_depreciation_rate: data.default_depreciation_rate ?? '',
        default_convention: data.default_convention || 'FULL_MONTH',
      })
    } catch (err) {
      setLoadError(err.message || 'Failed to load category details.')
    } finally {
      setLoading(false)
    }
  }

  const set = (key, val) => setFormData((f) => ({ ...f, [key]: val }))

  const handleSubmit = (e) => {
    e.preventDefault()
    const payload = {
      name: formData.name.trim(),
      description: formData.description.trim(),
      default_is_depreciable: formData.default_is_depreciable,
      default_depreciation_method: formData.default_depreciation_method,
      default_convention: formData.default_convention,
    }
    if (formData.default_useful_life_months !== '') payload.default_useful_life_months = Number(formData.default_useful_life_months)
    if (formData.default_residual_percent !== '') payload.default_residual_percent = Number(formData.default_residual_percent)
    const isRateRequired = formData.default_depreciation_method === 'REDUCING_BALANCE' || formData.default_depreciation_method === 'FIXED_PERCENTAGE'
    if (isRateRequired && formData.default_depreciation_rate !== '') {
      payload.default_depreciation_rate = Number(formData.default_depreciation_rate)
    } else {
      payload.default_depreciation_rate = null
    }
    if (mode === 'create') payload.company = company
    onSave(payload)
  }

  const isView = mode === 'view'
  const isEdit = mode === 'edit'
  const isCreate = mode === 'create'
  const isRateRequired = formData.default_depreciation_method === 'REDUCING_BALANCE' || formData.default_depreciation_method === 'FIXED_PERCENTAGE'

  const TITLE = {
    create: { icon: 'solar:add-circle-broken', label: 'Create Asset Category' },
    edit: { icon: 'solar:pen-2-broken', label: 'Edit Asset Category' },
    view: { icon: 'solar:eye-broken', label: 'View Asset Category' },
  }
  const { icon, label } = TITLE[mode] ?? TITLE.view

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title>
          <IconifyIcon icon={icon} className="me-2" />
          {label}
        </Modal.Title>
      </Modal.Header>

      {/* Loading state */}
      {loading && (
        <Modal.Body className="text-center py-5">
          <Spinner animation="border" variant="primary" />
          <p className="mt-3 text-muted">Loading details…</p>
        </Modal.Body>
      )}

      {/* Load error */}
      {!loading && loadError && (
        <Modal.Body>
          <Alert variant="danger">
            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
            {loadError}
          </Alert>
        </Modal.Body>
      )}

      {/* Form */}
      {!loading && !loadError && (
        <Form onSubmit={handleSubmit}>
          <Modal.Body>
            {error && (
              <Alert variant="danger" className="mb-3">
                <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                {error}
              </Alert>
            )}

            <Row className="g-3">
              {/* Code Prefix — view / edit only (auto-generated) */}
              {!isCreate && item?.code_prefix && (
                <Col md={6}>
                  <Form.Group>
                    <Form.Label>Code Prefix</Form.Label>
                    <Form.Control value={item.code_prefix} disabled />
                    <Form.Text className="text-muted">Auto-generated, cannot be changed.</Form.Text>
                  </Form.Group>
                </Col>
              )}

              {/* Name */}
              <Col md={isCreate ? 12 : 6}>
                <Form.Group>
                  <Form.Label>Name {!isView && <span className="text-danger">*</span>}</Form.Label>
                  <Form.Control
                    value={formData.name}
                    onChange={(e) => set('name', e.target.value)}
                    placeholder="e.g. Heavy Equipment"
                    required={!isView}
                    disabled={isView}
                  />
                </Form.Group>
              </Col>

              {/* Description */}
              <Col md={12}>
                <Form.Group>
                  <Form.Label>Description</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    value={formData.description}
                    onChange={(e) => set('description', e.target.value)}
                    placeholder="Optional description"
                    disabled={isView}
                  />
                </Form.Group>
              </Col>

              {/* Is Depreciable */}
              <Col md={12}>
                <Form.Check
                  type="switch"
                  id="default-is-depreciable"
                  label="Default Is Depreciable"
                  checked={formData.default_is_depreciable}
                  onChange={(e) => set('default_is_depreciable', e.target.checked)}
                  disabled={isView}
                />
              </Col>

              {/* Default Useful Life */}
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Default Useful Life (months)</Form.Label>
                  <Form.Control
                    type="number"
                    min={1}
                    value={formData.default_useful_life_months}
                    onChange={(e) => set('default_useful_life_months', e.target.value)}
                    placeholder="e.g. 60"
                    disabled={isView}
                  />
                </Form.Group>
              </Col>

              {/* Default Residual Percent */}
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Default Residual Percent (%)</Form.Label>
                  <Form.Control
                    type="number"
                    min={0}
                    max={100}
                    step="0.01"
                    value={formData.default_residual_percent}
                    onChange={(e) => set('default_residual_percent', e.target.value)}
                    placeholder="e.g. 10"
                    disabled={isView}
                    required={!isView}
                  />
                </Form.Group>
              </Col>

              {/* Depreciation Method */}
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Depreciation Method</Form.Label>
                  {isView ? (
                    <Form.Control value={methods[formData.default_depreciation_method] ?? formData.default_depreciation_method ?? '—'} disabled />
                  ) : (
                    <Form.Select
                      value={formData.default_depreciation_method}
                      onChange={(e) => set('default_depreciation_method', e.target.value)}
                    >
                      {Object.entries(methods).map(([key, display]) => (
                        <option key={key} value={key}>
                          {display}
                        </option>
                      ))}
                    </Form.Select>
                  )}
                </Form.Group>
              </Col>

              {/* Depreciation Rate */}
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Depreciation Rate (%)</Form.Label>
                  <Form.Control
                    type="number"
                    min={0}
                    step="0.01"
                    value={formData.default_depreciation_rate}
                    onChange={(e) => set('default_depreciation_rate', e.target.value)}
                    placeholder={isRateRequired ? "e.g. 10" : "N/A"}
                    disabled={isView || !isRateRequired}
                    required={!isView && isRateRequired}
                  />
                </Form.Group>
              </Col>

              {/* Default Convention */}
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Default Convention</Form.Label>
                  {isView ? (
                    <Form.Control value={conventions[formData.default_convention] ?? formData.default_convention ?? '—'} disabled />
                  ) : (
                    <Form.Select value={formData.default_convention} onChange={(e) => set('default_convention', e.target.value)}>
                      {Object.entries(conventions).map(([key, display]) => (
                        <option key={key} value={key}>
                          {display}
                        </option>
                      ))}
                    </Form.Select>
                  )}
                </Form.Group>
              </Col>
            </Row>

            {isCreate && (
              <Alert variant="info" className="mb-0 mt-3">
                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                <small>
                  <strong>Note:</strong> Category code prefix is auto-generated by the system.
                </small>
              </Alert>
            )}
          </Modal.Body>

          <Modal.Footer>
            <Button variant="secondary" onClick={onHide} disabled={submitting}>
              {isView ? 'Close' : 'Cancel'}
            </Button>
            {!isView && (
              <Button variant="primary" type="submit" disabled={submitting}>
                {submitting ? (
                  <>
                    <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                    Saving…
                  </>
                ) : (
                  <>
                    <IconifyIcon icon="solar:diskette-broken" className="me-1" />
                    {isEdit ? 'Save Changes' : 'Create'}
                  </>
                )}
              </Button>
            )}
          </Modal.Footer>
        </Form>
      )}

      {/* View mode footer when no form is shown (load error case) */}
      {!loading && loadError && (
        <Modal.Footer>
          <Button variant="secondary" onClick={onHide}>
            Close
          </Button>
        </Modal.Footer>
      )}
    </Modal>
  )
}

export default AssetCategoryModal
