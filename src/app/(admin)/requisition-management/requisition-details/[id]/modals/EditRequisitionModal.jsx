'use client'

import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import { useEffect, useRef, useState } from 'react'
import { Alert, Form, Modal, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import CreatableSearchSelect from '@/components/form/CreatableSearchSelect'
import { requisitionApi } from '../../../requisition-list/utils/requisitionApi'
import { PRIORITY_OPTIONS } from '../../../requisition-list/utils/helper'
import { useModulePermissions } from '@/hooks/useModulePermissions'
import { costCenterApi } from '../../../../accounting/accounting-configuration/utils/costCenterApi'
import { warehouseApi } from '../../../../inventory-management/warehouse-management/utils/warehouseApi'
import { showToast } from '@/utils/toast'

const toWarehouseOpt = (w) => ({ value: w.id, label: `${w.name} (${w.code})` })
const toCostCenterOpt = (c) => ({
  value: c.id,
  label: c.cost_center_name + (c.short_name ? ` (${c.short_name})` : ''),
})

// ─── Component ────────────────────────────────────────────────────────────────
const EditRequisitionModal = ({ show, onHide, onSave, requisition, submitting, error }) => {
  const today = new Date().toISOString().split('T')[0]
  const [form, setForm] = useState({
    priority: '',
    cost_center: '',
    from_store: '',
    to_store: '',
    description: '',
    remarks: '',
    required_by_date: '',
    expected_delivery_date: '',
  })

  const [fromWarehouses, setFromWarehouses] = useState([])
  const [toWarehouses, setToWarehouses] = useState([])
  const [costCenters, setCostCenters] = useState([])
  const [loadingOptions, setLoadingOptions] = useState(false)
  const projectIdRef = useRef(null)

  const companyId = requisition?.company_id

  // Inline-create permissions
  const { can: ccPerms } = useModulePermissions('accounting-configuration', ['create'])
  const { can: whPerms } = useModulePermissions('warehouse-management', ['create'])

  // ── Initialise form from current requisition values ──────────────
  useEffect(() => {
    if (show && requisition) {
      setForm({
        priority: requisition.priority || '',
        cost_center: requisition.cost_center || '',
        from_store: requisition.from_store || '',
        to_store: requisition.to_store || '',
        description: requisition.description || '',
        remarks: requisition.remarks || '',
        required_by_date: requisition.required_by_date || '',
        expected_delivery_date: requisition.expected_delivery_date || '',
      })
    }
  }, [show, requisition])

  // ── Load warehouses & cost centres when modal opens ──────────────
  useEffect(() => {
    if (!show) return
    let cancelled = false

    const load = async () => {
      setLoadingOptions(true)
      try {
        const utilsData = await requisitionApi.getManagementUtils(companyId, null, requisition?.project_code)
        if (cancelled) return

        const companyWhs = (utilsData.company_warehouse || []).map(toWarehouseOpt)
        const toWhs = (utilsData.warehouse || []).map(toWarehouseOpt)
        const ccs = utilsData.cost_center || []

        const proj = (utilsData.projects || []).find((p) => p.project_code === requisition?.project_code)
        projectIdRef.current = proj?.project_id ?? null

        setFromWarehouses(companyWhs)
        setToWarehouses(toWhs.length ? toWhs : companyWhs)
        setCostCenters(ccs.map(toCostCenterOpt))
      } catch {
        // silent — form remains usable with whatever loaded
      } finally {
        if (!cancelled) setLoadingOptions(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [show, requisition, companyId])

  // ── Helpers ──────────────────────────────────────────────────────
  const set = (key, val) => setForm((f) => ({ ...f, [key]: val }))

  const handleCreateCostCenter = async (values) => {
    const payload = {
      cost_center_name: values.cost_center_name,
      short_name: values.short_name || undefined,
    }
    if (projectIdRef.current) payload.cost_center_project = projectIdRef.current

    const res = await costCenterApi.create(payload, companyId)
    const created = res?.data || res
    const opt = toCostCenterOpt(created)
    setCostCenters((prev) => [opt, ...prev.filter((o) => o.value !== opt.value)])
    return created.id
  }

  const handleCreateWarehouse = async (values) => {
    const created = await warehouseApi.create({
      name: values.name,
      project: projectIdRef.current,
      warehouse_type: 'SITE',
    })
    const opt = toWarehouseOpt(created)
    setFromWarehouses((prev) => [opt, ...prev.filter((o) => o.value !== opt.value)])
    setToWarehouses((prev) => [opt, ...prev.filter((o) => o.value !== opt.value)])
    return created.id
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.cost_center) {
      showToast('Cost center is required for a requisition.', 'danger')
      return
    }
    const payload = {
      priority: form.priority || undefined,
      cost_center: form.cost_center || null,
      from_store: form.from_store || undefined,
      to_store: form.to_store || undefined,
      description: form.description,
      remarks: form.remarks,
      required_by_date: form.required_by_date || null,
      expected_delivery_date: form.expected_delivery_date || null,
    }
    // Strip explicit undefined so PATCH only sends provided fields
    Object.keys(payload).forEach((k) => payload[k] === undefined && delete payload[k])
    onSave(payload)
  }

  // ── Render ───────────────────────────────────────────────────────
  return (
    <Modal show={show} onHide={onHide} size="lg" backdrop="static" scrollable>
      <Modal.Header closeButton>
        <Modal.Title className="fs-6">Edit Requisition</Modal.Title>
      </Modal.Header>

      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          {error && (
            <Alert variant="danger" className="py-2 mb-3">
              {error}
            </Alert>
          )}

          {/* Read-only project info */}
          <div className="p-2 rounded border bg-light mb-3">
            <small className="text-muted d-block mb-1" style={{ fontSize: '0.7rem', textTransform: 'uppercase', fontWeight: 600 }}>
              Project
            </small>
            <span className="fw-medium">{requisition?.project_name || '—'}</span>
            {requisition?.project_short_name && <small className="text-muted ms-2">({requisition.project_short_name})</small>}
          </div>

          <div className="row g-3">
            {/* Priority */}
            <div className="col-md-6">
              <UniversalSearchableDropdown
                label="Priority"
                required
                value={form.priority}
                onChange={(e) => set('priority', e.target.value)}
                options={PRIORITY_OPTIONS}
                placeholder="Select priority…"
                disabled={submitting}
                showIcon={false}
              />
            </div>

            {/* Cost Center */}
            <div className="col-md-6">
              <CreatableSearchSelect
                label="Cost Center"
                name="cost_center"
                required
                value={form.cost_center}
                onChange={(e) => set('cost_center', e.target.value)}
                options={costCenters}
                loading={loadingOptions}
                placeholder="Select cost center…"
                disabled={submitting || loadingOptions}
                canCreate={ccPerms.create}
                createTitle="New Cost Center"
                addButtonTitle="Create cost center"
                entityLabel="cost center"
                fields={[
                  { name: 'cost_center_name', label: 'Name', placeholder: 'e.g. Site Office', required: true },
                  { name: 'short_name', label: 'Short Name', placeholder: 'e.g. SO', required: false },
                ]}
                onCreate={handleCreateCostCenter}
              />
            </div>

            {/* From Store (all company warehouses) */}
            <div className="col-md-6">
              <CreatableSearchSelect
                label="From Store"
                required
                name="from_store"
                value={form.from_store}
                onChange={(e) => set('from_store', e.target.value)}
                options={fromWarehouses}
                loading={loadingOptions}
                placeholder="Select store…"
                disabled={submitting || loadingOptions}
                canCreate={whPerms.create && !!projectIdRef.current}
                createTitle="New Warehouse"
                addButtonTitle="Create warehouse"
                entityLabel="warehouse"
                fields={[{ name: 'name', label: 'Warehouse Name', placeholder: 'e.g. Main Site Store', required: true }]}
                onCreate={handleCreateWarehouse}
              />
            </div>

            {/* To Store (project warehouses, company fallback) */}
            <div className="col-md-6">
              <CreatableSearchSelect
                label="To Store"
                required
                name="to_store"
                value={form.to_store}
                onChange={(e) => set('to_store', e.target.value)}
                options={toWarehouses}
                loading={loadingOptions}
                placeholder="Select store…"
                disabled={submitting || loadingOptions}
                canCreate={whPerms.create && !!projectIdRef.current}
                createTitle="New Warehouse"
                addButtonTitle="Create warehouse"
                entityLabel="warehouse"
                fields={[{ name: 'name', label: 'Warehouse Name', placeholder: 'e.g. Main Site Store', required: true }]}
                onCreate={handleCreateWarehouse}
              />
            </div>

            {/* Required By Date */}
            <div className="col-md-6">
              <Form.Group>
                <Form.Label className="fw-medium small">Required By</Form.Label>
                <UniversalDatePicker
                  type="date"
                  value={form.required_by_date}
                  min={today}
                  onChange={(e) => set('required_by_date', e.target.value)}
                />
              </Form.Group>
            </div>

            {/* Expected Delivery */}
            <div className="col-md-6">
              <Form.Group>
                <Form.Label className="fw-medium small">Expected Delivery</Form.Label>
                <UniversalDatePicker
                  type="date"
                  value={form.expected_delivery_date}
                  min={form.required_by_date || today}
                  onChange={(e) => set('expected_delivery_date', e.target.value)}
                />
              </Form.Group>
            </div>

            {/* Description */}
            <div className="col-12">
              <Form.Group>
                <Form.Label className="fw-medium small">Description</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={form.description}
                  onChange={(e) => set('description', e.target.value)}
                  placeholder="Requisition description…"
                />
              </Form.Group>
            </div>

            {/* Remarks */}
            <div className="col-12">
              <Form.Group>
                <Form.Label className="fw-medium small">Remarks</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={form.remarks}
                  onChange={(e) => set('remarks', e.target.value)}
                  placeholder="Internal remarks…"
                />
              </Form.Group>
            </div>
          </div>
        </Modal.Body>

        <Modal.Footer>
          <AppButton variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton type="submit" variant="primary" disabled={submitting || loadingOptions}>
            {submitting ? (
              <>
                <Spinner size="sm" className="" />
                Saving…
              </>
            ) : (
              'Save Changes'
            )}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default EditRequisitionModal
