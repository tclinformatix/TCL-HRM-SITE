'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { Form, Alert, Row, Col } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { ceilTo3Decimals, formatCeil3Decimals } from '@/utils/numberFormatter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import CreatableSearchSelect from '@/components/form/CreatableSearchSelect'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import { boqLineItemApi } from '../../utils/boqItemApi'
import { workBreakdownApi } from '@/app/(admin)/project-management/work-breakdown/utils/workBreakdownApi'
import { workTypeApi } from '@/app/(admin)/project-management/work-type/utils/workTypeApi'
import { uomApi } from '@/app/(admin)/inventory-management/unit-of-measurement/utils/uomApi'

const BoqItemModal = ({
  show,
  mode, // 'create' | 'edit'
  item, // full item from getById (edit only)
  onHide,
  onSave,
  submitting,
  submittingAction, // 'save' | 'saveAndNew' | null
  resetToken,
  error,
  companyId,
  project,
  projectWork,
  canCreateWorkBreakdown = false,
  canCreateWorkType = false,
  canCreateUnit = false,
  onRefreshUtils,
}) => {
  const projectCode = project?.project_code || ''

  const EMPTY = {
    work_type: '',
    work_breakdown: '',
    item_name: '',
    description: '',
    unit: '',
    quantity: '',
    rate: '',
    reference_to_client_BOQ: '',
  }

  const [formData, setFormData] = useState(EMPTY)
  const [pendingAddNew, setPendingAddNew] = useState(false)
  const [validationErrors, setValidationErrors] = useState({})

  // ── Inline WT create state ─────────────────────────────────────────────────
  const [showWtCreate, setShowWtCreate] = useState(false)
  const [wtCreateName, setWtCreateName] = useState('')
  const [wtCreateError, setWtCreateError] = useState('')
  const [wtCreating, setWtCreating] = useState(false)

  // ── Inline WB create state ─────────────────────────────────────────────────
  const [showWbCreate, setShowWbCreate] = useState(false)
  const [wbCreateName, setWbCreateName] = useState('')
  const [wbCreateError, setWbCreateError] = useState('')
  const [wbCreating, setWbCreating] = useState(false)

  // ── Cascading Dropdown Schema ──────────────────────────────────────────────
  const dropdownFields = useMemo(() => ({
    work_type: {
      dependsOn: 'company',
      optionalDependsOn: 'project',
      apiKey: 'work_type',
      queryParamKey: 'work_type_id',
      responseKey: 'work_type',
      valueKey: 'id',
      labelKey: 'work_type',
      label: 'Work Type',
    },
    work_breakdown: {
      dependsOn: 'project',
      optionalDependsOn: 'work_type',
      apiKey: 'work_breakdown',
      queryParamKey: 'work_breakdown_id',
      responseKey: 'work_breakdown',
      valueKey: 'id',
      labelKey: (wb) => `${wb.name} (${wb.code})`,
      label: 'Work Breakdown',
    },
    uom: {
      dependsOn: 'company',
      apiKey: 'uom',
      queryParamKey: 'uom_id',
      responseKey: 'uom',
      valueKey: 'id',
      labelKey: (u) => `${u.name} (${u.symbol})`,
      label: 'UOM',
    },
  }), [])

  const depConfig = useMemo(() => ({
    company: { value: companyId, queryParamKey: 'company_id' },
    project: { value: projectCode, queryParamKey: 'project_code' },
    work_type: { ...dropdownFields.work_type, value: formData.work_type },
    work_breakdown: { ...dropdownFields.work_breakdown, value: formData.work_breakdown },
    uom: { ...dropdownFields.uom, value: formData.unit },
  }), [companyId, projectCode, dropdownFields, formData.work_type, formData.work_breakdown, formData.unit])

  const { fields, fetchers } = useDependencyDropdowns(
    boqLineItemApi.getUtils,
    depConfig,
    {
      autoFetch: show,
      syncUrl: false,
    }
  )

  const workTypeField = fields.find((f) => f.queryParamKey === 'work_type_id')
  const workBreakdownField = fields.find((f) => f.queryParamKey === 'work_breakdown_id')
  const uomField = fields.find((f) => f.queryParamKey === 'uom_id')

  // Seed on open
  useEffect(() => {
    if (!show) {
      setShowWtCreate(false)
      setWtCreateName('')
      setWtCreateError('')
      setWtCreating(false)
      setShowWbCreate(false)
      setWbCreateName('')
      setWbCreateError('')
      setWbCreating(false)
      setValidationErrors({})
      return
    }

    if (mode === 'create') {
      setFormData(EMPTY)
    } else if (mode === 'edit' && item) {
      setFormData({
        work_type: '',
        work_breakdown: item.work_breakdown?.pk ?? item.work_breakdown ?? '',
        item_name: item.item_name ?? '',
        description: item.description ?? '',
        unit: item.unit ?? '',
        quantity: item.quantity ?? '',
        rate: item.rate ?? '',
        reference_to_client_BOQ: item.reference_to_client_BOQ ?? '',
      })
    }
  }, [show, mode, item]) // eslint-disable-line react-hooks/exhaustive-deps

  // Resolve the work type for an edited item once workTypeField options are loaded
  useEffect(() => {
    if (!show || mode !== 'edit' || !item || formData.work_type) return
    const wtName = item.work_breakdown?.work_type
    if (!wtName) return
    const opts = workTypeField?.options || []
    const match = opts.find((wt) => wt.label === wtName || wt.work_type === wtName)
    if (match) set('work_type', String(match.value || match.id))
  }, [show, mode, item, workTypeField?.options]) // eslint-disable-line react-hooks/exhaustive-deps

  // Reset form after "Save and Add Another"
  useEffect(() => {
    if (!show || mode !== 'create' || !resetToken) return
    setFormData(EMPTY)
    setShowWtCreate(false)
    setWtCreateName('')
    setWtCreateError('')
    setShowWbCreate(false)
    setWbCreateName('')
    setWbCreateError('')
  }, [resetToken]) // eslint-disable-line react-hooks/exhaustive-deps

  const set = (key, val) => setFormData((f) => ({ ...f, [key]: val }))

  const handleWorkTypeChange = (val) => {
    setFormData((f) => ({ ...f, work_type: val, work_breakdown: '' }))
  }

  const estimatedCost = ceilTo3Decimals((Number(formData.quantity) || 0) * (Number(formData.rate) || 0))
  const estimatedCostText = formatCeil3Decimals(estimatedCost)

  const mainFormDisabled = showWtCreate || showWbCreate || submitting

  const handleSubmit = (e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault()

    const errors = {}
    if (!formData.item_name?.trim()) {
      errors.item_name = 'Item Name is required'
    }
    if (!formData.work_breakdown) {
      errors.work_breakdown = 'Work Breakdown is required'
    }
    if (!formData.unit) {
      errors.unit = 'Unit is required'
    }
    if (!formData.quantity || Number(formData.quantity) <= 0) {
      errors.quantity = 'Quantity must be greater than 0'
    }
    if (!formData.rate || Number(formData.rate) < 0) {
      errors.rate = 'Rate cannot be negative'
    }
    if (!formData.description?.trim()) {
      errors.description = 'Description is required'
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors)
      return
    }

    setValidationErrors({})
    onSave(
      {
        work_breakdown: formData.work_breakdown ? Number(formData.work_breakdown) : null,
        item_name: formData.item_name.trim(),
        description: formData.description.trim(),
        unit: formData.unit,
        quantity: ceilTo3Decimals(formData.quantity),
        rate: ceilTo3Decimals(formData.rate),
        estimated_cost: estimatedCost,
        reference_to_client_BOQ: formData.reference_to_client_BOQ.trim() || undefined,
      },
      { addNew: pendingAddNew }
    )
  }

  const handleWtCreate = async () => {
    setWtCreating(true); setWtCreateError('')
    try {
      const created = await workTypeApi.create({ company: companyId, project: projectCode, work_type: wtCreateName.trim() })
      if (fetchers.work_type) await fetchers.work_type()
      const rec = created?.data ?? created
      const newId = String(rec?.pk ?? rec?.id ?? rec?.work_type_id ?? rec?.work_type?.id ?? '')
      if (newId) handleWorkTypeChange(newId)
      setShowWtCreate(false)
      setWtCreateName('')
      onRefreshUtils?.()
    } catch (err) {
      setWtCreateError(err.message || 'Failed to create work type.')
    } finally {
      setWtCreating(false)
    }
  }

  const handleWbCreate = async () => {
    setWbCreating(true); setWbCreateError('')
    try {
      const payload = { name: wbCreateName.trim() }
      if (formData.work_type) payload.work_type = Number(formData.work_type)
      const created = await workBreakdownApi.create(payload)
      if (fetchers.work_breakdown) await fetchers.work_breakdown()
      const rec = created?.data ?? created
      const newId = String(rec?.pk ?? rec?.id ?? rec?.work_breakdown_id ?? rec?.work_breakdown?.id ?? '')
      if (newId) set('work_breakdown', newId)
      setShowWbCreate(false)
      setWbCreateName('')
      onRefreshUtils?.()
    } catch (err) {
      setWbCreateError(err.message || 'Failed to create work breakdown.')
    } finally {
      setWbCreating(false)
    }
  }

  const handleUnitCreate = async ({ name, symbol }) => {
    const created = await uomApi.create({ company: companyId, name, symbol })
    if (fetchers.uom) await fetchers.uom()
    const rec = created?.data ?? created
    const newId = String(rec.pk ?? rec.id)
    set('unit', newId)
    onRefreshUtils?.()
    return newId
  }

  useEffect(() => {
    if (error) window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [error])

  const isEdit = mode === 'edit'
  const title = isEdit ? 'Edit BOQ Item' : 'Add BOQ Item'
  const subTitle = (project ? `Project: ${project.project_name} (${project.project_code})` : '') + (projectWork ? ` — Work: ${projectWork.project_work_name} (${projectWork.project_work_id})` : '')
  const icon = isEdit ? 'solar:pen-2-broken' : 'solar:add-circle-broken'

  const workBreakdownPlaceholder = !projectCode
    ? 'Select a project first'
    : workBreakdownField?.disabled
      ? 'Loading…'
      : 'Select Work Breakdown'

  const modalTitle = (
    <div className="d-flex flex-column align-items-start">
      <span className="fs-16 fw-semibold text-primary">
        <IconifyIcon icon={icon} className="me-2 align-middle" />
        {title}
      </span>
      {subTitle && <span className="fs-12 text-muted fw-normal mt-1">{subTitle}</span>}
    </div>
  )

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={modalTitle}
      size="lg"
      showFooter={false}
    >
      <Form onSubmit={handleSubmit}>
        {error && (
          <Alert variant="danger" className="mb-3">
            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
            {error}
          </Alert>
        )}

        <Row className="g-3">
          {/* Item Name */}
          <Col md={12}>
            <Form.Group>
              <Form.Label>
                Item Name <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="text"
                value={formData.item_name}
                onChange={(e) => {
                  set('item_name', e.target.value)
                  if (validationErrors.item_name) {
                    setValidationErrors((prev) => ({ ...prev, item_name: null }))
                  }
                }}
                placeholder="Item name…"
                required
                isInvalid={!!validationErrors.item_name}
                disabled={mainFormDisabled}
              />
              <Form.Control.Feedback type="invalid">
                {validationErrors.item_name}
              </Form.Control.Feedback>
            </Form.Group>
          </Col>

          {/* Work Type */}
          <Col lg={6} md={12}>
            <Form.Group>
              <Form.Label>Work Type</Form.Label>
              <div className="d-flex gap-2 align-items-start">
                <div className="flex-grow-1">
                  <UniversalSearchableDropdown
                    options={workTypeField?.options || []}
                    fetchOptions={workTypeField?.fetchOptions}
                    value={formData.work_type}
                    onChange={(e) => handleWorkTypeChange(e.target.value)}
                    placeholder="Select Work Type"
                    showIcon={false}
                    disabled={mainFormDisabled || workTypeField?.disabled}
                    valueKey="value"
                    labelKey="label"
                    hasMore={workTypeField?.hasMore}
                    nextUrl={workTypeField?.nextUrl}
                  />
                </div>
                {canCreateWorkType && !showWtCreate && (
                  <AppButton
                    variant="outline-primary"
                    size="sm"
                    style={{ marginTop: '2px' }}
                    onClick={() => {
                      setShowWtCreate(true)
                      setWtCreateError('')
                    }}
                    disabled={submitting}
                    title="Create new work type"
                    type="button"
                  >
                    <IconifyIcon icon="solar:add-circle-broken" />
                  </AppButton>
                )}
              </div>

              {/* Inline WT create section */}
              {showWtCreate && (
                <div className="border rounded p-3 mt-2 bg-light">
                  <div className="fw-semibold small mb-2 text-primary">
                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                    New Work Type
                  </div>
                  {wtCreateError && (
                    <Alert variant="danger" className="mb-2 py-2 small">
                      <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
                      {wtCreateError}
                    </Alert>
                  )}
                  <Form.Group className="mb-2">
                    <Form.Label className="small mb-1">
                      Name <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      size="md"
                      value={wtCreateName}
                      onChange={(e) => setWtCreateName(e.target.value)}
                      placeholder="Work type name…"
                      required
                      disabled={wtCreating}
                    />
                  </Form.Group>
                  <div className="d-flex gap-2 justify-content-end">
                    <AppButton
                      variant="secondary"
                      size="sm"
                      type="button"
                      disabled={wtCreating}
                      onClick={() => {
                        setShowWtCreate(false)
                        setWtCreateName('')
                        setWtCreateError('')
                      }}
                    >
                      Cancel
                    </AppButton>
                    <AppButton
                      variant="primary"
                      size="sm"
                      type="button"
                      disabled={wtCreating || !wtCreateName.trim()}
                      onClick={handleWtCreate}
                    >
                      {wtCreating ? 'Saving…' : 'Save'}
                    </AppButton>
                  </div>
                </div>
              )}
            </Form.Group>
          </Col>

          {/* Work Breakdown */}
          <Col lg={6} md={12}>
            <Form.Group>
              <Form.Label>
                Work Breakdown <span className="text-danger">*</span>
              </Form.Label>
              <div className="d-flex gap-2 align-items-start">
                <div className="flex-grow-1">
                  <UniversalSearchableDropdown
                    options={workBreakdownField?.options || []}
                    fetchOptions={workBreakdownField?.fetchOptions}
                    value={formData.work_breakdown}
                    onChange={(e) => {
                      set('work_breakdown', e.target.value)
                      if (validationErrors.work_breakdown) {
                        setValidationErrors((prev) => ({ ...prev, work_breakdown: null }))
                      }
                    }}
                    placeholder={workBreakdownPlaceholder}
                    required
                    showIcon={false}
                    disabled={mainFormDisabled || !projectCode || workBreakdownField?.disabled}
                    isInvalid={!!validationErrors.work_breakdown}
                    valueKey="value"
                    labelKey="label"
                    hasMore={workBreakdownField?.hasMore}
                    nextUrl={workBreakdownField?.nextUrl}
                  />
                </div>
                {canCreateWorkBreakdown && !showWbCreate && (
                  <AppButton
                    variant="outline-primary"
                    size="sm"
                    style={{ marginTop: '2px' }}
                    onClick={() => {
                      setShowWbCreate(true)
                      setWbCreateError('')
                    }}
                    disabled={submitting || !projectCode}
                    title={!projectCode ? 'Select a project first' : 'Create new work breakdown'}
                    type="button"
                  >
                    <IconifyIcon icon="solar:add-circle-broken" />
                  </AppButton>
                )}
                  {validationErrors.work_breakdown && (
                    <div className="text-danger small mt-1">
                      {validationErrors.work_breakdown}
                    </div>
                  )}
                </div>

              {/* Inline WB create section */}
              {showWbCreate && (
                <div className="border rounded p-3 mt-2 bg-light">
                  <div className="fw-semibold small mb-2 text-primary">
                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                    New Work Breakdown
                  </div>
                  {wbCreateError && (
                    <Alert variant="danger" className="mb-2 py-2 small">
                      <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
                      {wbCreateError}
                    </Alert>
                  )}
                  <Form.Group className="mb-2">
                    <Form.Label className="small mb-1">
                      Name <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      size="md"
                      value={wbCreateName}
                      onChange={(e) => setWbCreateName(e.target.value)}
                      placeholder="Work breakdown name…"
                      required
                      disabled={wbCreating}
                    />
                  </Form.Group>
                  <div className="d-flex gap-2 justify-content-end">
                    <AppButton
                      variant="secondary"
                      size="sm"
                      type="button"
                      disabled={wbCreating}
                      onClick={() => {
                        setShowWbCreate(false)
                        setWbCreateName('')
                        setWbCreateError('')
                      }}
                    >
                      Cancel
                    </AppButton>
                    <AppButton
                      variant="primary"
                      size="sm"
                      type="button"
                      disabled={wbCreating || !wbCreateName.trim()}
                      onClick={handleWbCreate}
                    >
                      {wbCreating ? 'Saving…' : 'Save'}
                    </AppButton>
                  </div>
                </div>
              )}
            </Form.Group>
          </Col>

          {/* Unit */}
          <Col lg={3} md={6}>
            <Form.Group>
              <Form.Label>
                Unit <span className="text-danger">*</span>
              </Form.Label>
              {canCreateUnit ? (
                <CreatableSearchSelect
                  options={uomField?.options || []}
                  fetchOptions={uomField?.fetchOptions}
                  value={formData.unit}
                  onChange={(e) => {
                    set('unit', e.target.value)
                    if (validationErrors.unit) {
                      setValidationErrors((prev) => ({ ...prev, unit: null }))
                    }
                  }}
                  onCreate={handleUnitCreate}
                  placeholder="Select Unit"
                  disabled={mainFormDisabled || uomField?.disabled}
                  isInvalid={!!validationErrors.unit}
                  valueKey="value"
                  labelKey="label"
                  hasMore={uomField?.hasMore}
                  nextUrl={uomField?.nextUrl}
                />
              ) : (
                <UniversalSearchableDropdown
                  options={uomField?.options || []}
                  fetchOptions={uomField?.fetchOptions}
                  value={formData.unit}
                  onChange={(e) => {
                    set('unit', e.target.value)
                    if (validationErrors.unit) {
                      setValidationErrors((prev) => ({ ...prev, unit: null }))
                    }
                  }}
                  placeholder="Select Unit"
                  showIcon={false}
                  disabled={mainFormDisabled || uomField?.disabled}
                  isInvalid={!!validationErrors.unit}
                  valueKey="value"
                  labelKey="label"
                  hasMore={uomField?.hasMore}
                  nextUrl={uomField?.nextUrl}
                />
              )}
              {validationErrors.unit && (
                <div className="text-danger small mt-1">
                  {validationErrors.unit}
                </div>
              )}
            </Form.Group>
          </Col>

          {/* Quantity */}
          <Col lg={3} md={6}>
            <Form.Group>
              <Form.Label>
                Quantity <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="number"
                min={0}
                step="any"
                value={formData.quantity}
                onChange={(e) => {
                  set('quantity', e.target.value)
                  if (validationErrors.quantity) {
                    setValidationErrors((prev) => ({ ...prev, quantity: null }))
                  }
                }}
                placeholder="0.000"
                required
                isInvalid={!!validationErrors.quantity}
                disabled={mainFormDisabled}
              />
              <Form.Control.Feedback type="invalid">
                {validationErrors.quantity}
              </Form.Control.Feedback>
            </Form.Group>
          </Col>

          {/* Rate */}
          <Col lg={3} md={6}>
            <Form.Group>
              <Form.Label>
                Rate <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="number"
                min={0}
                step="any"
                value={formData.rate}
                onChange={(e) => {
                  set('rate', e.target.value)
                  if (validationErrors.rate) {
                    setValidationErrors((prev) => ({ ...prev, rate: null }))
                  }
                }}
                placeholder="0.000"
                required
                isInvalid={!!validationErrors.rate}
                disabled={mainFormDisabled}
              />
              <Form.Control.Feedback type="invalid">
                {validationErrors.rate}
              </Form.Control.Feedback>
            </Form.Group>
          </Col>

          {/* Estimated Cost */}
          <Col lg={3} md={6}>
            <Form.Group>
              <Form.Label>Estimated Cost</Form.Label>
              <Form.Control
                type="text"
                value={estimatedCostText}
                readOnly
                className="bg-light"
              />
            </Form.Group>
          </Col>

          {/* Description */}
          <Col md={12}>
            <Form.Group>
              <Form.Label>
                Description <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={formData.description}
                onChange={(e) => {
                  set('description', e.target.value)
                  if (validationErrors.description) {
                    setValidationErrors((prev) => ({ ...prev, description: null }))
                  }
                }}
                placeholder="Item description…"
                required
                isInvalid={!!validationErrors.description}
                disabled={mainFormDisabled}
              />
              <Form.Control.Feedback type="invalid">
                {validationErrors.description}
              </Form.Control.Feedback>
            </Form.Group>
          </Col>

          {/* Reference to Client BOQ */}
          <Col md={12}>
            <Form.Group>
              <Form.Label>Reference to Client BOQ</Form.Label>
              <Form.Control
                value={formData.reference_to_client_BOQ}
                onChange={(e) => set('reference_to_client_BOQ', e.target.value)}
                placeholder="e.g. Client BOQ ref…"
                disabled={mainFormDisabled}
              />
            </Form.Group>
          </Col>
        </Row>

        <div className="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
          <AppButton
            variant="secondary"
            onClick={onHide}
            disabled={submitting || showWtCreate || showWbCreate}
          >
            Cancel
          </AppButton>
          <AppButton
            variant="primary"
            type="submit"
            onClick={() => setPendingAddNew(false)}
            disabled={submitting || showWtCreate || showWbCreate}
          >
            {submitting && submittingAction === 'save' ? (
              <>
                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                Saving…
              </>
            ) : (
              <>
                <IconifyIcon icon="solar:diskette-broken" className="me-1" />
                {isEdit ? 'Save Changes' : 'Save'}
              </>
            )}
          </AppButton>
          {!isEdit && (
            <AppButton
              variant="outline-primary"
              type="submit"
              onClick={() => setPendingAddNew(true)}
              disabled={submitting || showWtCreate || showWbCreate}
            >
              {submitting && submittingAction === 'saveAndNew' ? (
                <>
                  <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                  Saving…
                </>
              ) : (
                <>
                  <IconifyIcon icon="solar:diskette-broken" className="me-1" />
                  Save and Add Another
                </>
              )}
            </AppButton>
          )}
        </div>
      </Form>
    </AppModal>
  )
}

export default BoqItemModal
