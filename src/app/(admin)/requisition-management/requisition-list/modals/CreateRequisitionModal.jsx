'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import { useEffect, useRef, useState } from 'react'
import { Col, Form, Modal, Row, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import { PRIORITY_OPTIONS } from '../utils/helper'
import { requisitionApi } from '../utils/requisitionApi'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import CreatableSearchSelect from '@/components/form/CreatableSearchSelect'
import { useModulePermissions } from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'
import { costCenterApi } from '../../../accounting/accounting-configuration/utils/costCenterApi'
import { warehouseApi } from '../../../inventory-management/warehouse-management/utils/warehouseApi'

const EMPTY_FORM = {
  project: '',
  cost_center: '',
  from_store: '',
  to_store: '',
  priority: 'MEDIUM',
  description: '',
  requested_by: '',
  required_by_date: '',
  expected_delivery_date: '',
}

const toWarehouseOpt = (w) => ({ value: w.id, label: `${w.name} (${w.code})` })
const toCostCenterOpt = (c) => ({
  value: c.id,
  label: c.cost_center_name + (c.short_name ? ` (${c.short_name})` : ''),
})
const toEmployeeOpt = (e) => ({
  value: String(e.employee_id),
  label: `${e.employee_full_name} (${e.employee_id})`,
})

// ── Component ───────────────────────────────────────────────────────────────
const CreateRequisitionModal = ({ show, onHide, companyId, onCreated }) => {
  const today = new Date().toISOString().split('T')[0]
  const [form, setForm] = useState(EMPTY_FORM)
  const [projects, setProjects] = useState([])
  const [projectIdMap, setProjectIdMap] = useState({})
  const [costCenters, setCostCenters] = useState([])
  const [fromWarehouses, setFromWarehouses] = useState([])
  const [toWarehouses, setToWarehouses] = useState([])
  const [employees, setEmployees] = useState([])
  const [loadingBase, setLoadingBase] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Company-wide warehouses kept for the "To Store" fallback when the project
  // selection is cleared (From Store always uses this list).
  const companyWarehousesRef = useRef([])

  // Inline-create permissions
  const { can: ccPerms } = useModulePermissions('accounting-configuration', ['create'])
  const { can: whPerms } = useModulePermissions('warehouse-management', ['create'])

  const set = (key, val) => setForm((f) => ({ ...f, [key]: val }))

  // ── Load base dropdowns when modal opens ─────────────────────────────────────
  useEffect(() => {
    if (!show) return
    setForm(EMPTY_FORM)
    setCostCenters([])
    setEmployees([])

    let cancelled = false
    const load = async () => {
      setLoadingBase(true)
      try {
        const utilsData = await requisitionApi.getManagementUtils(companyId)
        if (cancelled) return

        const projs = utilsData.projects || []
        const companyWhs = (utilsData.company_warehouse || []).map(toWarehouseOpt)
        const toWhs = (utilsData.warehouse || []).map(toWarehouseOpt)
        const ccs = utilsData.cost_center || []
        const emps = (utilsData.employees || []).map(toEmployeeOpt)

        const idMap = {}
        projs.forEach((p) => {
          if (p.project_id != null) idMap[p.project_code] = p.project_id
        })
        setProjectIdMap(idMap)
        setProjects(
          projs.map((p) => ({
            value: p.project_code,
            label: p.project_name + (p.short_name ? ` (${p.short_name})` : ''),
            id: p.project_code,
          })),
        )

        companyWarehousesRef.current = companyWhs
        setFromWarehouses(companyWhs)
        setToWarehouses(toWhs.length ? toWhs : companyWhs)
        setCostCenters(ccs.map(toCostCenterOpt))
        setEmployees(emps)
      } catch {
        // silent — user can still try submitting
      } finally {
        if (!cancelled) setLoadingBase(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [show, companyId])

  // ── Cascade: reload To-Store warehouses + cost centers when project changes ─
  useEffect(() => {
    if (!show) return
    if (!form.project) {
      // No project → To Store falls back to the company-wide warehouse list.
      setToWarehouses(companyWarehousesRef.current)
      setCostCenters([])
      return
    }
    let cancelled = false
    const reloadDependentData = async () => {
      try {
        const utilsData = await requisitionApi.getManagementUtils(companyId, null, form.project)
        if (cancelled) return
        const toWhs = (utilsData.warehouse || []).map(toWarehouseOpt)
        setToWarehouses(toWhs.length ? toWhs : companyWarehousesRef.current)
        setCostCenters((utilsData.cost_center || []).map(toCostCenterOpt))
      } catch {
        // silent
      }
    }
    reloadDependentData()
    return () => {
      cancelled = true
    }
  }, [form.project, companyId, show])

  // ── Inline create handlers ─────────────────────────────────────────────────
  const handleCreateCostCenter = async (values) => {
    const payload = {
      cost_center_name: values.cost_center_name,
      short_name: values.short_name || undefined,
    }
    const projectId = projectIdMap[form.project]
    if (projectId) payload.cost_center_project = projectId

    const res = await costCenterApi.create(payload, companyId)
    const created = res?.data || res
    const opt = toCostCenterOpt(created)
    setCostCenters((prev) => [opt, ...prev.filter((o) => o.value !== opt.value)])
    return created.id
  }

  const handleCreateWarehouse = async (values) => {
    const projectId = projectIdMap[form.project]
    const created = await warehouseApi.create({
      name: values.name,
      project: projectId,
      warehouse_type: 'SITE',
    })
    const opt = toWarehouseOpt(created)
    setFromWarehouses((prev) => [opt, ...prev.filter((o) => o.value !== opt.value)])
    setToWarehouses((prev) => [opt, ...prev.filter((o) => o.value !== opt.value)])
    return created.id
  }

  // ── Submit ────────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.cost_center) {
      showToast('Cost center is required for a requisition.', 'danger')
      return
    }
    setSubmitting(true)
    try {
      const payload = {
        project: form.project || undefined,
        cost_center: form.cost_center || null,
        from_store: form.from_store || undefined,
        to_store: form.to_store || undefined,
        priority: form.priority || 'MEDIUM',
        description: form.description || '',
        requested_by: form.requested_by || undefined,
        required_by_date: form.required_by_date || null,
        expected_delivery_date: form.expected_delivery_date || null,
      }
      // Drop explicit undefined keys
      Object.keys(payload).forEach((k) => payload[k] === undefined && delete payload[k])

      const created = await requisitionApi.create(payload)
      showToast('Requisition created successfully.', 'success')
      onCreated(created.id || created.requisition?.id)
    } catch (err) {
      showToast(err.message || 'Failed to create requisition.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const disabled = loadingBase || submitting

  return (
    <Modal show={show} onHide={onHide} size="lg" backdrop="static" scrollable enforceFocus={false}>
      <Modal.Header closeButton>
        <Modal.Title>Create Requisition</Modal.Title>
      </Modal.Header>

      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          <Row className="g-3">
            {/* Project */}
            <Col md={12}>
              <UniversalSearchableDropdown
                label="Project"
                required
                value={form.project}
                onChange={(e) => {
                  setForm((f) => ({
                    ...f,
                    project: e.target.value,
                    cost_center: '',
                    from_store: '',
                    to_store: '',
                  }))
                }}
                options={projects}
                loading={loadingBase}
                placeholder="Select project…"
                disabled={disabled}
                showIcon={false}
              />
            </Col>

            {/* Cost Center */}
            <Col md={12}>
              <CreatableSearchSelect
                label="Cost Center"
                name="cost_center"
                required
                value={form.cost_center}
                onChange={(e) => set('cost_center', e.target.value)}
                options={costCenters}
                loading={loadingBase}
                placeholder="Select cost center…"
                disabled={disabled}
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
            </Col>

            {/* From Store (all company warehouses) */}
            <Col md={6}>
              <CreatableSearchSelect
                label="From Store"
                required
                name="from_store"
                value={form.from_store}
                onChange={(e) => set('from_store', e.target.value)}
                options={fromWarehouses}
                loading={loadingBase}
                placeholder="Select store…"
                disabled={disabled}
                canCreate={whPerms.create && !!form.project}
                createTitle="New Warehouse"
                addButtonTitle="Create warehouse"
                entityLabel="warehouse"
                fields={[{ name: 'name', label: 'Warehouse Name', placeholder: 'e.g. Main Site Store', required: true }]}
                onCreate={handleCreateWarehouse}
              />
            </Col>

            {/* To Store (project warehouses, company fallback) */}
            <Col md={6}>
              <CreatableSearchSelect
                label="To Store"
                required
                name="to_store"
                value={form.to_store}
                onChange={(e) => set('to_store', e.target.value)}
                options={toWarehouses}
                loading={loadingBase}
                placeholder="Select store…"
                disabled={disabled}
                canCreate={whPerms.create && !!form.project}
                createTitle="New Warehouse"
                addButtonTitle="Create warehouse"
                entityLabel="warehouse"
                fields={[{ name: 'name', label: 'Warehouse Name', placeholder: 'e.g. Main Site Store', required: true }]}
                onCreate={handleCreateWarehouse}
              />
            </Col>

            {/* Priority */}
            <Col md={6}>
              <UniversalSearchableDropdown
                label="Priority"
                required
                name="priority"
                value={form.priority}
                onChange={(e) => set('priority', e.target.value)}
                options={PRIORITY_OPTIONS}
                loading={loadingBase}
                placeholder="Select priority…"
                disabled={disabled}
                showIcon={false}
              />
            </Col>

            {/* Requested By (employee options from utils) */}
            <Col md={6}>
              <UniversalSearchableDropdown
                label="Requested By"
                required
                name="requested_by"
                value={form.requested_by}
                onChange={(e) => set('requested_by', e.target.value)}
                options={employees}
                loading={loadingBase}
                placeholder="Select Employee..."
                disabled={disabled}
                showIcon={false}
              />
            </Col>

            {/* Required By Date */}
            <Col md={6}>
              <Form.Group>
                <Form.Label className="fw-medium small">Required By Date</Form.Label>
                <UniversalDatePicker
                  type="date"
                  value={form.required_by_date}
                  min={today}
                  onChange={(e) => set('required_by_date', e.target.value)}
                  disabled={disabled}
                />
              </Form.Group>
            </Col>

            {/* Expected Delivery Date */}
            <Col md={6}>
              <Form.Group>
                <Form.Label className="fw-medium small">Expected Delivery Date</Form.Label>
                <UniversalDatePicker
                  type="date"
                  value={form.expected_delivery_date}
                  min={form.required_by_date || today}
                  onChange={(e) => set('expected_delivery_date', e.target.value)}
                  disabled={disabled}
                />
              </Form.Group>
            </Col>

            {/* Description */}
            <Col md={12}>
              <Form.Group>
                <Form.Label className="fw-medium small">Description</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={form.description}
                  onChange={(e) => set('description', e.target.value)}
                  placeholder="Optional description…"
                  disabled={disabled}
                />
              </Form.Group>
            </Col>
          </Row>
        </Modal.Body>

        <Modal.Footer>
          <AppButton variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton type="submit" variant="primary" disabled={disabled || !form.project || !form.from_store || !form.to_store || !form.requested_by}>
            {submitting ? (
              <>
                <Spinner size="sm" className="" />
                Creating…
              </>
            ) : (
              'Create Requisition'
            )}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreateRequisitionModal
