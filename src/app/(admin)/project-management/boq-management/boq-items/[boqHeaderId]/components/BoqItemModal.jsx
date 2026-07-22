'use client'

import { useState, useEffect, useCallback } from 'react'
import { Form, Alert, Row, Col } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { ceilTo3Decimals, formatCeil3Decimals } from '@/utils/numberFormatter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import CreatableSearchSelect from '@/components/form/CreatableSearchSelect'
import useOpt from '@/hooks/useOpt'
import { boqLineItemApi } from '../../utils/boqItemApi'
import { workBreakdownApi } from '@/app/(admin)/project-management/work-breakdown/utils/workBreakdownApi'
import { workTypeApi } from '@/app/(admin)/project-management/work-type/utils/workTypeApi'
import { uomApi } from '@/app/(admin)/inventory-management/unit-of-measurement/utils/uomApi'

// ─────────────────────────────────────────────────────────────────────────────
const BoqItemModal = ({
  show,
  mode, // 'create' | 'edit'
  item, // full item from getById (edit only)
  onHide,
  onSave,
  submitting,
  submittingAction, // 'save' | 'saveAndNew' | null — which button triggered the current save
  resetToken, // bumped by parent after a successful "Save and Add Another" to reset the form
  error,
  units = [],
  workTypes = [],
  companyId,
  project,
  projectWork,
  canCreateWorkBreakdown = false,
  canCreateWorkType = false,
  canCreateUnit = false,
  onRefreshUtils,
}) => {
  const projectCode = project?.project_code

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

  // ── Work breakdown list — scoped to the selected work type ────────────────
  const [workBreakdownList, setWorkBreakdownList] = useState([])
  const [wbListLoading, setWbListLoading] = useState(false)

  // ── Inline WT create state (top-level, next to Work Type) ─────────────────
  const [showWtCreate, setShowWtCreate] = useState(false)
  const [wtCreateName, setWtCreateName] = useState('')
  const [wtCreateError, setWtCreateError] = useState('')
  const [wtCreating, setWtCreating] = useState(false)

  // ── Inline WB create state ─────────────────────────────────────────────────
  const [showWbCreate, setShowWbCreate] = useState(false)
  const [wbCreateName, setWbCreateName] = useState('')
  const [wbCreateError, setWbCreateError] = useState('')
  const [wbCreating, setWbCreating] = useState(false)

  // ── Fetch work breakdown options whenever the selected work type changes ──
  const fetchWorkBreakdownList = useCallback(async (workTypeId) => {
    if (!companyId || !projectCode) {
      setWorkBreakdownList([])
      return
    }
    setWbListLoading(true)
    try {
      const params = { companyId, projectCode }
      if (workTypeId) params.workTypeId = workTypeId
      const data = await boqLineItemApi.getUtils(params)
      setWorkBreakdownList(data.work_breakdown || [])
    } catch (err) {
      setWorkBreakdownList([])
    } finally {
      setWbListLoading(false)
    }
  }, [companyId, projectCode])

  useEffect(() => {
    fetchWorkBreakdownList(formData.work_type)
  }, [formData.work_type, fetchWorkBreakdownList])

  // ── Seed on open ──────────────────────────────────────────────────────────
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

  // ── Resolve the work type for an edited item once workTypes is available ──
  // (the item's work_breakdown only carries the work type's name, not its id)
  useEffect(() => {
    if (!show || mode !== 'edit' || !item || formData.work_type) return
    const wtName = item.work_breakdown?.work_type
    if (!wtName) return
    const match = workTypes.find((wt) => wt.work_type === wtName)
    if (match) set('work_type', String(match.id))
  }, [show, mode, item, workTypes]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Reset form after "Save and Add Another" ─────────────────────────────────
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

  // ── Disable flags ─────────────────────────────────────────────────────────
  const mainFormDisabled = showWtCreate || showWbCreate || submitting

  // ── Handlers ─────────────────────────────────────────────────────────────
  const handleSubmit = (e) => {
    e.preventDefault()
    onSave({
      work_breakdown: formData.work_breakdown ? Number(formData.work_breakdown) : null,
      item_name: formData.item_name.trim(),
      description: formData.description.trim(),
      unit: formData.unit,
      quantity: ceilTo3Decimals(formData.quantity),
      rate: ceilTo3Decimals(formData.rate),
      estimated_cost: estimatedCost,
      reference_to_client_BOQ: formData.reference_to_client_BOQ.trim() || undefined,
    }, { addNew: pendingAddNew })
  }

  const handleWtCreate = async () => {
    setWtCreating(true); setWtCreateError('')
    try {
      const created = await workTypeApi.create({ company: companyId, project: projectCode, work_type: wtCreateName.trim() })
      await onRefreshUtils()
      const rec = created?.data ?? created
      const newId = String(rec?.pk ?? rec?.id ?? rec?.work_type_id ?? rec?.work_type?.id ?? '')
      if (newId) handleWorkTypeChange(newId)
      setShowWtCreate(false)
      setWtCreateName('')
    } catch (err) {
      setWtCreateError(err.message || 'Failed to create work type.')
    } finally {
      setWtCreating(false)
    }
  }

  const handleWbCreate = async () => {
    setWbCreating(true); setWbCreateError('')
    try {
      const created = await workBreakdownApi.create({ work_type: Number(formData.work_type), name: wbCreateName.trim() })
      await fetchWorkBreakdownList(formData.work_type)
      const rec = created?.data ?? created
      const newId = String(rec?.pk ?? rec?.id ?? rec?.work_breakdown_id ?? rec?.work_breakdown?.id ?? '')
      if (newId) set('work_breakdown', newId)
      setShowWbCreate(false)
      setWbCreateName('')
    } catch (err) {
      setWbCreateError(err.message || 'Failed to create work breakdown.')
    } finally {
      setWbCreating(false)
    }
  }

  // Inline unit create: parent creates + refreshes utils, returns the pk to select
  const handleUnitCreate = async ({ name, symbol }) => {
    const created = await uomApi.create({ company: companyId, name, symbol })
    await onRefreshUtils()
    const rec = created?.data ?? created
    return String(rec.pk ?? rec.id)
  }

  useEffect(() => {
    if (error) window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [error])

  const isEdit = mode === 'edit'
  const title = isEdit ? 'Edit BOQ Item' : 'Add BOQ Item'
  const subTitle = (project ? `Project: ${project.project_name} (${project.project_code})` : '') + (projectWork ? ` — Work: ${projectWork.project_work_name} (${projectWork.project_work_id})` : '')
  const icon = isEdit ? 'solar:pen-2-broken' : 'solar:add-circle-broken'

  const workBreakdownOptions = useOpt(workBreakdownList, 'pk', (wb) => `${wb.name} (${wb.code})`)
  const unitOptions = useOpt(units, 'pk', (u) => `${u.name} (${u.symbol})`)
  const workTypeOptions = useOpt(workTypes, 'id', (wt) => wt.work_type)

  const workBreakdownPlaceholder = wbListLoading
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

  // ─────────────────────────────────────────────────────────────────────────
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
                onChange={(e) => set('item_name', e.target.value)}
                placeholder="Item name…"
                required
                disabled={mainFormDisabled}
              />
            </Form.Group>
          </Col>

          {/* Work Type */}
          <Col lg={6} md={12}>
            <Form.Group>
              <Form.Label>
                Work Type
              </Form.Label>
              <div className="d-flex gap-2 align-items-start">
                <div className="flex-grow-1">
                  <UniversalSearchableDropdown
                    options={workTypeOptions}
                    value={formData.work_type}
                    onChange={(e) => handleWorkTypeChange(e.target.value)}
                    placeholder="Select Work Type"
                    showIcon={false}
                    disabled={mainFormDisabled}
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
                    options={workBreakdownOptions}
                    value={formData.work_breakdown}
                    onChange={(e) => set('work_breakdown', e.target.value)}
                    placeholder={workBreakdownPlaceholder}
                    required
                    showIcon={false}
                    disabled={mainFormDisabled || wbListLoading}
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
                    disabled={submitting || !formData.work_type}
                    title={!formData.work_type ? 'Select a work type first' : 'Create new work breakdown'}
                    type="button"
                  >
                    <IconifyIcon icon="solar:add-circle-broken" />
                  </AppButton>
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
                  options={unitOptions}
                  value={formData.unit}
                  onChange={(e) => set('unit', e.target.value)}
                  onCreate={handleUnitCreate}
                  placeholder="Select Unit"
                  disabled={mainFormDisabled}
                />
              ) : (
                <UniversalSearchableDropdown
                  options={unitOptions}
                  value={formData.unit}
                  onChange={(e) => set('unit', e.target.value)}
                  placeholder="Select Unit"
                  showIcon={false}
                  disabled={mainFormDisabled}
                />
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
                onChange={(e) => set('quantity', e.target.value)}
                placeholder="0.000"
                required
                disabled={mainFormDisabled}
              />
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
                onChange={(e) => set('rate', e.target.value)}
                placeholder="0.000"
                required
                disabled={mainFormDisabled}
              />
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
                onChange={(e) => set('description', e.target.value)}
                placeholder="Item description…"
                required
                disabled={mainFormDisabled}
              />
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
