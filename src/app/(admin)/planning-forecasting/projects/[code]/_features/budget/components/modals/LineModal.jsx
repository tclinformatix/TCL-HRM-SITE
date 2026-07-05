'use client'

import { useEffect, useState, useCallback } from 'react'
import { Modal, Form, Row, Col, Button, Spinner } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { ceilTo3Decimals } from '@/utils/numberFormatter'
import { lineApi } from '../../utils/budgetApi'

export default function LineModal({
  show,
  onHide,
  versionId,
  record,
  companyId,
  projectCode,
  defaultScheduleId,
  onSuccess,
}) {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  // Adapter for useModuleUtils to fetch lines/utils dynamically
  const fetchUtils = useCallback(async (...args) => {
    let compId = ''
    let projCode = ''
    let schedId = ''

    if (args.length === 3) {
      // Group: [form.project_schedule, companyId, projectCode]
      const [sId, cId, pCode] = args
      compId = cId
      projCode = pCode
      schedId = sId
    } else {
      // Group: [companyId, projectCode]
      const [cId, pCode] = args
      compId = cId
      projCode = pCode
    }

    return lineApi.utils({
      company_id: compId,
      project_code: projCode || '',
      project_schedule_id: schedId || '',
    })
  }, [])

  const {
    cost_nature = {},
    cost_type = {},
    budget_categories = [],
    cost_center = [],
    departments = [],
    accounts = [],
    tax_codes = [],
    uom = [],
    currency = [],
    scope_item = [],
    boq_budget_lines = [],
    project_schedule = [],
    schedule_task = [],
  } = useModuleUtils(
    fetchUtils,
    {
      cost_nature: { default: {}, deps: [companyId, projectCode] },
      cost_type: { default: {}, deps: [companyId, projectCode] },
      budget_categories: { default: [], deps: [companyId, projectCode] },
      cost_center: { default: [], deps: [companyId, projectCode] },
      departments: { default: [], deps: [companyId, projectCode] },
      accounts: { default: [], deps: [companyId, projectCode] },
      tax_codes: { default: [], deps: [companyId, projectCode] },
      uom: { default: [], deps: [companyId, projectCode] },
      currency: { default: [], deps: [companyId, projectCode] },
      scope_item: { default: [], deps: [companyId, projectCode] },
      boq_budget_lines: { default: [], deps: [companyId, projectCode] },
      project_schedule: { default: [], deps: [companyId, projectCode] },
      schedule_task: { default: [], deps: [form.project_schedule, companyId, projectCode] },
    },
    { companyId, skipMount: true }
  )

  const costNatureOptions = useOpt(cost_nature)
  const costTypeOptions = useOpt(cost_type)
  const categoryOptions = useOpt(budget_categories, 'id', (item) => `${item.code} - ${item.name}`)
  const costCenterOptions = useOpt(cost_center, 'id', 'cost_center_name')
  const departmentOptions = useOpt(departments, 'employee_department_id', 'employee_department_name')
  const accountOptions = useOpt(accounts, 'id', (item) => `${item.code} - ${item.name}`)
  const taxCodeOptions = useOpt(tax_codes, 'id', 'name')
  const uomOptions = useOpt(uom, 'id', (item) => `${item.symbol} (${item.name})`)
  const currencyOptions = useOpt(currency, 'id', 'code')
  const scopeItemOptions = useOpt(scope_item, 'id', 'name')
  const boqBudgetLineOptions = useOpt(boq_budget_lines, 'id', (item) => `${item.boq_item__sku} - ${item.boq_item__name}`)
  const projectScheduleOptions = useOpt(project_schedule, 'id', 'title')
  const scheduleTaskOptions = useOpt(schedule_task, 'id', 'task_name')

  useEffect(() => {
    if (!show) return
    setForm({
      description: record?.description || '',
      category: record?.category ? String(record.category) : '',
      cost_nature: record?.cost_nature || 'opex',
      cost_type: record?.cost_type || 'other',
      cost_center: record?.cost_center || '',
      department_ref: record?.department_ref || '',
      quantity: record?.quantity ?? '',
      unit: record?.unit ? String(record.unit) : '',
      unit_rate: record?.unit_rate ?? '',
      gl_account: record?.gl_account ? String(record.gl_account) : '',
      project_schedule: defaultScheduleId || '',
      schedule_task: record?.schedule_task ? String(record.schedule_task) : '',
      scope_item: record?.scope_item ? String(record.scope_item) : '',
      boq_budget_line: record?.boq_budget_line ? String(record.boq_budget_line) : '',
      currency: record?.currency ? String(record.currency) : '',
      tax_code: record?.tax_code ? String(record.tax_code) : '',
    })
  }, [show, record, defaultScheduleId])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const handleScheduleChange = (e) => {
    const val = e.target.value
    setForm((f) => ({
      ...f,
      project_schedule: val,
      schedule_task: '',
    }))
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!form.description?.trim()) return showToast('Description is required.', 'danger')
    setSubmitting(true)
    try {
      const body = {
        description: form.description.trim(),
        category: form.category || null,
        cost_nature: form.cost_nature,
        cost_type: form.cost_type,
        cost_center: form.cost_center || null,
        department_ref: form.department_ref || null,
        quantity: form.quantity === '' ? null : ceilTo3Decimals(form.quantity),
        unit: form.unit || null,
        unit_rate: form.unit_rate === '' ? null : ceilTo3Decimals(form.unit_rate),
        gl_account: form.gl_account || null,
        schedule_task: form.schedule_task || null,
        scope_item: form.scope_item || null,
        boq_budget_line: form.boq_budget_line || null,
        currency: form.currency || null,
        tax_code: form.tax_code || null,
      }
      if (isEdit) {
        await lineApi.update(record.id, body)
      } else {
        await lineApi.create({ version: versionId, ...body })
      }
      showToast(`Line ${isEdit ? 'updated' : 'added'}.`, 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save line.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="lg">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          {isEdit ? 'Edit Budget Line' : 'Add Budget Line'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={12}>
              <Form.Label>Description <span className="text-danger">*</span></Form.Label>
              <Form.Control
                value={form.description || ''}
                onChange={(e) => set('description', e.target.value)}
                autoFocus
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                options={categoryOptions}
                value={form.category || ''}
                label="Category"
                onChange={(e) => set('category', e.target.value)}
                placeholder="Optional"
                showIcon={false}
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                options={accountOptions}
                value={form.gl_account || ''}
                label="GL Account"
                onChange={(e) => set('gl_account', e.target.value)}
                placeholder="Optional"
                showIcon={false}
              />
            </Col>

            <Col md={3}>
              <UniversalSearchableDropdown
                options={costNatureOptions}
                value={form.cost_nature || ''}
                label="Cost Nature"
                onChange={(e) => set('cost_nature', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>

            <Col md={3}>
              <UniversalSearchableDropdown
                options={costTypeOptions}
                value={form.cost_type || ''}
                label="Cost Type"
                onChange={(e) => set('cost_type', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>

            <Col md={3}>
              <UniversalSearchableDropdown
                options={currencyOptions}
                value={form.currency || ''}
                label="Currency"
                onChange={(e) => set('currency', e.target.value)}
                placeholder="Optional"
                showIcon={false}
              />
            </Col>

            <Col md={3}>
              <UniversalSearchableDropdown
                options={taxCodeOptions}
                value={form.tax_code || ''}
                label="Tax Code"
                onChange={(e) => set('tax_code', e.target.value)}
                placeholder="Optional"
                showIcon={false}
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                options={costCenterOptions}
                value={form.cost_center || ''}
                label="Cost Center"
                onChange={(e) => set('cost_center', e.target.value)}
                placeholder="Optional"
                showIcon={false}
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                options={departmentOptions}
                value={form.department_ref || ''}
                label="Department"
                onChange={(e) => set('department_ref', e.target.value)}
                placeholder="Optional"
                showIcon={false}
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                options={scopeItemOptions}
                value={form.scope_item || ''}
                label="Scope Item"
                onChange={(e) => set('scope_item', e.target.value)}
                placeholder="Optional"
                showIcon={false}
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                options={boqBudgetLineOptions}
                value={form.boq_budget_line || ''}
                label="BOQ Budget Line"
                onChange={(e) => set('boq_budget_line', e.target.value)}
                placeholder="Optional"
                showIcon={false}
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                options={projectScheduleOptions}
                value={form.project_schedule || ''}
                label="Project Schedule"
                onChange={handleScheduleChange}
                placeholder="Optional"
                showIcon={false}
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                options={scheduleTaskOptions}
                value={form.schedule_task || ''}
                label="Schedule Task"
                onChange={(e) => set('schedule_task', e.target.value)}
                placeholder="Optional"
                showIcon={false}
                disabled={!form.project_schedule}
              />
            </Col>

            <Col md={4}>
              <Form.Label>Quantity</Form.Label>
              <Form.Control
                type="number"
                value={form.quantity ?? ''}
                onChange={(e) => set('quantity', e.target.value)}
              />
            </Col>

            <Col md={4}>
              <Form.Label>Unit</Form.Label>
              <UniversalSearchableDropdown
                options={uomOptions}
                value={form.unit || ''}
                onChange={(e) => set('unit', e.target.value)}
                placeholder="Optional"
                showIcon={false}
              />
            </Col>

            <Col md={4}>
              <Form.Label>Unit Rate</Form.Label>
              <Form.Control
                type="number"
                value={form.unit_rate ?? ''}
                onChange={(e) => set('unit_rate', e.target.value)}
              />
            </Col>
          </Row>
          <Form.Text muted className="mt-2 d-block">
            Planned amount is computed from quantity × unit rate (+ tax) by the backend.
          </Form.Text>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : isEdit ? 'Save' : 'Add'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
